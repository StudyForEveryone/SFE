variable "project_id" {
  description = "GCP 프로젝트 ID"
  type        = string
}

variable "region" {
  description = "Cloud Run·Artifact Registry 리전 (Neon 싱가포르와 가깝게)"
  type        = string
  default     = "asia-southeast1"
}

variable "github_repo" {
  description = "배포를 허용할 GitHub 저장소 (owner/name)"
  type        = string
  default     = "StudyForEveryone/SFE"
}

variable "cors_origin" {
  description = "API를 호출할 웹 주소 (Vercel 운영 주소). 쉼표로 여러 개"
  type        = string
}

variable "google_client_id" {
  description = "구글 OAuth 웹 클라이언트 ID (비우면 구글 로그인 비활성)"
  type        = string
  default     = ""
}

variable "initial_image" {
  description = "처음 서비스를 만들 때 쓸 이미지. 이후에는 CD가 이미지를 바꾼다"
  type        = string
  default     = "us-docker.pkg.dev/cloudrun/container/hello"
}
