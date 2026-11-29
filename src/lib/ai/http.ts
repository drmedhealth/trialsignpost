import { errorFromFetchFailure, errorFromResponse } from "./errors";
import type { ProviderId } from "./providerId";
import type { FetchLike } from "./types";

export interface HttpRequestOptions {
  provider: ProviderId;
  model: string;
  url: string;
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: unknown;
  signal?: AbortSignal;
  fetchImpl?: FetchLike;
}

/** fetch wrapper that converts network failures and non-2xx replies to ProviderErrors. */
export async function request(options: HttpRequestOptions): Promise<Response> {
  const fetchImpl = options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
  let response: Response;
  try {
    response = await fetchImpl(options.url, {
      method: options.method ?? (options.body === undefined ? "GET" : "POST"),
      headers: {
        ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
        ...options.headers,
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: options.signal,
    });
  } catch (error) {
    throw errorFromFetchFailure(options.provider, error);
  }
  if (!response.ok) throw await errorFromResponse(options.provider, response, options.model);
  return response;
}
