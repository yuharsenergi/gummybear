export type RatType = '2G' | '3G' | '4G' | '5G';

export const RAT_OPTIONS: readonly RatType[] = ['2G', '3G', '4G', '5G'] as const;

export const PAGE_SIZE_OPTIONS = [25, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZE_OPTIONS)[number];
export type SearchField = 'all' | 'imsi' | 'msisdn';
export type DbEngine = 'sqlite' | 'mariadb';

export const SUBSCRIBER_STATES = [
  'assumedIdle',
  'camelBusy',
  'netDetNotReachable',
  'notProvidedFromVLR',
  'detached',
] as const;

export const PS_SUBSCRIBER_STATES = [
  'detached',
  'attachedNotReachableForPaging',
  'attachedReachableForPaging',
  'connected',
  'pdpContextActive',
] as const;

export const EPS_SUBSCRIBER_STATES = [
  'emmDeregistered',
  'emmRegistered',
  'ecmIdle',
  'ecmConnected',
] as const;

export const FIVEG_SUBSCRIBER_STATES = [
  '5GMM-DEREGISTERED',
  '5GMM-REGISTERED',
  'CM-IDLE',
  'CM-CONNECTED',
] as const;

export const SHAPES = [
  'Ellipsoid Point',
  'Ellipsoid Point with Uncertainty Circle',
  'Ellipsoid Point with Uncertainty Ellipse',
  'Polygon',
  'Ellipsoid Arc',
] as const;

export interface ResponderRecord {
  id: number;
  label: string;
  imsi: string;
  msisdn: string;
  subscriber_state: string;
  ps_subscriber_state: string;
  eps_subscriber_state: string;
  fiveg_subscriber_state: string;
  rat: RatType;
  age_of_location: number;
  ps_aol: number;
  eps_aol: number;
  mcc: string;
  mnc: string;
  lac: number;
  ci: number;
  gnbid: string;
  tai: string;
  lai: string;
  gnb_length: number;
  longitude: number;
  latitude: number;
  type_of_shape: string;
  uncertainty_code: number;
  power_on: boolean;
  airplane_mode: boolean;
  updated_at: string;
}

export interface ResponderInput {
  label?: string;
  imsi: string;
  msisdn: string;
  subscriber_state: string;
  ps_subscriber_state: string;
  eps_subscriber_state: string;
  fiveg_subscriber_state: string;
  rat: RatType;
  age_of_location: number;
  ps_aol: number;
  eps_aol: number;
  mcc: string;
  mnc: string;
  lac: number;
  ci: number;
  gnbid: string;
  tai: string;
  lai: string;
  gnb_length: number;
  longitude: number;
  latitude: number;
  type_of_shape: string;
  uncertainty_code: number;
  power_on?: boolean;
  airplane_mode?: boolean;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DbProfile {
  id: number;
  name: string;
  engine: DbEngine;
  host: string;
  port: number;
  database_name: string;
  username: string;
  has_password: boolean;
  table_name: string;
  is_active: boolean;
  is_builtin: boolean;
  last_loaded_at: string | null;
  row_count_cache: number | null;
  created_at: string;
  updated_at: string;
}

export interface DbProfileInput {
  name: string;
  engine: DbEngine;
  host: string;
  port: number;
  database_name: string;
  username: string;
  password?: string;
  table_name: string;
}

export type DbValidationErrors = Partial<Record<keyof DbProfileInput, string>>;

export interface SmsMessage {
  id: number;
  responder_id: number;
  sender_msisdn: string;
  recipient_msisdn: string;
  body: string;
  rat_used: RatType;
  status: 'delivered' | 'queued' | 'failed';
  sent_at: string;
}

export interface NetworkEvent {
  id: string;
  timestamp: string;
  type: 'rat' | 'power' | 'airplane' | 'sms' | 'load' | 'db';
  summary: string;
  detail: string;
}

export type ValidationErrors = Partial<Record<keyof ResponderInput | 'recipient_msisdn' | 'body', string>>;
