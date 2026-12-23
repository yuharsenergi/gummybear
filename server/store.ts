import fs from 'fs';
import path from 'path';
import type { ResponderRecord, SmsMessage } from '../src/types/responder.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const RESPONDERS_FILE = path.join(DATA_DIR, 'responders.json');
const SMS_FILE = path.join(DATA_DIR, 'sms_logs.json');

const SEED_RESPONDERS: ResponderRecord[] = [
  {
    id: 1,
    label: 'Jakarta Central · Lab 01',
    imsi: '510100123456701',
    msisdn: '628119001001',
    subscriber_state: 'assumedIdle',
    ps_subscriber_state: 'attachedReachableForPaging',
    eps_subscriber_state: 'ecmConnected',
    fiveg_subscriber_state: '5GMM-REGISTERED',
    rat: '5G',
    age_of_location: 2,
    ps_aol: 1,
    eps_aol: 1,
    mcc: '510',
    mnc: '10',
    lac: 1204,
    ci: 45210,
    gnbid: '0042A8',
    tai: '510-10-0102',
    lai: '510-10-1204',
    gnb_length: 24,
    longitude: 106.827153,
    latitude: -6.17511,
    type_of_shape: 'Ellipsoid Point with Uncertainty Circle',
    uncertainty_code: 12,
    power_on: true,
    airplane_mode: false,
    updated_at: '2026-12-22T09:00:00.000Z',
  },
  {
    id: 2,
    label: 'Surabaya Harbor · Lab 02',
    imsi: '510010987654302',
    msisdn: '628159002002',
    subscriber_state: 'assumedIdle',
    ps_subscriber_state: 'pdpContextActive',
    eps_subscriber_state: 'ecmConnected',
    fiveg_subscriber_state: '5GMM-DEREGISTERED',
    rat: '4G',
    age_of_location: 6,
    ps_aol: 4,
    eps_aol: 2,
    mcc: '510',
    mnc: '01',
    lac: 2140,
    ci: 88104,
    gnbid: '001F30',
    tai: '510-01-0214',
    lai: '510-01-2140',
    gnb_length: 22,
    longitude: 112.752088,
    latitude: -7.257472,
    type_of_shape: 'Ellipsoid Point with Uncertainty Ellipse',
    uncertainty_code: 22,
    power_on: true,
    airplane_mode: false,
    updated_at: '2026-12-22T08:45:00.000Z',
  },
  {
    id: 3,
    label: 'Bandung North · Lab 03',
    imsi: '510110445566703',
    msisdn: '628179003003',
    subscriber_state: 'camelBusy',
    ps_subscriber_state: 'attachedReachableForPaging',
    eps_subscriber_state: 'emmDeregistered',
    fiveg_subscriber_state: '5GMM-DEREGISTERED',
    rat: '3G',
    age_of_location: 14,
    ps_aol: 9,
    eps_aol: 48,
    mcc: '510',
    mnc: '11',
    lac: 3012,
    ci: 19402,
    gnbid: '000000',
    tai: '510-11-0000',
    lai: '510-11-3012',
    gnb_length: 24,
    longitude: 107.619123,
    latitude: -6.917464,
    type_of_shape: 'Ellipsoid Point',
    uncertainty_code: 30,
    power_on: true,
    airplane_mode: false,
    updated_at: '2026-12-22T08:20:00.000Z',
  },
  {
    id: 4,
    label: 'Denpasar Field · Lab 04',
    imsi: '510890778899104',
    msisdn: '628969004004',
    subscriber_state: 'assumedIdle',
    ps_subscriber_state: 'attachedNotReachableForPaging',
    eps_subscriber_state: 'emmDeregistered',
    fiveg_subscriber_state: '5GMM-DEREGISTERED',
    rat: '2G',
    age_of_location: 28,
    ps_aol: 120,
    eps_aol: 180,
    mcc: '510',
    mnc: '89',
    lac: 4105,
    ci: 6214,
    gnbid: '000000',
    tai: '510-89-0000',
    lai: '510-89-4105',
    gnb_length: 22,
    longitude: 115.212629,
    latitude: -8.670458,
    type_of_shape: 'Ellipsoid Point with Uncertainty Circle',
    uncertainty_code: 45,
    power_on: true,
    airplane_mode: false,
    updated_at: '2026-12-22T07:55:00.000Z',
  },
  {
    id: 5,
    label: 'Medan Hub · Lab 05',
    imsi: '510100554433205',
    msisdn: '628129005005',
    subscriber_state: 'netDetNotReachable',
    ps_subscriber_state: 'detached',
    eps_subscriber_state: 'emmDeregistered',
    fiveg_subscriber_state: '5GMM-DEREGISTERED',
    rat: '4G',
    age_of_location: 95,
    ps_aol: 95,
    eps_aol: 95,
    mcc: '510',
    mnc: '10',
    lac: 5201,
    ci: 31022,
    gnbid: '002B11',
    tai: '510-10-0520',
    lai: '510-10-5201',
    gnb_length: 26,
    longitude: 98.672223,
    latitude: 3.595196,
    type_of_shape: 'Polygon',
    uncertainty_code: 18,
    power_on: false,
    airplane_mode: false,
    updated_at: '2026-12-22T06:40:00.000Z',
  },
  {
    id: 6,
    label: 'Singapore Roam · Lab 06',
    imsi: '525010112233406',
    msisdn: '6598765432',
    subscriber_state: 'assumedIdle',
    ps_subscriber_state: 'connected',
    eps_subscriber_state: 'ecmConnected',
    fiveg_subscriber_state: 'CM-CONNECTED',
    rat: '5G',
    age_of_location: 1,
    ps_aol: 1,
    eps_aol: 1,
    mcc: '525',
    mnc: '01',
    lac: 804,
    ci: 71209,
    gnbid: '009C40',
    tai: '525-01-0080',
    lai: '525-01-0804',
    gnb_length: 28,
    longitude: 103.819836,
    latitude: 1.352083,
    type_of_shape: 'Ellipsoid Arc',
    uncertainty_code: 8,
    power_on: true,
    airplane_mode: false,
    updated_at: '2026-12-22T09:10:00.000Z',
  },
];

