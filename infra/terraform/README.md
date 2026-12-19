# infra/terraform — Google Cloud 리소스

Cloud Run(API), Artifact Registry(이미지), Secret Manager(비밀값), GitHub Actions 배포 권한(Workload Identity)을 만든다.

## 처음 한 번

```bash
cp terraform.tfvars.example terraform.tfvars   # 값 채우기 (커밋 금지)
terraform init

# 1) 비밀값 그릇부터 만든다 (Cloud Run은 값이 있어야 만들어짐)
terraform apply -target=google_secret_manager_secret.s

# 2) 값 넣기 — Terraform state에 남지 않도록 gcloud로
printf '%s' '<Neon pooled 연결 문자열>' | gcloud secrets versions add database-url --data-file=-
openssl rand -base64 48 | tr -d '\n' | gcloud secrets versions add jwt-secret --data-file=-

# 3) 나머지 전부
terraform apply
terraform output   # api_url, wif_provider, deployer_sa → GitHub 변수로
```

## 비용 안전장치 (콘솔에서)

결제 → 예산 및 알림 → 예산 만들기: 금액 $1, 알림 50/90/100%, **지출 한도(spend cap)** 사용 → 초과 시 Cloud Run 자동 일시정지.

## 참고

- state 파일(`terraform.tfstate`)은 로컬에만 있다. 잃어버리면 `terraform import`로 복구해야 하니 백업해 둘 것.
- 이미지는 CD가 바꾸므로 Terraform은 이미지 변경을 무시한다.
