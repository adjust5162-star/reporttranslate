# Academic Paper Translator Lite - PRD

## 목적

Windows PC에서 영어 논문 PDF를 업로드하면 텍스트를 페이지/문단/청크 단위로 추출하여 무료 OpenRouter 모델로 순차 번역하고, 재개 가능한 상태로 저장한 뒤 한국어 PDF를 내려받을 수 있게 한다.

## 핵심 요구사항

- 1,800자 내외 청크 순차 번역과 요청 간 랜덤 지연
- SHA-256 번역 캐시, 청크별 즉시 SQLite 저장, 중단 후 재개
- References/Bibliography 원문 유지, 수식/DOI/URL 보존 지시
- 재시도 가능한 오류에 exponential backoff 적용 후 무료 모델 fallback
- 실패 청크만 재시도, 진행률/오류/예상 남은 시간 표시
- Noto Sans KR 임베딩 한국어 PDF 생성 및 다운로드

## 범위 제외

- OCR 및 스캔 PDF 자동 처리
- 원본 PDF 레이아웃/그림/표의 시각적 재현
- 여러 청크 동시 번역

## 완료 조건

`npm run build`가 성공하고, 업로드부터 번역/재개/실패 재시도/PDF 다운로드까지 Route Handler와 UI가 연결되어야 한다.