const SEED_SMS: SmsMessage[] = [
  {
    id: 1,
    responder_id: 1,
    sender_msisdn: '628119001001',
    recipient_msisdn: '628159002002',
    body: 'Handover check complete on gNB 0042A8 (5G SA).',
    rat_used: '5G',
    status: 'delivered',
    sent_at: '2026-12-22T09:05:00.000Z',
  },
  {
    id: 2,
    responder_id: 2,
    sender_msisdn: '628159002002',
    recipient_msisdn: '628119001001',
    body: 'ACK from Surabaya LTE node. Latency nominal.',
    rat_used: '4G',
    status: 'delivered',
    sent_at: '2026-12-22T09:06:15.000Z',
  },
];

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function writeJsonAtomic(filePath: string, payload: unknown): void {
  ensureDataDir();
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

function readJson<T>(filePath: string, seed: T): T {
  ensureDataDir();
  if (!fs.existsSync(filePath)) {
    writeJsonAtomic(filePath, seed);
    return structuredClone(seed);
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw) as T;
}

export function listResponders(): ResponderRecord[] {
  return readJson<ResponderRecord[]>(RESPONDERS_FILE, SEED_RESPONDERS);
}

export function saveResponders(rows: ResponderRecord[]): void {
  writeJsonAtomic(RESPONDERS_FILE, rows);
}

export function listSmsMessages(): SmsMessage[] {
  return readJson<SmsMessage[]>(SMS_FILE, SEED_SMS);
}

export function saveSmsMessages(rows: SmsMessage[]): void {
  writeJsonAtomic(SMS_FILE, rows);
}
