import { auth } from '@/src/lib/firebase';

const DEFAULT_BASE_URL = 'https://netra-backend-yov3.onrender.com/api/v1';

export function getApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.endsWith('/') ? envUrl.slice(0, -1) : envUrl;
  }
  return DEFAULT_BASE_URL;
}

export interface ApiErrorDetail {
  code: string;
  message: string;
  request_id?: string;
}

export class ApiError extends Error {
  code: string;
  status: number;
  requestId?: string;

  constructor(message: string, code: string = 'UNKNOWN_ERROR', status: number = 500, requestId?: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.requestId = requestId;
  }
}

export interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  skipAuth?: boolean;
  retries?: number;
  retryDelayMs?: number;
}

export async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const {
    timeoutMs = 15000,
    skipAuth = false,
    retries = 1,
    retryDelayMs = 1200,
    headers: customHeaders,
    signal: externalSignal,
    ...customOptions
  } = options;
  const baseUrl = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${cleanEndpoint}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(customHeaders as Record<string, string>),
  };

  if (!skipAuth) {
    try {
      const currentUser = auth.currentUser;
      if (currentUser) {
        const idToken = await currentUser.getIdToken(false);
        headers['Authorization'] = `Bearer ${idToken}`;
      }
    } catch (e) {
      console.warn('[ApiClient] Failed to attach Firebase ID Token, proceeding as guest:', e);
    }
  }

  let lastError: any = null;
  const maxAttempts = Math.max(1, retries + 1);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) {
        clearTimeout(timeoutId);
        throw new ApiError('Request aborted', 'ABORT_ERROR', 499);
      }
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    try {
      const response = await fetch(url, {
        ...customOptions,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }

      const contentType = response.headers.get('content-type');
      const isJson = contentType && contentType.includes('application/json');
      const bodyText = await response.text();

      let data: any = null;
      if (bodyText && isJson) {
        try {
          data = JSON.parse(bodyText);
        } catch {
          data = null;
        }
      }

      if (!response.ok) {
        let fallbackMessage = 'An unexpected API error occurred';
        const isTransient = response.status === 502 || response.status === 503 || response.status === 504;

        if (response.status === 502) {
          fallbackMessage = 'Backend service is deploying or restarting on Render (502 Bad Gateway)';
        } else if (response.status === 503) {
          fallbackMessage = 'Backend is waking up from idle on Render free tier (503 Service Unavailable)';
        } else if (response.status === 504) {
          fallbackMessage = 'Backend gateway timed out (504 Gateway Timeout)';
        } else if (response.statusText && response.statusText.trim().length > 0) {
          fallbackMessage = `Server error: ${response.statusText}`;
        } else {
          fallbackMessage = `HTTP error ${response.status}`;
        }

        const errorPayload: ApiErrorDetail = data?.error ?? {
          code: `HTTP_${response.status}`,
          message: data?.detail || fallbackMessage,
        };

        const apiErr = new ApiError(
          errorPayload.message,
          errorPayload.code,
          response.status,
          errorPayload.request_id || response.headers.get('X-Request-ID') || undefined
        );

        if (isTransient && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, retryDelayMs * attempt));
          continue;
        }

        throw apiErr;
      }

      return data as T;
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }

      const isTimeout =
        error.name === 'AbortError' ||
        error.message?.includes('canceled') ||
        error.message?.includes('aborted');

      const isExternalAbort = externalSignal?.aborted;
      if (isExternalAbort) {
        throw new ApiError('Request aborted by caller', 'ABORT_ERROR', 499);
      }

      const formattedError = isTimeout
        ? new ApiError('Request timed out (server took too long to respond)', 'TIMEOUT_ERROR', 408)
        : error instanceof ApiError
        ? error
        : new ApiError(error.message || 'Network request failed', 'NETWORK_ERROR', 0);

      lastError = formattedError;

      // Retry on network timeout or transient error if attempts remain
      if (attempt < maxAttempts && (isTimeout || formattedError.status === 502 || formattedError.status === 503)) {
        await new Promise((r) => setTimeout(r, retryDelayMs * attempt));
        continue;
      }

      throw formattedError;
    }
  }

  throw lastError || new ApiError('Request failed after retries', 'RETRY_EXHAUSTED', 500);
}
