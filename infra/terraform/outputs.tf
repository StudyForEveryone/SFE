output "api_url" {
  value = google_cloud_run_v2_service.api.uri
}

output "image_repo" {
  description = "CD가 이미지를 올릴 주소"
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.sfe.repository_id}/api"
}

output "wif_provider" {
  description = "GitHub 변수 WIF_PROVIDER"
  value       = google_iam_workload_identity_pool_provider.github.name
}

output "deployer_sa" {
  description = "GitHub 변수 DEPLOYER_SA"
  value       = google_service_account.deployer.email
}

output "trending_scheduler_job" {
  description = "트렌드 수집 스케줄러 작업 이름 (gcloud scheduler jobs run 으로 즉시 실행)"
  value       = google_cloud_scheduler_job.trending_refresh.name
}
