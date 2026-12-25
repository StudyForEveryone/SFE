# infra/terraform — Google Cloud 리소스

Cloud Run(API), Artifact Registry(이미지), Secret Manager(비밀값), GitHub Actions 배포 권한(Workload Identity)을 만든다.

## 처음 한 번

```bash
export PROJECT=<GCP 프로젝트 ID>
gcloud auth login
gcloud auth application-default login
gcloud config set project "$PROJECT"
gcloud auth application-default set-quota-project "$PROJECT"

cp terraform.tfvars.example terraform.tfvars   # 값 채우기 (커밋 금지)
terraform init

# 1) 비밀값 그릇부터 만든다 (Cloud Run은 값이 있어야 만들어짐)
terraform apply -target=google_secret_manager_secret.s

# 2) 값 넣기 — Terraform state에 남지 않도록 gcloud로.
#    Neon은 쉬다가 깨어나는 데 몇 초 걸릴 수 있어 connect_timeout=15 를 붙인다.
printf '%s' '<Neon pooled 연결 문자열>&connect_timeout=15' \
  | gcloud secrets versions add database-url --project "$PROJECT" --data-file=-
openssl rand -base64 48 | tr -d '\n' \
  | gcloud secrets versions add jwt-secret --project "$PROJECT" --data-file=-

# 3) 나머지 전부
terraform apply
terraform output
```

## GitHub 설정 (Settings → Secrets and variables → Actions)

| 종류 | 이름 | 값 |
|---|---|---|
| Variable | `GCP_PROJECT_ID` | 프로젝트 ID |
| Variable | `GCP_REGION` | `asia-southeast1` |
| Variable | `WIF_PROVIDER` | `terraform output wif_provider` |
| Variable | `DEPLOYER_SA` | `terraform output deployer_sa` |
| Environment secret (`production`) | `NEON_DIRECT_URL` | Neon direct(비-pooled) 연결 문자열 |

`production` 환경은 Settings → Environments에서 만들고, **Deployment branches를 `main`만** 허용한다.
`GCP_PROJECT_ID`가 비어 있으면 배포 단계는 건너뛴다.

## 트렌드 수집 켜기 (이 순서 그대로)

API 서버는 연결된 비밀값에 값이 하나도 없으면 새 버전이 뜨지 않아 **API 전체가 멈춘다.** 그래서 키 값을 먼저 넣는다.

1. 콘솔 → API 및 서비스 → 라이브러리 → **YouTube Data API v3** 사용 설정 → 사용자 인증 정보 → **API 키 만들기** → 키 제한: API 제한 = YouTube Data API v3
2. 비밀값 그릇만 먼저:
   ```bash
   terraform apply -target=google_secret_manager_secret.s
   ```
3. 키 값 넣기 (화면·히스토리에 남지 않게 파일에서):
   ```bash
   gcloud secrets versions add youtube-api-key --project "$PROJECT" --data-file=<키를 담은 파일>
   ```
4. 나머지 전부 (스케줄러, API 서버 환경 변수):
   ```bash
   terraform apply
   ```
5. 코드 병합 → 자동 배포
6. 바로 한 번 수집:
   ```bash
   gcloud scheduler jobs run sfe-trending-refresh --location asia-southeast1 --project "$PROJECT"
   ```

YouTube 무료 할당량: 하루 10,000 unit 중 약 816 unit 사용 (3시간마다 인기 1 + 밈 검색 100 + 상세 1).

## 주간 밈 배틀

- 운영진 계정으로 `/battle`에 들어가면 맨 아래 **배틀 주제 관리**에서 주제를 미리 등록한다 (시작일은 월요일).
- 매주 월요일 0시 5분(KST) `sfe-battle-close`가 지난주 배틀을 마감한다: 좋아요 1등(동점이면 먼저 올린 글) → 👑 7일 → 참가자 알림.
  스케줄러가 실패해도 누가 배틀 화면을 열면 그때 마감된다.
- 수동 마감:
  ```bash
  gcloud scheduler jobs run sfe-battle-close --location asia-southeast1 --project "$PROJECT"
  ```

## 비용 안전장치 (콘솔에서)

결제 → 예산 및 알림 → 예산 만들기: 금액 $1, 알림 50/90/100%.
**지출 한도(spend cap)** 옵션이 보이면 켠다 → 초과 시 Cloud Run 자동 일시정지(다음 달 1일 자동 해제).
옵션이 없는 결제 계정이면 알림 + Cloud Run 최대 2대 제한이 보호 장치다.

무료 사용량(요청·CPU·메모리) 안에서는 0원이지만, 아시아 리전에서 나가는 트래픽은 GB당 약 $0.12가 붙을 수 있다(JSON API라 보통 월 몇 센트 수준).

## 참고

- state 파일(`terraform.tfstate`)은 로컬에만 있다. 잃어버리면 `terraform import`로 복구해야 하니 백업해 둘 것.
- 이미지는 CD가 바꾸므로 Terraform은 이미지 변경을 무시한다.
- 레이트 리밋은 인스턴스별 메모리에 저장 → 최대 2대면 실제 한도는 최대 2배.
- 마이그레이션은 새 버전 배포 전에 실행된다. 컬럼 삭제 같은 파괴적 변경은 "추가 → 배포 → 정리" 두 단계로 나눌 것.
