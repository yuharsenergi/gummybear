export type RatType = '2G' | '3G' | '4G' | '5G';

export const RAT_OPTIONS: readonly RatType[] = ['2G', '3G', '4G', '5G'] as const;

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
