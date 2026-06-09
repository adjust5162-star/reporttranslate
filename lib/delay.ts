export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function randomRequestDelay(): Promise<void> {
  const min = Number(process.env.REQUEST_MIN_DELAY_MS ?? 2000);
  const max = Number(process.env.REQUEST_MAX_DELAY_MS ?? 5000);
  const duration = Math.floor(Math.random() * (Math.max(max, min) - min + 1)) + min;
  await sleep(duration);
}
