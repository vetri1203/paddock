import type { ZodTypeAny, output } from "zod";

export type ProviderErrorCode =
  | "VALIDATION"
  | "UNAVAILABLE"
  | "RATE_LIMITED"
  | "NOT_FOUND"
  | "TIMEOUT"
  | "BAD_RESPONSE";

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly status?: number;
  readonly provider: string;

  constructor(message: string, options: { code: ProviderErrorCode; provider: string; status?: number }) {
    super(message);
    this.name = "ProviderError";
    this.code = options.code;
    this.provider = options.provider;
    this.status = options.status;
  }
}

const lastCallByHost = new Map<string, number>();
const queueByHost = new Map<string, Promise<void>>();

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Serialise and space calls per provider host, including concurrent requests. */
export async function rateLimit(host: string, minimumIntervalMs: number): Promise<void> {
  const previous = queueByHost.get(host) ?? Promise.resolve();
  const next = previous.then(async () => {
    const wait = Math.max(0, minimumIntervalMs - (Date.now() - (lastCallByHost.get(host) ?? 0)));
    if (wait > 0) await sleep(wait);
    lastCallByHost.set(host, Date.now());
  });
  queueByHost.set(host, next.catch(() => undefined));
  await next;
}

interface FetchJsonOptions {
  provider: string;
  revalidate: number;
  timeoutMs?: number;
  minimumIntervalMs?: number;
  allowNotFound?: boolean;
}

export async function fetchJson<S extends ZodTypeAny>(
  url: string,
  schema: S,
  options: FetchJsonOptions
): Promise<output<S>> {
  const { provider, revalidate, timeoutMs = 20_000, minimumIntervalMs = 300, allowNotFound = false } = options;
  const host = new URL(url).host;

  let response: Response | undefined;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await rateLimit(host, minimumIntervalMs);
    try {
      response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": "PADDOCK/0.1.0 (motorsport intelligence research; non-commercial)"
        },
        signal: AbortSignal.timeout(timeoutMs),
        next: { revalidate }
      });
    } catch (error) {
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      throw new ProviderError(
        timedOut ? `${provider} request timed out.` : `${provider} could not be reached.`,
        { code: timedOut ? "TIMEOUT" : "UNAVAILABLE", provider }
      );
    }
    if (response.status === 429 && attempt < 2) {
      await sleep(1000 * (attempt + 1));
      continue;
    }
    break;
  }

  if (!response) {
    throw new ProviderError(`${provider} could not be reached.`, { code: "UNAVAILABLE", provider });
  }

  if (response.status === 404) {
    if (allowNotFound) return schema.parse([]);
    throw new ProviderError(`${provider} returned no data.`, { code: "NOT_FOUND", provider, status: 404 });
  }

  if (response.status === 429) {
    throw new ProviderError(`${provider} is rate limiting requests. Try again shortly.`, {
      code: "RATE_LIMITED",
      provider,
      status: 429
    });
  }

  if (!response.ok) {
    throw new ProviderError(`${provider} returned HTTP ${response.status}.`, {
      code: "UNAVAILABLE",
      provider,
      status: response.status
    });
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ProviderError(`${provider} returned a response that was not JSON.`, {
      code: "BAD_RESPONSE",
      provider,
      status: response.status
    });
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new ProviderError(`${provider} returned an unexpected data shape.`, {
      code: "VALIDATION",
      provider,
      status: response.status
    });
  }

  return parsed.data;
}
