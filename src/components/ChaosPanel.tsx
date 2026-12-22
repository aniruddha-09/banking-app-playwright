"use client";

import { useEffect, useId, useState } from "react";
import {
  DEFAULT_CHAOS,
  readChaosSettings,
  writeChaosSettings,
  type ChaosLatencyMs,
  type ChaosSettings,
} from "@/lib/chaos-client";

const LATENCY_OPTIONS: ChaosLatencyMs[] = [0, 800, 2000];

export function ChaosPanel() {
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<ChaosSettings>(DEFAULT_CHAOS);

  useEffect(() => {
    setSettings(readChaosSettings());
    const sync = () => setSettings(readChaosSettings());
    window.addEventListener("chaos-settings-changed", sync);
    return () => window.removeEventListener("chaos-settings-changed", sync);
  }, []);

  function update(patch: Partial<ChaosSettings>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    writeChaosSettings(next);
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="chaos-simulator-panel"
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex h-8 items-center rounded-full px-3 text-xs font-medium ring-1 ring-inset ${
          settings.enabled
            ? "bg-amber-50 text-warning ring-amber-200"
            : "bg-white text-foreground ring-line hover:bg-background"
        }`}
      >
        Chaos Simulator
        {settings.enabled ? " · On" : ""}
      </button>
      {open ? (
        <div
          id="chaos-simulator-panel"
          role="dialog"
          aria-labelledby={titleId}
          className="absolute right-0 z-40 mt-2 w-80 rounded-lg border border-line bg-white p-4 shadow-lg"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id={titleId} className="text-sm font-semibold">
                Chaos Simulator
              </h2>
              <p className="mt-1 text-xs text-muted">
                Inject latency or force the next transfer to fail. Settings stay in this browser.
              </p>
            </div>
            <button
              type="button"
              className="text-xs font-medium text-muted hover:text-foreground"
              onClick={() => setOpen(false)}
            >
              Close
            </button>
          </div>

          <label className="mt-4 flex items-center justify-between gap-3 text-sm">
            <span>Enable fault injection</span>
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(event) => update({ enabled: event.target.checked })}
            />
          </label>

          <fieldset className="mt-4">
            <legend className="text-sm font-medium">API latency</legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {LATENCY_OPTIONS.map((latency) => (
                <button
                  key={latency}
                  type="button"
                  onClick={() => update({ latencyMs: latency, enabled: true })}
                  className={`h-9 rounded-md text-xs font-medium ring-1 ring-inset ${
                    settings.latencyMs === latency
                      ? "bg-accent text-white ring-accent"
                      : "bg-white text-foreground ring-line hover:bg-background"
                  }`}
                >
                  {latency}ms
                </button>
              ))}
            </div>
          </fieldset>

          <button
            type="button"
            onClick={() => update({ enabled: true, forceNextTransferError: true })}
            className="mt-4 inline-flex h-9 w-full items-center justify-center rounded-md border border-line text-sm font-medium hover:bg-background"
          >
            Force next transfer error (500)
          </button>
          {settings.forceNextTransferError ? (
            <p className="mt-2 text-xs text-warning">The next transfer POST will return HTTP 500.</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
