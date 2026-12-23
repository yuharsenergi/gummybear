import {
  EPS_SUBSCRIBER_STATES,
  FIVEG_SUBSCRIBER_STATES,
  PS_SUBSCRIBER_STATES,
  RAT_OPTIONS,
  SHAPES,
  SUBSCRIBER_STATES,
  type RatType,
  type ResponderInput,
  type ResponderRecord,
  type ValidationErrors,
} from '../types/responder';

const CARRIER_MAP: Record<string, string> = {
  '510-10': 'Telkomsel',
  '510-01': 'Indosat Ooredoo',
  '510-11': 'XL Axiata',
  '510-89': 'Tri Indonesia',
  '510-09': 'Smartfren',
  '525-01': 'Singtel',
  '525-05': 'StarHub',
  '502-12': 'Maxis',
  '310-410': 'AT&T',
  '234-15': 'Vodafone UK',
};

export function resolveCarrierName(mcc: string, mnc: string): string {
  const key = `${mcc.trim()}-${mnc.trim()}`;
  return CARRIER_MAP[key] ?? `PLMN ${mcc}${mnc}`;
}

export function getRatDetails(rat: RatType): {
  techName: string;
  bandLabel: string;
  signalBars: number;
  downlinkLabel: string;
  latencyLabel: string;
} {
  switch (rat) {
    case '5G':
      return {
        techName: '5G NR SA',
        bandLabel: 'n78 · 3500 MHz',
        signalBars: 4,
        downlinkLabel: '640 Mbps',
        latencyLabel: '12 ms',
      };
    case '4G':
      return {
        techName: '4G LTE-A',
        bandLabel: 'Band 3 · 1800 MHz',
        signalBars: 4,
        downlinkLabel: '115 Mbps',
        latencyLabel: '28 ms',
      };
    case '3G':
      return {
        techName: '3G HSPA+',
        bandLabel: 'Band 1 · 2100 MHz',
        signalBars: 3,
        downlinkLabel: '21 Mbps',
        latencyLabel: '64 ms',
      };
    case '2G':
      return {
        techName: '2G GSM/EDGE',
        bandLabel: 'GSM 900 MHz',
        signalBars: 2,
        downlinkLabel: '0.2 Mbps',
        latencyLabel: '190 ms',
      };
  }
}

export function computeRatTransition(
  current: ResponderRecord,
  nextRat: RatType,
): Partial<ResponderRecord> {
  if (!current.power_on || current.airplane_mode) {
    return {
      rat: nextRat,
      updated_at: new Date().toISOString(),
    };
  }

  const baseGnb = current.gnbid && current.gnbid !== '000000' ? current.gnbid : '0042A8';
  const lai = `${current.mcc}-${current.mnc}-${current.lac}`;
  const taiCode = String(Math.floor(current.lac / 10)).padStart(4, '0');
  const tai = `${current.mcc}-${current.mnc}-${taiCode}`;

  switch (nextRat) {
    case '5G':
      return {
        rat: '5G',
        subscriber_state: 'assumedIdle',
        ps_subscriber_state: 'attachedReachableForPaging',
        eps_subscriber_state: 'ecmConnected',
        fiveg_subscriber_state: '5GMM-REGISTERED',
        age_of_location: 0,
        ps_aol: 0,
        eps_aol: 0,
        gnbid: baseGnb,
        tai,
        lai,
        updated_at: new Date().toISOString(),
      };
    case '4G':
      return {
        rat: '4G',
        subscriber_state: 'assumedIdle',
        ps_subscriber_state: 'pdpContextActive',
        eps_subscriber_state: 'ecmConnected',
        fiveg_subscriber_state: '5GMM-DEREGISTERED',
        age_of_location: 0,
        ps_aol: 0,
        eps_aol: 0,
        gnbid: baseGnb,
        tai,
        lai,
        updated_at: new Date().toISOString(),
      };
    case '3G':
      return {
        rat: '3G',
        subscriber_state: 'assumedIdle',
        ps_subscriber_state: 'attachedReachableForPaging',
        eps_subscriber_state: 'emmDeregistered',
        fiveg_subscriber_state: '5GMM-DEREGISTERED',
        age_of_location: 0,
        ps_aol: 0,
        eps_aol: Math.max(current.eps_aol, 15),
        gnbid: '000000',
        tai: `${current.mcc}-${current.mnc}-0000`,
        lai,
        updated_at: new Date().toISOString(),
      };
    case '2G':
      return {
        rat: '2G',
        subscriber_state: 'assumedIdle',
        ps_subscriber_state: 'attachedNotReachableForPaging',
        eps_subscriber_state: 'emmDeregistered',
        fiveg_subscriber_state: '5GMM-DEREGISTERED',
        age_of_location: 0,
        ps_aol: Math.max(current.ps_aol, 5),
        eps_aol: Math.max(current.eps_aol, 30),
        gnbid: '000000',
        tai: `${current.mcc}-${current.mnc}-0000`,
        lai,
        updated_at: new Date().toISOString(),
      };
  }
}

