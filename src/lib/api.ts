import type {
  AboutContent,
  AdminOverviewData,
  AdminUser,
  ContactEnquiry,
  EnquiryStatus,
  HomepageContent,
  MediaAsset,
  ProcessStep,
  Project,
  Service,
  WebsiteSettings,
} from '../types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    const message = data?.error || `Request failed (${response.status} at ${url})`;
    throw new ApiError(message, response.status);
  }
  if (!isJson) {
    const ct = response.headers.get('content-type') || 'unknown';
    throw new ApiError(`Unexpected response from studio API (${response.status} ${ct} at ${url}).`, response.status);
  }
  return data as T;
}

export const publicApi = {
  getSettings: () => request<WebsiteSettings>('/api/public/settings'),
  getHomepage: () => request<HomepageContent>('/api/public/homepage'),
  getProjects: (params?: { featured?: boolean; category?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.featured) qs.set('featured', 'true');
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Project[]>(`/api/public/projects${suffix}`);
  },
  getProjectBySlug: (slug: string) =>
    request<{ project: Project; related: Project[] }>(`/api/public/projects/${encodeURIComponent(slug)}`),
  getServices: () => request<Service[]>('/api/public/services'),
  getAbout: () => request<AboutContent>('/api/public/about'),
  getProcess: () => request<ProcessStep[]>('/api/public/process'),
  submitEnquiry: (payload: {
    name: string;
    email: string;
    company?: string;
    projectType: string;
    budgetRange?: string;
    message: string;
    website?: string;
  }) =>
    request<{ ok: boolean; id?: string; message: string }>('/api/public/enquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const adminApi = {
  getSetupStatus: () =>
    request<{ needsSetup: boolean; envManaged: boolean }>('/api/admin/auth/setup-status'),
  setupAdmin: (payload: { name: string; email: string; password: string }) =>
    request<{ token: string; user: AdminUser }>('/api/admin/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: AdminUser }>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: (token: string) =>
    request<{ ok: boolean }>('/api/admin/auth/logout', { method: 'POST' }, token),
  me: (token: string) => request<{ user: AdminUser }>('/api/admin/auth/me', {}, token),
  changePassword: (token: string, payload: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean; token: string; user: AdminUser }>(
      '/api/admin/auth/password',
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    ),

  getOverview: (token: string) => request<AdminOverviewData>('/api/admin/overview', {}, token),

  getProjects: (token: string, params?: { search?: string; status?: string; category?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Project[]>(`/api/admin/projects${suffix}`, {}, token);
  },
  getProject: (token: string, id: string) =>
    request<Project>(`/api/admin/projects/${encodeURIComponent(id)}`, {}, token),
  createProject: (token: string, payload: Partial<Project>) =>
    request<Project>(
      '/api/admin/projects',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  updateProject: (token: string, id: string, payload: Partial<Project>) =>
    request<Project>(
      `/api/admin/projects/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    ),
  deleteProject: (token: string, id: string) =>
    request<{ ok: boolean }>(`/api/admin/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),
  duplicateProject: (token: string, id: string) =>
    request<Project>(
      `/api/admin/projects/${encodeURIComponent(id)}/duplicate`,
      { method: 'POST' },
      token
    ),
  publishProject: (token: string, id: string, status: 'published' | 'draft') =>
    request<Project>(
      `/api/admin/projects/${encodeURIComponent(id)}/publish`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token
    ),
  featureProject: (token: string, id: string, featured: boolean) =>
    request<Project>(
      `/api/admin/projects/${encodeURIComponent(id)}/feature`,
      { method: 'PATCH', body: JSON.stringify({ featured }) },
      token
    ),
  reorderProjects: (token: string, orderedIds: string[]) =>
    request<Project[]>(
      '/api/admin/projects/reorder',
      { method: 'PATCH', body: JSON.stringify({ orderedIds }) },
      token
    ),

  getServices: (token: string) => request<Service[]>('/api/admin/services', {}, token),
  createService: (token: string, payload: Partial<Service>) =>
    request<Service>('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) }, token),
  updateService: (token: string, id: string, payload: Partial<Service>) =>
    request<Service>(
      `/api/admin/services/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    ),
  deleteService: (token: string, id: string) =>
    request<{ ok: boolean }>(`/api/admin/services/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),
  reorderServices: (token: string, orderedIds: string[]) =>
    request<Service[]>(
      '/api/admin/services/reorder',
      { method: 'PATCH', body: JSON.stringify({ orderedIds }) },
      token
    ),

  getHomepage: (token: string) => request<HomepageContent>('/api/admin/homepage', {}, token),
  updateHomepage: (token: string, payload: Partial<HomepageContent>) =>
    request<HomepageContent>('/api/admin/homepage', { method: 'PATCH', body: JSON.stringify(payload) }, token),

  getAbout: (token: string) => request<AboutContent>('/api/admin/about', {}, token),
  updateAbout: (token: string, payload: Partial<AboutContent>) =>
    request<AboutContent>('/api/admin/about', { method: 'PATCH', body: JSON.stringify(payload) }, token),

  getProcess: (token: string) => request<ProcessStep[]>('/api/admin/process', {}, token),
  createProcess: (token: string, payload: Partial<ProcessStep>) =>
    request<ProcessStep>('/api/admin/process', { method: 'POST', body: JSON.stringify(payload) }, token),
  updateProcess: (token: string, id: string, payload: Partial<ProcessStep>) =>
    request<ProcessStep>(
      `/api/admin/process/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    ),
  deleteProcess: (token: string, id: string) =>
    request<{ ok: boolean }>(`/api/admin/process/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),
  reorderProcess: (token: string, orderedIds: string[]) =>
    request<ProcessStep[]>(
      '/api/admin/process/reorder',
      { method: 'PATCH', body: JSON.stringify({ orderedIds }) },
      token
    ),

  getEnquiries: (token: string, params?: { status?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<ContactEnquiry[]>(`/api/admin/enquiries${suffix}`, {}, token);
  },
  updateEnquiryStatus: (token: string, id: string, status: EnquiryStatus) =>
    request<ContactEnquiry>(
      `/api/admin/enquiries/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token
    ),
  deleteEnquiry: (token: string, id: string) =>
    request<{ ok: boolean }>(`/api/admin/enquiries/${encodeURIComponent(id)}`, { method: 'DELETE' }, token),

  getMedia: (token: string, search?: string, type?: 'image' | 'video') => {
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (type) qs.set('type', type);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<MediaAsset[]>(`/api/admin/media${suffix}`, {}, token);
  },
  signMediaUpload: (token: string, resourceType: 'image' | 'video') =>
    request<{
      cloudName: string;
      apiKey: string;
      timestamp: number;
      signature: string;
      folder: string;
      publicId: string;
      resourceType: 'image' | 'video';
      uploadUrl: string;
    }>(
      '/api/admin/media/sign',
      { method: 'POST', body: JSON.stringify({ resourceType }) },
      token
    ),
  registerMedia: (
    token: string,
    payload: {
      url: string;
      publicId: string;
      resourceType: 'image' | 'video';
      filename: string;
      originalName: string;
      mimeType: string;
      sizeBytes: number;
      width?: number;
      height?: number;
      duration?: number;
      alt: string;
    }
  ) =>
    request<MediaAsset>(
      '/api/admin/media/register',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  deleteMedia: (token: string, id: string) =>
    request<{ ok: boolean; cloudinaryDeleted?: boolean }>(
      `/api/admin/media/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    ),

  getSettings: (token: string) => request<WebsiteSettings>('/api/admin/settings', {}, token),
  updateSettings: (token: string, payload: WebsiteSettings) =>
    request<WebsiteSettings>('/api/admin/settings', { method: 'PATCH', body: JSON.stringify(payload) }, token),
};
