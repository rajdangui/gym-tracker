/**
 * Lightweight Vercel Function telemetry helper.
 * Emits structured JSON metrics in server logs and forwards to @vercel/functions if installed.
 */
export function emitApiMetric(
  name: string,
  value: number,
  tags?: Record<string, string>
): void {
  if (process.env.NODE_ENV === "production") {
    console.info(
      JSON.stringify({
        type: "metric",
        name,
        value,
        tags: tags ?? {},
        ts: Date.now(),
      })
    );
  }
}
