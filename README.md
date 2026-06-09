# Academic Paper Translator Lite

영어 논문 PDF를 페이지와 문단 단위로 분할하고 무료 OpenRouter 모델로 순차 번역한 뒤 한국어 PDF를 생성하는 로컬 Next.js 앱이다.

## 주요 기능

- 기본 1,800자 Chunk 단위 순차 번역
- References/Bibliography 자동 감지 및 원문 유지
- SHA-256 기반 번역 캐시와 SQLite Chunk별 즉시 저장
- 중단 후 재개, 일시정지, 실패 Chunk만 재시도
- 429/5xx/네트워크 오류 exponential backoff 및 무료 모델 fallback
- Noto Sans KR을 포함한 한국어 PDF 다운로드

스캔 PDF OCR, 그림 OCR, 원본 레이아웃 복원은 지원하지 않는다.

## Windows PowerShell 실행 방법

```powershell
cd academic-paper-translator-lite
copy .env.example .env.local
notepad .env.local
npm install
npm run dev
```

`.env.local`의 `OPENROUTER_API_KEY=` 뒤에 OpenRouter API 키를 입력한다. 브라우저에서 아래 주소에 접속한다.

```text
http://localhost:3000
```

## 한글 폰트

한국어 PDF 생성을 위해 아래 파일이 프로젝트에 포함되어 있다.

```text
public/fonts/NotoSansKR-Regular.ttf
```

파일이 삭제되면 Noto Sans KR TTF 파일을 위 경로에 다시 둔다. 파일이 없어도 번역 데이터는 유지되며 다운로드 시 폰트 누락 오류만 표시된다.

## 운영 모드

```powershell
npm run build
npm start
```

## 무료 모델 변경

`.env.local`에서 모델 순서를 변경한다.

```dotenv
DEFAULT_MODEL=openrouter/free
FALLBACK_MODEL_1=nvidia/nemotron-nano-9b-v2:free
FALLBACK_MODEL_2=google/gemma-4-31b-it:free
```

`openrouter/free`는 현재 사용 가능한 무료 모델을 OpenRouter가 자동 선택한다. 무료 모델의 제공 여부와 rate limit은 OpenRouter 정책에 따라 바뀔 수 있다.

## 429 오류 자동 처리

각 모델은 429, 500, 502, 503, 504, 네트워크 오류, timeout 발생 시 2초, 4초, 8초, 16초, 32초 간격으로 재시도한다. 재시도가 모두 실패하면 다음 fallback 모델로 전환한다. 모든 모델이 실패하면 해당 Chunk만 `failed`로 저장되며, 이미 완료된 번역은 SQLite에 남는다.

API 요청은 동시에 실행하지 않고 한 Chunk씩 처리한다. 실제 API 요청 사이에는 기본 2~5초 랜덤 지연을 적용한다.

## 데이터와 재개

진행 상태와 번역 결과는 `data/translations.db`에 저장되고 최근 `fileId`는 브라우저에 보존된다. 앱을 종료한 후 같은 DB를 유지한 채 다시 실행하고 `이어서 번역`을 누르면 완료된 Chunk는 건너뛰고 pending/failed/중단된 Chunk부터 이어간다. 동일한 원문 Chunk는 SHA-256 캐시 결과를 사용한다.

## 주의

- `Start-Process`를 사용하지 마세요.
- PowerShell Job을 사용하지 마세요.
- `cmd /c start /b`를 사용하지 마세요.
- 서버는 `npm run dev` 또는 `npm start`로 foreground 실행하세요.
- Route Handler에서 장시간 번역하므로 서버리스 배포보다 Windows 로컬 실행에 적합하다.
