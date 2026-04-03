export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

export interface ApiErrorEnvelope {
  success: false;
  error?: {
    message?: string;
  };
}

export interface Summary {
  applicationCount: number;
  releaseCount: number;
  draftCount: number;
  publishedCount: number;
  archivedCount: number;
}

export interface Application {
  id: string;
  name: string;
  slug: string;
  platform: string;
  description: string;
  createdAt: string;
}

export interface Release {
  id: string;
  applicationId: string;
  applicationName: string;
  version: string;
  channel: string;
  buildNumber: number;
  notes: string;
  fileName: string;
  fileSize: number;
  checksum: string;
  status: string;
  publishedAt: string;
  createdAt: string;
}

export interface ApplicationReleaseSummary {
  releaseCount: number;
  draftCount: number;
  publishedCount: number;
  archivedCount: number;
  latestVersion: string;
}

export interface ApplicationDetail {
  application: Application;
  summary: ApplicationReleaseSummary;
  releases: Release[];
}

export interface CreateApplicationInput {
  name: string;
  slug: string;
  platform: string;
  description: string;
}

export interface UpdateApplicationInput {
  name: string;
  slug: string;
  platform: string;
  description: string;
}

export interface CreateReleaseInput {
  applicationId: string;
  version: string;
  channel: string;
  buildNumber: number;
  notes: string;
  fileName: string;
  fileSize: number;
  checksum: string;
  publishNow: boolean;
}

export interface UpdateReleaseInput {
  version: string;
  channel: string;
  buildNumber: number;
  notes: string;
  fileName: string;
  fileSize: number;
  checksum: string;
}

export interface UpdateReleaseStatusInput {
  status: 'draft' | 'published' | 'archived';
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `request failed: ${response.status}`;
    try {
      const payload = (await response.json()) as ApiErrorEnvelope;
      if (payload.error?.message) {
        message = payload.error.message;
      }
    } catch {
      // Ignore JSON decode failures and keep default message.
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return null as T;
  }

  const payload = (await response.json()) as ApiEnvelope<T>;
  return payload.data;
}

export function fetchSummary(): Promise<Summary> {
  return request<Summary>('/api/v1/summary');
}

export function fetchApplications(): Promise<Application[]> {
  return request<Application[]>('/api/v1/applications');
}

export function fetchReleases(): Promise<Release[]> {
  return request<Release[]>('/api/v1/releases');
}

export function fetchApplicationDetail(id: string): Promise<ApplicationDetail> {
  return request<ApplicationDetail>(`/api/v1/applications/${id}`);
}

export function fetchReleaseDetail(id: string): Promise<Release> {
  return request<Release>(`/api/v1/releases/${id}`);
}

export function createApplication(input: CreateApplicationInput): Promise<Application> {
  return request<Application>('/api/v1/applications', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateApplication(id: string, input: UpdateApplicationInput): Promise<Application> {
  return request<Application>(`/api/v1/applications/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function deleteApplication(id: string): Promise<void> {
  await request<null>(`/api/v1/applications/${id}`, {
    method: 'DELETE',
  });
}

export function createRelease(input: CreateReleaseInput): Promise<Release> {
  return request<Release>('/api/v1/releases', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateRelease(id: string, input: UpdateReleaseInput): Promise<Release> {
  return request<Release>(`/api/v1/releases/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function updateReleaseStatus(
  id: string,
  input: UpdateReleaseStatusInput,
): Promise<Release> {
  return request<Release>(`/api/v1/releases/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}
