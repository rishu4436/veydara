import type { Transport } from "viem";

const lagBackoffMs = [250, 600] as const;
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function isExplicitBlockLag(error: unknown): boolean {
  for (let depth = 0; depth < 5 && error && typeof error === "object"; depth++) {
    const { code, details, message, cause } = error as {
      code?: unknown; details?: unknown; message?: unknown; cause?: unknown;
    };
    if (code === -32000 || code === -32001 || code === -32002 || code === -32603) {
      const text = typeof details === "string" ? details : message;
      if (typeof text === "string" && /^(?:(?:header|block) not found\b|unknown block\b|(?:requested )?block (?:number )?(?:is )?(?:greater than|ahead of) (?:the )?(?:latest|current)\b)/i.test(text.trim())) return true;
    }
    error = cause;
  }
  return false;
}

/** Retry only idempotent reads explicitly pinned to a numeric block, before
 * viem can degrade a failed multicall into individual unavailable results.
 * Reuses the original request parameters verbatim: never repins or uses latest. */
export function withPinnedBaseReadRetries<T extends Transport>(transport: T, wait = pause): T {
  const wrap: Transport = (config) => {
    const current = transport(config);
    const send = current.request;
    const request: typeof send = async (args, options) => {
      const fixedBlock = Array.isArray(args.params) ? args.params[1] : undefined;
      const retryable = (args.method === "eth_call" || args.method === "eth_getBalance") &&
        typeof fixedBlock === "string" && /^0x(?:0|[1-9a-f][0-9a-f]*)$/i.test(fixedBlock);
      if (!retryable) return send(args, options);
      for (let attempt = 0; ; attempt++) {
        try {
          // Preserve existing viem policy on the first call; avoid compounding it during lag-specific retries.
          return await send(args, attempt === 0 ? options : { ...options, retryCount: 0 });
        } catch (error) {
          if (attempt >= lagBackoffMs.length || options?.signal?.aborted || !isExplicitBlockLag(error)) throw error;
          await wait(lagBackoffMs[attempt]!);
        }
      }
    };
    return { ...current, request };
  };
  return wrap as T;
}
