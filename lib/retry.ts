import { sleep } from "./delay";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const RETRYABLE = new Set([429, 500, 502, 503, 504]);

export async function withRetry<T>(operation: () => Promise<T>, onRetry: (message: string) => void): Promise<T> {
  const maxRetries = Number(process.env.MAX_RETRIES ?? 5);
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      const retryable = !(error instanceof HttpError) || RETRYABLE.has(error.status);
      if (!retryable || attempt === maxRetries) break;
      const waitMs = 2000 * 2 ** attempt;
      onRetry(error instanceof HttpError && error.status === 429
        ? "무료 AI 모델 사용량이 일시적으로 제한되었습니다. 잠시 후 자동으로 다시 시도합니다. 이미 번역된 내용은 저장되어 있습니다."
        : `API 요청 실패. ${waitMs / 1000}초 후 다시 시도합니다.`);
      await sleep(waitMs);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("알 수 없는 API 오류");
}
