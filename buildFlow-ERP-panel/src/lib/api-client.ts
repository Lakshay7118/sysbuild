export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOpts extends RequestInit {
  token?: string;
  orgId?: string;
  tenantId?: string;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1') {
    this.baseUrl = baseUrl;
  }

  setBaseUrl(url: string) {
    this.baseUrl = url;
  }

  async request<T>(path: string, opts: RequestOpts = {}): Promise<T> {
    const headers = new Headers(opts.headers);
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const token = opts.token || (typeof window !== 'undefined' ? localStorage.getItem('access_token') : undefined);
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const tenantId = opts.tenantId || opts.orgId || (typeof window !== 'undefined' ? localStorage.getItem('active_tenant_id') : undefined);
    if (tenantId) {
      headers.set('x-tenant-id', tenantId);
      headers.set('x-org-id', tenantId);
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      ...opts,
      headers,
    });

    let json: any;
    try {
      json = await res.json();
    } catch (e) {
      throw new ApiError('INVALID_JSON', 'Server returned invalid JSON response', res.status);
    }

    if (!res.ok || (json && json.success === false)) {
      const errorCode = json?.error?.code ?? 'UNKNOWN';
      const errorMessage = json?.error?.message ?? 'Request failed';
      throw new ApiError(errorCode, errorMessage, res.status);
    }

    return (json && 'data' in json ? json.data : json) as T;
  }

  async get<T>(path: string, opts?: RequestOpts): Promise<T> {
    return this.request<T>(path, { ...opts, method: 'GET' });
  }

  async post<T>(path: string, body?: unknown, opts?: RequestOpts): Promise<T> {
    return this.request<T>(path, {
      ...opts,
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async patch<T>(path: string, body?: unknown, opts?: RequestOpts): Promise<T> {
    return this.request<T>(path, {
      ...opts,
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async delete<T>(path: string, opts?: RequestOpts): Promise<T> {
    return this.request<T>(path, { ...opts, method: 'DELETE' });
  }
}

// Client-side API client pointing to production Express API server
export const apiClient = new ApiClient();

