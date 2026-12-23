import type {
  DbProfile,
  DbProfileInput,
  DbValidationErrors,
  PageSize,
  PaginationMeta,
  RatType,
  ResponderInput,
  ResponderRecord,
  SearchField,
  SmsMessage,
  ValidationErrors,
} from '../types/responder';

export class ApiError extends Error {
  status: number;
  fieldErrors?: ValidationErrors | DbValidationErrors;

  constructor(message: string, status: number, fieldErrors?: ValidationErrors | DbValidationErrors) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: T;
    error?: string;
    errors?: ValidationErrors | DbValidationErrors;
  };

  if (!response.ok) {
    throw new ApiError(
      payload.error ?? `Request failed (${response.status}).`,
      response.status,
      payload.errors,
    );
  }

  return payload.data as T;
}

export interface ResponderListResponse {
  data: ResponderRecord[];
  pagination: PaginationMeta;
  activeDb: {
    id: number;
    name: string;
    engine: 'sqlite' | 'mariadb';
    table_name: string;
  };
}

export async function fetchResponders(params?: {
  search?: string;
  searchBy?: SearchField;
  rat?: string;
  page?: number;
  limit?: PageSize;
}): Promise<ResponderListResponse> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.searchBy) qs.set('searchBy', params.searchBy);
  if (params?.rat && params.rat !== 'ALL') qs.set('rat', params.rat);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));

  const response = await fetch(`/api/responders?${qs.toString()}`, {
    headers: { 'Content-Type': 'application/json' },
  });
  const payload = (await response.json().catch(() => ({}))) as Partial<ResponderListResponse> & {
    error?: string;
  };
  if (!response.ok) {
    throw new ApiError(payload.error ?? `Request failed (${response.status}).`, response.status);
  }
  return payload as ResponderListResponse;
}

export function createResponder(input: ResponderInput): Promise<ResponderRecord> {
  return requestJson<ResponderRecord>('/api/responders', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateResponder(id: number, input: ResponderInput): Promise<ResponderRecord> {
  return requestJson<ResponderRecord>(`/api/responders/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteResponder(id: number): Promise<ResponderRecord> {
  return requestJson<ResponderRecord>(`/api/responders/${id}`, {
    method: 'DELETE',
  });
}

export function switchResponderRat(id: number, rat: RatType): Promise<ResponderRecord> {
  return requestJson<ResponderRecord>(`/api/responders/${id}/rat`, {
    method: 'PATCH',
    body: JSON.stringify({ rat }),
  });
}

export function toggleResponderPower(id: number, powerOn: boolean): Promise<ResponderRecord> {
  return requestJson<ResponderRecord>(`/api/responders/${id}/power`, {
    method: 'PATCH',
    body: JSON.stringify({ power_on: powerOn }),
  });
}

export function toggleResponderAirplane(id: number, airplaneMode: boolean): Promise<ResponderRecord> {
  return requestJson<ResponderRecord>(`/api/responders/${id}/airplane`, {
    method: 'PATCH',
    body: JSON.stringify({ airplane_mode: airplaneMode }),
  });
}

export function getExportUrl(format: 'csv' | 'sql'): string {
  return `/api/responders/export?format=${format}`;
}

export function fetchDbProfiles(): Promise<DbProfile[]> {
  return requestJson<DbProfile[]>('/api/databases');
}

export function createDbProfile(input: DbProfileInput): Promise<DbProfile> {
  return requestJson<DbProfile>('/api/databases', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateDbProfile(id: number, input: DbProfileInput): Promise<DbProfile> {
  return requestJson<DbProfile>(`/api/databases/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteDbProfile(id: number): Promise<{ id: number }> {
  return requestJson<{ id: number }>(`/api/databases/${id}`, {
    method: 'DELETE',
  });
}

export function loadDbProfile(id: number): Promise<{ activeDb: DbProfile; rowCount: number }> {
  return requestJson<{ activeDb: DbProfile; rowCount: number }>(`/api/databases/${id}/load`, {
    method: 'POST',
  });
}

export function fetchSmsMessages(msisdn?: string): Promise<SmsMessage[]> {
  const query = msisdn ? `?msisdn=${encodeURIComponent(msisdn)}` : '';
  return requestJson<SmsMessage[]>(`/api/sms${query}`);
}

export function sendSmsMessage(input: {
  responder_id: number;
  recipient_msisdn: string;
  body: string;
}): Promise<SmsMessage> {
  return requestJson<SmsMessage>('/api/sms', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
