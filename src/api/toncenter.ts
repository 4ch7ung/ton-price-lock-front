import axios, { AxiosAdapter, AxiosError, InternalAxiosRequestConfig } from "axios";
import { Network } from "../utils/types";

// Orbs TON Access (used before) is shut down: its node list comes back empty.
// We talk to toncenter.com directly instead.

export const TONCENTER_HOST: Record<Network, string> = {
  mainnet: "https://toncenter.com/",
  testnet: "https://testnet.toncenter.com/",
};

export function toncenterApiKey(network: Network): string | undefined {
  const key = network === "mainnet"
    ? import.meta.env.VITE_TONCENTER_API_KEY
    : import.meta.env.VITE_TONCENTER_TESTNET_API_KEY;
  return key || undefined;
}

// Without a key toncenter allows 1 rps, with a free key 10 rps.
function minIntervalMs(network: Network) {
  return toncenterApiKey(network) ? 120 : 1100;
}

const MAX_ATTEMPTS = 6;

const lastStart: Record<Network, number> = { mainnet: 0, testnet: 0 };
const queueTail: Record<Network, Promise<unknown>> = {
  mainnet: Promise.resolve(),
  testnet: Promise.resolve(),
};

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Runs requests to toncenter one at a time, spaced to stay under its rate limit. */
function enqueue<T>(network: Network, fn: () => Promise<T>): Promise<T> {
  const run = async () => {
    const wait = lastStart[network] + minIntervalMs(network) - Date.now();
    if (wait > 0) await sleep(wait);
    lastStart[network] = Date.now();
    return fn();
  };
  const result = queueTail[network].then(run, run);
  queueTail[network] = result.catch(() => undefined);
  return result;
}

/** Schedules a request and retries it while toncenter answers 429 or 5xx. */
export async function toncenterRequest<T>(
  network: Network,
  fn: () => Promise<T>,
  isRetryable: (e: unknown) => boolean
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await enqueue(network, fn);
    } catch (e) {
      if (attempt >= MAX_ATTEMPTS || !isRetryable(e)) throw e;
      await sleep(500 * attempt);
    }
  }
}

function isRetryableAxiosError(e: unknown) {
  const status = (e as AxiosError)?.response?.status;
  return status === undefined || status === 429 || status >= 500;
}

/** axios adapter for TonClient that throttles and retries toncenter calls. */
export function throttledAdapter(network: Network): AxiosAdapter {
  const base = axios.getAdapter(axios.defaults.adapter);
  return (config: InternalAxiosRequestConfig) =>
    toncenterRequest(network, () => base(config), isRetryableAxiosError);
}
