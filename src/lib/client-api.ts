import type { ApiErrorBody } from "./api-types";

// A small fetch wrapper for the browser. Every outcome is a value, never a
// thrown error, so the UI handles a dropped phone connection like any other case.

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: ApiErrorBody }
  | { ok: false; status: 0; error: ApiErrorBody; offline: true };

export function postJson<T>(url: string, body?: unknown, method: "POST" | "PUT" | "PATCH" = "POST"): Promise<ApiResult<T>> {
  return request<T>(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function getJson<T>(url: string): Promise<ApiResult<T>> {
  return request<T>(url, { method: "GET", cache: "no-store" });
}

async function request<T>(url: string, init: RequestInit): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    return {
      ok: false,
      status: 0,
      offline: true,
      error: { error: "Can't reach the server. Check your connection and try again." },
    };
  }
  const data = await response.json().catch(() => null);
  if (response.ok) return { ok: true, data: data as T };
  return {
    ok: false,
    status: response.status,
    error: (data as ApiErrorBody | null) ?? { error: "Something went wrong. Please try again." },
  };
}

/** "in 3 h 12 min" for a time in the future, or "now". */
export function formatWait(until: string | Date, now: Date = new Date()): string {
  const minutes = Math.ceil((new Date(until).getTime() - now.getTime()) / 60_000);
  if (minutes <= 0) return "now";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `in ${rest} min`;
  return rest === 0 ? `in ${hours} h` : `in ${hours} h ${rest} min`;
}

/** The short form for tight spaces such as the stats pill: "next 3h12m", "next 4h", "next 25m", or "next: now". */
export function formatWaitShort(until: string | Date, now: Date = new Date()): string {
  const minutes = Math.ceil((new Date(until).getTime() - now.getTime()) / 60_000);
  if (minutes <= 0) return "next: now";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `next ${rest}m`;
  return rest === 0 ? `next ${hours}h` : `next ${hours}h${rest}m`;
}
