export const CHAOS_STORAGE_KEY = "fintech-banking-chaos";

export type ChaosLatencyMs = 0 | 800 | 2000;

export type ChaosSettings = {
  enabled: boolean;
  latencyMs: ChaosLatencyMs;
  forceNextTransferError: boolean;
};

export const DEFAULT_CHAOS: ChaosSettings = {
  enabled: false,
  latencyMs: 0,
  forceNextTransferError: false,
};

export function readChaosSettings(): ChaosSettings {
  if (typeof window === "undefined") {
    return DEFAULT_CHAOS;
  }
  try {
    const raw = window.localStorage.getItem(CHAOS_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_CHAOS;
    }
    const parsed = JSON.parse(raw) as Partial<ChaosSettings>;
    const latencyMs = parsed.latencyMs === 800 || parsed.latencyMs === 2000 ? parsed.latencyMs : 0;
    return {
      enabled: Boolean(parsed.enabled),
      latencyMs,
      forceNextTransferError: Boolean(parsed.forceNextTransferError),
    };
  } catch {
    return DEFAULT_CHAOS;
  }
}

export function writeChaosSettings(settings: ChaosSettings): void {
  window.localStorage.setItem(CHAOS_STORAGE_KEY, JSON.stringify(settings));
  window.dispatchEvent(new Event("chaos-settings-changed"));
}

export function chaosHeaders(path: string, method = "GET"): Record<string, string> {
  const settings = readChaosSettings();
  if (!settings.enabled) {
    return {};
  }

  const headers: Record<string, string> = {};
  if (settings.latencyMs > 0) {
    headers["x-chaos-latency-ms"] = String(settings.latencyMs);
  }

  const isTransfer = path.startsWith("/api/transfers") && method.toUpperCase() === "POST";
  if (settings.forceNextTransferError && isTransfer) {
    headers["x-chaos-force-status"] = "500";
    writeChaosSettings({ ...settings, forceNextTransferError: false });
  }
  return headers;
}