export function computePowerState(
  current: ResponderRecord,
  powerOn: boolean,
): Partial<ResponderRecord> {
  if (!powerOn) {
    return {
      power_on: false,
      subscriber_state: 'netDetNotReachable',
      ps_subscriber_state: 'detached',
      eps_subscriber_state: 'emmDeregistered',
      fiveg_subscriber_state: '5GMM-DEREGISTERED',
      updated_at: new Date().toISOString(),
    };
  }

  if (current.airplane_mode) {
    return {
      power_on: true,
      subscriber_state: 'detached',
      ps_subscriber_state: 'detached',
      eps_subscriber_state: 'emmDeregistered',
      fiveg_subscriber_state: '5GMM-DEREGISTERED',
      updated_at: new Date().toISOString(),
    };
  }

  return {
    ...computeRatTransition({ ...current, power_on: true, airplane_mode: false }, current.rat),
    power_on: true,
  };
}

export function computeAirplaneState(
  current: ResponderRecord,
  airplaneMode: boolean,
): Partial<ResponderRecord> {
  if (airplaneMode) {
    return {
      airplane_mode: true,
      subscriber_state: 'detached',
      ps_subscriber_state: 'detached',
      eps_subscriber_state: 'emmDeregistered',
      fiveg_subscriber_state: '5GMM-DEREGISTERED',
      updated_at: new Date().toISOString(),
    };
  }

  if (!current.power_on) {
    return {
      airplane_mode: false,
      updated_at: new Date().toISOString(),
    };
  }

  return {
    ...computeRatTransition({ ...current, airplane_mode: false }, current.rat),
    airplane_mode: false,
  };
}

/**
 * 3GPP TS 23.032 uncertainty distance approximation: r = 10 * (1.1^K - 1) meters.
 */
export function getUncertaintyMeters(uncertaintyCode: number): number {
  const k = Math.max(0, Math.min(127, Math.round(uncertaintyCode)));
  return Math.round(10 * (Math.pow(1.1, k) - 1));
}

