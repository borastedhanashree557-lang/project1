import {
  AuditCategory,
  AuditEvent,
  AuthUser,
  ClinicMetrics,
  Department,
  DoctorProfile,
  SubscriptionPlan,
} from '../types/clinic';

const TOKEN_STORAGE_KEY = 'medicare_auth_token';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function getStoredToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(apiUrl(path), { ...options, headers });
  const contentType = response.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    if (!response.ok) {
      throw new ApiClientError(response.status, 'REQUEST_FAILED', response.statusText || 'Request failed');
    }
    return (await response.text()) as unknown as T;
  }

  const payload = await response.json();
  if (!response.ok || payload.success === false) {
    throw new ApiClientError(
      response.status,
      payload.code || 'REQUEST_FAILED',
      payload.message || 'Request failed'
    );
  }

  return payload.data as T;
}

export const apiClient = {
  login(email: string, password: string) {
    return request<{ token: string; user: AuthUser }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  me() {
    return request<{ user: AuthUser }>('/api/v1/auth/me');
  },

  logout() {
    return request<{ loggedOut: boolean }>('/api/v1/auth/logout', { method: 'POST' });
  },

  getOverview() {
    return request<{
      tenant: { id: string; name: string };
      metrics: ClinicMetrics;
      activePlan: SubscriptionPlan;
    }>('/api/v1/clinic/overview');
  },

  resetDemo() {
    return request<{ reset: boolean }>('/api/v1/clinic/reset-demo', { method: 'POST' });
  },

  listDoctors() {
    return request<DoctorProfile[]>('/api/v1/doctors');
  },

  onboardDoctor(input: {
    name: string;
    departmentId: string;
    mmcReg: string;
    qualification: string;
    experienceYears: number;
  }) {
    return request<{ doctor: DoctorProfile; auditEvent: AuditEvent }>('/api/v1/doctors', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  verifyDoctor(doctorId: string) {
    return request<{ doctor: DoctorProfile; department: Department; auditEvent: AuditEvent }>(
      `/api/v1/doctors/${encodeURIComponent(doctorId)}/verify`,
      { method: 'POST' }
    );
  },

  requestDoctorClarification(doctorId: string, note: string) {
    return request<{ doctor: DoctorProfile; auditEvent: AuditEvent }>(
      `/api/v1/doctors/${encodeURIComponent(doctorId)}/clarification`,
      {
        method: 'POST',
        body: JSON.stringify({ note }),
      }
    );
  },

  listDepartments() {
    return request<Department[]>('/api/v1/departments');
  },

  createDepartment(input: {
    name: string;
    rooms: string;
    dailySlotCapacity: number;
    headDoctor: string;
  }) {
    return request<{ department: Department; auditEvent: AuditEvent }>('/api/v1/departments', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateDepartment(
    departmentId: string,
    updates: { rooms: string; dailySlotCapacity: number; active: boolean }
  ) {
    return request<{ department: Department; auditEvent: AuditEvent }>(
      `/api/v1/departments/${encodeURIComponent(departmentId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }
    );
  },

  listPlans() {
    return request<SubscriptionPlan[]>('/api/v1/subscriptions/plans');
  },

  changePlan(planId: SubscriptionPlan['id']) {
    return request<{ activePlan: SubscriptionPlan; auditEvent: AuditEvent | null }>(
      '/api/v1/subscriptions/current',
      {
        method: 'PUT',
        body: JSON.stringify({ planId }),
      }
    );
  },

  listAuditEvents(limit = 200) {
    return request<AuditEvent[]>(`/api/v1/audit-events?limit=${limit}`);
  },

  async exportAuditCsv(params: { category?: 'All' | AuditCategory; search?: string }) {
    const query = new URLSearchParams();
    if (params.category && params.category !== 'All') query.set('category', params.category);
    if (params.search?.trim()) query.set('search', params.search.trim());
    const qs = query.toString();

    const token = getStoredToken();
    const res = await fetch(apiUrl(`/api/v1/audit-events/export${qs ? `?${qs}` : ''}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new ApiClientError(res.status, 'EXPORT_FAILED', 'Failed to export audit CSV.');
    }
    const count = Number(res.headers.get('x-audit-export-count') || '0');
    const blob = await res.blob();
    return { blob, count };
  },
};
