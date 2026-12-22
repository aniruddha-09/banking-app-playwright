import { NextResponse } from "next/server";

export const CHAOS_LATENCY_HEADER = "x-chaos-latency-ms";
export const CHAOS_STATUS_HEADER = "x-chaos-force-status";
export const CHAOS_MAX_LATENCY_MS = 3000;

export function clampChaosLatency(raw: string | null): number {
  if (!raw) {
    return 0;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0;
  }
  return Math.min(Math.round(parsed), CHAOS_MAX_LATENCY_MS);
}

export async function applyChaos(request: Request): Promise<Response | null> {
  const latencyMs = clampChaosLatency(request.headers.get(CHAOS_LATENCY_HEADER));
  if (latencyMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, latencyMs));
  }

  const forced = request.headers.get(CHAOS_STATUS_HEADER)?.trim();
  if (forced === "500" || forced === "503") {
    return NextResponse.json(
      {
        error:
          forced === "503"
            ? "Chaos simulator forced a 503 response."
            : "Chaos simulator forced a 500 response.",
        code: "CHAOS_FORCED",
      },
      { status: Number(forced) },
    );
  }

  return null;
}
