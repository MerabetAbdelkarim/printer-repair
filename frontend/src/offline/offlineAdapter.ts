import axios, {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { getConnectionState, subscribeConnection, reportApiFailure } from "../connection/connectionStatus";
import { getSnapshot, refreshSnapshotSoon } from "./snapshotStore";
import { resolveLocally } from "./localApi";

/** Error code of a change attempted while offline (see utils/apiError.ts) */
export const OFFLINE_WRITE_BLOCKED = "ERR_OFFLINE_READ_ONLY";
/** Set on responses that come from the local copy; value = when the copy was taken */
export const OFFLINE_HEADER = "x-offline-snapshot";

const hasConnectionProblem = () => getConnectionState().status === "offline" || getConnectionState().status === "connecting";

// No answer at all, or the proxy could not reach the API
const isUnreachable = (err: unknown) => {
  const status = (err as AxiosError).response?.status;
  return !(err as AxiosError).response || status === 502 || status === 503 || status === 504;
};

function answerLocally(config: InternalAxiosRequestConfig): AxiosResponse | null {
  const snapshot = getSnapshot();
  if (!snapshot || !config.url) return null;

  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries((config.params ?? {}) as Record<string, unknown>)) {
    if (value !== undefined && value !== null && value !== "") params[key] = String(value);
  }

  const result = resolveLocally(snapshot, config.url, params);
  if (!result) return null;

  const headers = { [OFFLINE_HEADER]: snapshot.generatedAt };
  if (result.status === 404) {
    const response: AxiosResponse = {
      data: { success: false, message: result.message },
      status: 404,
      statusText: "Not Found",
      headers,
      config,
      request: null,
    };
    throw new AxiosError(result.message, AxiosError.ERR_BAD_REQUEST, config, null, response);
  }
  return { data: { success: true, data: result.data }, status: 200, statusText: "OK", headers, config, request: null };
}

/** Resolves as soon as the connection is (or becomes) offline / not answering */
function whenConnectionProblem() {
  let unsubscribe = () => {};
  const promise = new Promise<void>((resolve) => {
    if (hasConnectionProblem()) return resolve();
    unsubscribe = subscribeConnection(() => {
      if (hasConnectionProblem()) resolve();
    });
  });
  return { promise, cancel: () => unsubscribe() };
}

/**
 * Wraps axios' network adapter:
 * - Reads (GET): served by the server when it answers; otherwise from the local snapshot, with
 *   the same response shape, so pages work unchanged. A request already waiting on a sleeping
 *   server switches to the local copy as soon as the connection banner reports a problem.
 * - Changes (POST/PUT/DELETE): never queued or faked. Without a connection they fail at once
 *   with OFFLINE_WRITE_BLOCKED; once saved, the local copy is refreshed.
 */
export function createOfflineAdapter(network: AxiosAdapter): AxiosAdapter {
  return async (config) => {
    const method = (config.method ?? "get").toLowerCase();

    if (method !== "get") {
      const offlineError = () =>
        new AxiosError("Saving needs a connection to the server", OFFLINE_WRITE_BLOCKED, config);
      if (getConnectionState().status === "offline") throw offlineError();
      try {
        const response = await network(config);
        if (!config.url?.startsWith("/auth/")) refreshSnapshotSoon();
        return response;
      } catch (err) {
        if (!axios.isCancel(err) && !(err as AxiosError).response) throw offlineError();
        throw err;
      }
    }

    if (hasConnectionProblem()) {
      const local = answerLocally(config);
      if (local) return local;
    }

    const request = network(config);
    if (!getSnapshot()) return request;

    const problem = whenConnectionProblem();
    try {
      return await Promise.race([request, problem.promise.then(() => answerLocally(config) ?? request)]);
    } catch (err) {
      if (axios.isCancel(err) || !isUnreachable(err)) throw err;
      reportApiFailure();
      const local = answerLocally(config);
      if (local) return local;
      throw err;
    } finally {
      problem.cancel();
    }
  };
}
