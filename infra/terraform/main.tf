locals {
  services = [
    "run.googleapis.com",
    "artifactregistry.googleapis.com",
    "secretmanager.googleapis.com",
    "iam.googleapis.com",
    "iamcredentials.googleapis.com",
    "sts.googleapis.com",
    "cloudresourcemanager.googleapis.com",
    "cloudscheduler.googleapis.com",
    "youtube.googleapis.com",
  ]
  secrets = ["database-url", "jwt-secret", "youtube-api-key"]
  # 스케줄러 OIDC 토큰의 audience. 서비스 URL을 쓰면 Cloud Run ↔ 스케줄러가 서로를 참조하게 되어 고정 문자열을 쓴다.
  cron_audience = "sfe-trending-refresh"
}

resource "google_project_service" "enabled" {
  for_each           = toset(local.services)
  service            = each.value
  disable_on_destroy = false
}

# ── 이미지 저장소: 최근 3개만 유지 (무료 0.5GB 안) ─────────────────────
resource "google_artifact_registry_repository" "sfe" {
  location      = var.region
  repository_id = "sfe"
  format        = "DOCKER"

  cleanup_policy_dry_run = false
  cleanup_policies {
    id     = "keep-recent"
    action = "KEEP"
    most_recent_versions {
      keep_count = 3
    }
  }
  cleanup_policies {
    id     = "delete-rest"
    action = "DELETE"
    condition {
      tag_state  = "ANY"
      older_than = "86400s"
    }
  }

  depends_on = [google_project_service.enabled]
}

# ── 비밀값: 값은 Terraform 밖에서 gcloud로 넣는다 (state에 남지 않게) ───
resource "google_secret_manager_secret" "s" {
  for_each  = toset(local.secrets)
  secret_id = each.value
  replication {
    auto {}
  }
  depends_on = [google_project_service.enabled]
}

# ── 런타임 서비스 계정: 비밀값 읽기만 ─────────────────────────────────
resource "google_service_account" "runtime" {
  account_id   = "sfe-api-runtime"
  display_name = "SFE API runtime"
}

resource "google_secret_manager_secret_iam_member" "runtime_access" {
  for_each  = google_secret_manager_secret.s
  secret_id = each.value.id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.runtime.email}"
}

# ── 배포 서비스 계정 + GitHub Actions 연결 (키 파일 없이, main 브랜치만) ──
resource "google_service_account" "deployer" {
  account_id   = "sfe-deployer"
  display_name = "SFE GitHub Actions deployer"
}

resource "google_project_iam_member" "deployer_run" {
  project = var.project_id
  role    = "roles/run.admin"
  member  = "serviceAccount:${google_service_account.deployer.email}"
}

resource "google_artifact_registry_repository_iam_member" "deployer_push" {
  location   = google_artifact_registry_repository.sfe.location
  repository = google_artifact_registry_repository.sfe.name
  role       = "roles/artifactregistry.writer"
  member     = "serviceAccount:${google_service_account.deployer.email}"
}

resource "google_service_account_iam_member" "deployer_acts_as_runtime" {
  service_account_id = google_service_account.runtime.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${google_service_account.deployer.email}"
}

resource "google_iam_workload_identity_pool" "github" {
  workload_identity_pool_id = "github"
  display_name              = "GitHub Actions"
  depends_on                = [google_project_service.enabled]
}

resource "google_iam_workload_identity_pool_provider" "github" {
  workload_identity_pool_id          = google_iam_workload_identity_pool.github.workload_identity_pool_id
  workload_identity_pool_provider_id = "github-oidc"
  display_name                       = "GitHub OIDC"
  attribute_mapping = {
    "google.subject"       = "assertion.sub"
    "attribute.repository" = "assertion.repository"
    "attribute.ref"        = "assertion.ref"
    "attribute.workflow"   = "assertion.workflow_ref"
  }
  # 이 저장소의 main 브랜치에서, deploy.yml 워크플로로 실행될 때만 허용
  attribute_condition = join(" && ", [
    "assertion.repository == \"${var.github_repo}\"",
    "assertion.ref == \"refs/heads/main\"",
    "assertion.workflow_ref.startsWith(\"${var.github_repo}/.github/workflows/deploy.yml@\")",
  ])
  oidc {
    issuer_uri = "https://token.actions.githubusercontent.com"
  }
}

