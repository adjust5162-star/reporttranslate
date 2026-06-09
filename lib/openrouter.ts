import { updateFile } from "./db";
import { HttpError, withRetry } from "./retry";

const SYSTEM_PROMPT = `Translate academic English to Korean.
Do not summarize.
Do not omit content.
Keep equations unchanged.
Keep references unchanged.
Use formal Korean academic style.`;

function describeNetworkError(error: unknown): Error {
  if (!(error instanceof Error)) return new Error(String(error));
  const cause = error.cause as { code?: string; message?: string } | undefined;
  if (cause?.code) {
    return new Error(`OpenRouter 네트워크 연결 실패 (${cause.code}): ${cause.message || error.message}`);
  }
  if (error.name === "AbortError") return new Error("OpenRouter 요청 시간이 초과되었습니다.");
  return error;
}

function models(): string[] {
  return [
    process.env.DEFAULT_MODEL ?? "openrouter/free",
    process.env.FALLBACK_MODEL_1 ?? "nvidia/nemotron-nano-9b-v2:free",
    process.env.FALLBACK_MODEL_2 ?? "google/gemma-4-31b-it:free"
  ].filter(Boolean);
}

async function callModel(model: string, text: string): Promise<string> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new HttpError(401, "OpenRouter API 키가 설정되지 않았습니다. .env.local 파일에 OPENROUTER_API_KEY를 입력하세요.");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120_000);
  try {
    const response = await fetch(`${process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1"}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "Academic Paper Translator Lite"
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, { role: "user", content: text }]
      }),
      signal: controller.signal
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      if (response.status === 401 || response.status === 403) {
        throw new HttpError(response.status, `OpenRouter API 키 인증에 실패했습니다 (${response.status}). .env.local의 키를 확인하세요. ${detail}`);
      }
      throw new HttpError(response.status, `OpenRouter ${response.status}: ${detail}`);
    }
    const json = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const translated = json.choices?.[0]?.message?.content?.trim();
    if (!translated) throw new Error("AI가 빈 번역을 반환했습니다.");
    return translated;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw describeNetworkError(error);
  } finally {
    clearTimeout(timeout);
  }
}

export async function translateWithFallback(fileId: string, text: string): Promise<{ translatedText: string; model: string }> {
  let lastError: Error = new Error("사용 가능한 모델이 없습니다.");
  for (const model of models()) {
    updateFile(fileId, { currentModel: model, apiStatus: "번역 요청 중" });
    try {
      const translatedText = await withRetry(() => callModel(model, text), (message) => updateFile(fileId, { apiStatus: message }));
      return { translatedText, model };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
  }
  throw lastError;
}
