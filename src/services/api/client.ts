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

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  skipAuth?: boolean;
}

export async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { timeoutMs = 45000, skipAuth = false, headers: customHeaders, ...customOptions } = options;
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

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...customOptions,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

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
      throw new ApiError(
        errorPayload.message,
        errorPayload.code,
        response.status,
        errorPayload.request_id || response.headers.get('X-Request-ID') || undefined
      );
    }

    return data as T;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (
      error.name === 'AbortError' ||
      error.message?.includes('canceled') ||
      error.message?.includes('aborted')
    ) {
      throw new ApiError('Request timed out (server took too long to respond)', 'TIMEOUT_ERROR', 408);
    }
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(error.message || 'Network request failed', 'NETWORK_ERROR', 0);
  }
}