resource "google_service_account_iam_member" "github_impersonates_deployer" {
  service_account_id = google_service_account.deployer.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.repository/${var.github_repo}"
}

# ── API 서비스: 최대 2대, 요청 없으면 0대 ─────────────────────────────
resource "google_cloud_run_v2_service" "api" {
  name                = "sfe-api"
  location            = var.region
  ingress             = "INGRESS_TRAFFIC_ALL"
  deletion_protection = false

  template {
    service_account                  = google_service_account.runtime.email
    max_instance_request_concurrency = 80
    timeout                          = "30s"

    scaling {
      min_instance_count = 0
      max_instance_count = 2
    }

    containers {
      image = var.initial_image
      ports {
        container_port = 8080
      }
      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
        cpu_idle          = true
        startup_cpu_boost = true
      }
      env {
        name  = "NODE_ENV"
        value = "production"
      }
      env {
        name  = "CORS_ORIGIN"
        value = var.cors_origin
      }
      env {
        name  = "GOOGLE_CLIENT_ID"
        value = var.google_client_id
      }
      env {
        name = "DATABASE_URL"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.s["database-url"].secret_id
            version = "latest"
          }
        }
      }
      env {
        name  = "CRON_AUDIENCE"
        value = local.cron_audience
      }
      env {
        name  = "CRON_SERVICE_ACCOUNT"
        value = google_service_account.scheduler.email
      }
      env {
        name = "YOUTUBE_API_KEY"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.s["youtube-api-key"].secret_id
            version = "latest"
          }
        }
      }
      env {
        name = "JWT_SECRET"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.s["jwt-secret"].secret_id
            version = "latest"
          }
        }
      }
    }
  }

  lifecycle {
    # 이미지는 CD(GitHub Actions)가 배포할 때마다 바꾼다.
    ignore_changes = [
      template[0].containers[0].image,
      client,
      client_version,
    ]
  }

  depends_on = [google_secret_manager_secret_iam_member.runtime_access]
}

resource "google_cloud_run_v2_service_iam_member" "public" {
  name     = google_cloud_run_v2_service.api.name
  location = google_cloud_run_v2_service.api.location
  role     = "roles/run.invoker"
  member   = "allUsers"
}

# ── 트렌드 수집: 3시간마다 스케줄러가 OIDC 토큰으로 API를 호출 ─────────
resource "google_service_account" "scheduler" {
  account_id   = "sfe-scheduler"
  display_name = "SFE Cloud Scheduler (trending refresh)"
}

resource "google_cloud_scheduler_job" "trending_refresh" {
  name      = "sfe-trending-refresh"
  region    = var.region
  schedule  = "0 */3 * * *"
  time_zone = "Asia/Seoul"

  retry_config {
    retry_count = 1
  }

  http_target {
    http_method = "POST"
    uri         = "${google_cloud_run_v2_service.api.uri}/api/v1/trending/refresh"
    oidc_token {
      service_account_email = google_service_account.scheduler.email
      audience              = local.cron_audience
    }
  }

  depends_on = [google_project_service.enabled]
}

# 주간 밈 배틀: 월요일 0시 5분(KST)에 지난주 배틀을 마감한다 (우승작·왕관·결과 알림).
# 이 잡이 실패해도 배틀 화면을 여는 순간 API가 대신 마감한다.
resource "google_cloud_scheduler_job" "battle_close" {
  name      = "sfe-battle-close"
  region    = var.region
  schedule  = "5 0 * * 1"
  time_zone = "Asia/Seoul"

  retry_config {
    retry_count = 1
  }

  http_target {
    http_method = "POST"
    uri         = "${google_cloud_run_v2_service.api.uri}/api/v1/battles/close"
    oidc_token {
      service_account_email = google_service_account.scheduler.email
      audience              = local.cron_audience
    }
  }

  depends_on = [google_project_service.enabled]
}
