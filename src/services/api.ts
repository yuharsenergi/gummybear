import type {
  RatType,
  ResponderInput,
  ResponderRecord,
  SmsMessage,
  ValidationErrors,
} from '../types/responder';

export class ApiError extends Error {
  status: number;
  fieldErrors?: ValidationErrors;

  constructor(message: string, status: number, fieldErrors?: ValidationErrors) {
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
    errors?: ValidationErrors;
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

export function fetchResponders(params?: { search?: string; rat?: string }): Promise<ResponderRecord[]> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.rat && params.rat !== 'ALL') qs.set('rat', params.rat);
  const query = qs.toString();
  return requestJson<ResponderRecord[]>(`/api/responders${query ? `?${query}` : ''}`);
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
