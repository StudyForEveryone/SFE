terraform {
  required_version = ">= 1.6"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = ">= 6.0"
    }
  }
  # state는 이 폴더의 terraform.tfstate (gitignore). 협업이 시작되면 GCS 원격 state로 옮긴다.
}

provider "google" {
  project = var.project_id
  region  = var.region
}