export function formatUncertainty(uncertaintyCode: number): string {
  const meters = getUncertaintyMeters(uncertaintyCode);
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`;
  }
  return `${meters} m`;
}

export function calculateSmsSegments(text: string): { length: number; segments: number; maxPerSegment: number } {
  const length = text.length;
  const isUnicode = /[^\x00-\x7F]/.test(text);
  const singleLimit = isUnicode ? 70 : 160;
  const concatLimit = isUnicode ? 67 : 153;
  if (length === 0) {
    return { length: 0, segments: 0, maxPerSegment: singleLimit };
  }
  if (length <= singleLimit) {
    return { length, segments: 1, maxPerSegment: singleLimit };
  }
  return {
    length,
    segments: Math.ceil(length / concatLimit),
    maxPerSegment: concatLimit,
  };
}

export function validateResponderInput(raw: Partial<ResponderInput>): ValidationErrors {
  const errors: ValidationErrors = {};

  const imsi = String(raw.imsi ?? '').trim();
  if (!/^\d{15}$/.test(imsi)) {
    errors.imsi = 'IMSI must be exactly 15 numeric digits.';
  }

  const msisdn = String(raw.msisdn ?? '').trim();
  if (!/^\d{7,15}$/.test(msisdn)) {
    errors.msisdn = 'MSISDN must contain 7 to 15 numeric digits (no + or spaces).';
  }

  if (!raw.subscriber_state || !SUBSCRIBER_STATES.includes(raw.subscriber_state as (typeof SUBSCRIBER_STATES)[number])) {
    errors.subscriber_state = 'Select a valid CS subscriber state.';
  }

  if (!raw.ps_subscriber_state || !PS_SUBSCRIBER_STATES.includes(raw.ps_subscriber_state as (typeof PS_SUBSCRIBER_STATES)[number])) {
    errors.ps_subscriber_state = 'Select a valid PS subscriber state.';
  }

  if (!raw.eps_subscriber_state || !EPS_SUBSCRIBER_STATES.includes(raw.eps_subscriber_state as (typeof EPS_SUBSCRIBER_STATES)[number])) {
    errors.eps_subscriber_state = 'Select a valid EPS subscriber state.';
  }

  if (!raw.fiveg_subscriber_state || !FIVEG_SUBSCRIBER_STATES.includes(raw.fiveg_subscriber_state as (typeof FIVEG_SUBSCRIBER_STATES)[number])) {
    errors.fiveg_subscriber_state = 'Select a valid 5G subscriber state.';
  }

  if (!raw.rat || !RAT_OPTIONS.includes(raw.rat)) {
    errors.rat = 'RAT must be 2G, 3G, 4G, or 5G.';
  }

  const aolFields: Array<[keyof ResponderInput, string]> = [
    ['age_of_location', 'Age of Location'],
    ['ps_aol', 'PS AoL'],
    ['eps_aol', 'EPS AoL'],
  ];
  for (const [key, label] of aolFields) {
    const val = Number(raw[key]);
    if (raw[key] === undefined || raw[key] === null || Number.isNaN(val) || !Number.isInteger(val) || val < 0 || val > 65535) {
      errors[key] = `${label} must be an integer between 0 and 65535.`;
    }
  }

  const mcc = String(raw.mcc ?? '').trim();
  if (!/^\d{3}$/.test(mcc)) {
    errors.mcc = 'MCC must be exactly 3 digits.';
  }

  const mnc = String(raw.mnc ?? '').trim();
  if (!/^\d{2,3}$/.test(mnc)) {
    errors.mnc = 'MNC must be 2 or 3 digits.';
  }

  const lac = Number(raw.lac);
  if (raw.lac === undefined || Number.isNaN(lac) || !Number.isInteger(lac) || lac < 0 || lac > 65535) {
    errors.lac = 'LAC must be an integer between 0 and 65535.';
  }

  const ci = Number(raw.ci);
  if (raw.ci === undefined || Number.isNaN(ci) || !Number.isInteger(ci) || ci < 0 || ci > 268435455) {
    errors.ci = 'CI must be an integer between 0 and 268435455.';
  }

  const gnbid = String(raw.gnbid ?? '').trim();
  if (gnbid.length > 0 && !/^[0-9A-Fa-f]{1,10}$/.test(gnbid)) {
    errors.gnbid = 'gNB ID must be 1 to 10 hexadecimal characters.';
  }

  const tai = String(raw.tai ?? '').trim();
  if (!tai || tai.length > 32) {
    errors.tai = 'TAI is required (max 32 characters).';
  }

  const lai = String(raw.lai ?? '').trim();
  if (!lai || lai.length > 32) {
    errors.lai = 'LAI is required (max 32 characters).';
  }

  const gnbLen = Number(raw.gnb_length);
  if (raw.gnb_length === undefined || Number.isNaN(gnbLen) || !Number.isInteger(gnbLen) || gnbLen < 22 || gnbLen > 32) {
    errors.gnb_length = 'gNB Length must be an integer between 22 and 32 bits.';
  }

  const lng = Number(raw.longitude);
  if (raw.longitude === undefined || Number.isNaN(lng) || lng < -180 || lng > 180) {
    errors.longitude = 'Longitude must be between -180 and 180.';
  }

  const lat = Number(raw.latitude);
  if (raw.latitude === undefined || Number.isNaN(lat) || lat < -90 || lat > 90) {
    errors.latitude = 'Latitude must be between -90 and 90.';
  }

  if (!raw.type_of_shape || !SHAPES.includes(raw.type_of_shape as (typeof SHAPES)[number])) {
    errors.type_of_shape = 'Select a valid 3GPP shape type.';
  }

  const unc = Number(raw.uncertainty_code);
  if (raw.uncertainty_code === undefined || Number.isNaN(unc) || !Number.isInteger(unc) || unc < 0 || unc > 127) {
    errors.uncertainty_code = 'Uncertainty code must be an integer between 0 and 127.';
  }

  return errors;
}

export function validateSmsInput(recipientMsisdn: string, body: string): ValidationErrors {
  const errors: ValidationErrors = {};
  const cleanRecipient = recipientMsisdn.trim();
  if (!/^\d{5,15}$/.test(cleanRecipient)) {
    errors.recipient_msisdn = 'Enter a valid numeric MSISDN (5 to 15 digits).';
  }
  const cleanBody = body.trim();
  if (!cleanBody) {
    errors.body = 'Message text cannot be empty.';
  } else if (cleanBody.length > 640) {
    errors.body = 'Message text cannot exceed 640 characters.';
  }
  return errors;
}
