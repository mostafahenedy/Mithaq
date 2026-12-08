const AUTH_TOKEN_STORAGE_KEY = 'mithaq_auth_token';

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token?: string | null): void {
  try {
    if (token && token.trim()) {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token.trim());
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAuthToken(): void {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const token = getAuthToken();
  const headers = new Headers(
    init?.headers || (typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined)
  );

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  return window.fetch(input, {
    ...init,
    headers,
    credentials: init?.credentials ?? 'include'
  });
}

export function installApiAuthFetchInterceptor(): void {
  // No-op kept for backward safety; authenticated calls use apiFetch directly
  // to avoid mutating read-only getter properties on window.fetch in strict runtimes.
}

export function formatApiError(
  data: { error?: string; message?: string } | null | undefined,
  fallback: string,
  lang: 'ar' | 'en' = 'ar'
): string {
  if (!data) return fallback;

  if (data.error === 'AUTH_REQUIRED') {
    return lang === 'en'
      ? 'Please sign in first to continue (open Sign In / Account).'
      : data.message || 'يرجى تسجيل الدخول أولاً للمتابعة (اضغط «دخول / حساب» أعلى الصفحة).';
  }

  if (data.error === 'FORBIDDEN') {
    return lang === 'en'
      ? 'This action is restricted to platform administrators.'
      : data.message || 'هذه الصلاحية مخصصة لمدير المنصة فقط.';
  }

  if (data.error === 'PAYWALL_LIMIT_REACHED') {
    return lang === 'en'
      ? 'Daily free limit reached. Upgrade your plan to continue.'
      : data.message || 'تم الوصول للحد اليومي المجاني. يرجى الترقية للمتابعة.';
  }

  return data.message || data.error || fallback;
}
