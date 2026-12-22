import { chaosHeaders } from "./chaos-client";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly body?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type ApiResult<T> = {
  data: T;
  status: number;
  headers: Headers;
};

export async function apiRaw<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  const method = init?.method ?? "GET";
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...chaosHeaders(path, method),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError("Unable to reach the banking app. Check your connection and retry.", 0, "NETWORK_ERROR");
  }

  let body: Record<string, unknown> | undefined;
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    body = undefined;
  }

  if (!response.ok) {
    const message =
      typeof body?.error === "string" ? body.error : `Request failed (${response.status}).`;
    const code = typeof body?.code === "string" ? body.code : undefined;
    throw new ApiError(message, response.status, code, body);
  }

  return { data: body as T, status: response.status, headers: response.headers };
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const result = await apiRaw<T>(path, init);
  return result.data;
}
