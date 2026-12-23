import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import type {
  DbEngine,
  DbProfile,
  DbProfileInput,
  RatType,
  ResponderInput,
  ResponderRecord,
  SearchField,
  SmsMessage,
} from '../src/types/responder.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'cellsim.sqlite');

export interface DbProfileSecret extends DbProfile {
  password: string;
}

const SEED_RESPONDERS: Omit<ResponderRecord, 'id'>[] = [
  {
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

let dbInstance: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_FILE);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS db_connections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      engine TEXT NOT NULL CHECK(engine IN ('sqlite', 'mariadb')),
      host TEXT NOT NULL DEFAULT '',
      port INTEGER NOT NULL DEFAULT 3306,
      database_name TEXT NOT NULL DEFAULT '',
      username TEXT NOT NULL DEFAULT '',
      password TEXT NOT NULL DEFAULT '',
      table_name TEXT NOT NULL DEFAULT 'RESPONDER',
      is_active INTEGER NOT NULL DEFAULT 0,
      is_builtin INTEGER NOT NULL DEFAULT 0,
      last_loaded_at TEXT,
      row_count_cache INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS RESPONDER (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL DEFAULT '',
      imsi TEXT NOT NULL UNIQUE,
      msisdn TEXT NOT NULL,
      subscriber_state TEXT NOT NULL,
      ps_subscriber_state TEXT NOT NULL,
      eps_subscriber_state TEXT NOT NULL,
      fiveg_subscriber_state TEXT NOT NULL,
      rat TEXT NOT NULL,
      age_of_location INTEGER NOT NULL DEFAULT 0,
      ps_aol INTEGER NOT NULL DEFAULT 0,
      eps_aol INTEGER NOT NULL DEFAULT 0,
      mcc TEXT NOT NULL,
      mnc TEXT NOT NULL,
      lac INTEGER NOT NULL DEFAULT 0,
      ci INTEGER NOT NULL DEFAULT 0,
      gnbid TEXT NOT NULL DEFAULT '',
      tai TEXT NOT NULL DEFAULT '',
      lai TEXT NOT NULL DEFAULT '',
      gnb_length INTEGER NOT NULL DEFAULT 24,
      longitude REAL NOT NULL DEFAULT 0,
      latitude REAL NOT NULL DEFAULT 0,
      type_of_shape TEXT NOT NULL DEFAULT 'Ellipsoid Point',
      uncertainty_code INTEGER NOT NULL DEFAULT 0,
      power_on INTEGER NOT NULL DEFAULT 1,
      airplane_mode INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_responder_msisdn ON RESPONDER (msisdn);
    CREATE INDEX IF NOT EXISTS idx_responder_rat ON RESPONDER (rat);

    CREATE TABLE IF NOT EXISTS SMS_LOGS (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      responder_id INTEGER NOT NULL,
      sender_msisdn TEXT NOT NULL,
      recipient_msisdn TEXT NOT NULL,
      body TEXT NOT NULL,
      rat_used TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'delivered',
      sent_at TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();

  // Seed RESPONDER table if empty
  const respCount = (db.prepare('SELECT COUNT(*) AS cnt FROM RESPONDER').get() as { cnt: number }).cnt;
  if (respCount === 0) {
    const insertResp = db.prepare(`
      INSERT INTO RESPONDER (
        label, imsi, msisdn,
        subscriber_state, ps_subscriber_state, eps_subscriber_state, fiveg_subscriber_state,
        rat, age_of_location, ps_aol, eps_aol,
        mcc, mnc, lac, ci, gnbid, tai, lai, gnb_length,
        longitude, latitude, type_of_shape, uncertainty_code,
        power_on, airplane_mode, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `);
    for (const r of SEED_RESPONDERS) {
      insertResp.run(
        r.label, r.imsi, r.msisdn,
        r.subscriber_state, r.ps_subscriber_state, r.eps_subscriber_state, r.fiveg_subscriber_state,
        r.rat, r.age_of_location, r.ps_aol, r.eps_aol,
        r.mcc, r.mnc, r.lac, r.ci, r.gnbid, r.tai, r.lai, r.gnb_length,
        r.longitude, r.latitude, r.type_of_shape, r.uncertainty_code,
        r.power_on ? 1 : 0, r.airplane_mode ? 1 : 0, r.updated_at,
      );
    }
  }

  // Seed SMS_LOGS if empty
  const smsCount = (db.prepare('SELECT COUNT(*) AS cnt FROM SMS_LOGS').get() as { cnt: number }).cnt;
  if (smsCount === 0) {
    const insertSms = db.prepare(`
      INSERT INTO SMS_LOGS (responder_id, sender_msisdn, recipient_msisdn, body, rat_used, status, sent_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertSms.run(1, '628119001001', '628159002002', 'Handover check complete on gNB 0042A8 (5G SA).', '5G', 'delivered', '2026-12-22T09:05:00.000Z');
    insertSms.run(2, '628159002002', '628119001001', 'ACK from Surabaya LTE node. Latency nominal.', '4G', 'delivered', '2026-12-22T09:06:15.000Z');
  }

  // Seed built-in Local SQLite connection profile if empty
  const connCount = (db.prepare('SELECT COUNT(*) AS cnt FROM db_connections').get() as { cnt: number }).cnt;
  if (connCount === 0) {
    const seededRows = (db.prepare('SELECT COUNT(*) AS cnt FROM RESPONDER').get() as { cnt: number }).cnt;
    db.prepare(`
      INSERT INTO db_connections (
        name, engine, host, port, database_name, username, password, table_name,
        is_active, is_builtin, last_loaded_at, row_count_cache, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'Local SQLite (Default)',
      'sqlite',
      './data/cellsim.sqlite',
      0,
      'cellsim',
      'local',
      '',
      'RESPONDER',
      1,
      1,
      now,
      seededRows,
      now,
      now,
    );
  }

  dbInstance = db;
  return db;
}

function mapResponderRow(row: Record<string, unknown>): ResponderRecord {
  return {
    id: Number(row.id),
    label: String(row.label ?? ''),
    imsi: String(row.imsi ?? ''),
    msisdn: String(row.msisdn ?? ''),
    subscriber_state: String(row.subscriber_state ?? ''),
    ps_subscriber_state: String(row.ps_subscriber_state ?? ''),
    eps_subscriber_state: String(row.eps_subscriber_state ?? ''),
    fiveg_subscriber_state: String(row.fiveg_subscriber_state ?? row['5g_subscriber_state'] ?? ''),
    rat: String(row.rat ?? '4G') as RatType,
    age_of_location: Number(row.age_of_location ?? 0),
    ps_aol: Number(row.ps_aol ?? 0),
    eps_aol: Number(row.eps_aol ?? 0),
    mcc: String(row.mcc ?? ''),
    mnc: String(row.mnc ?? ''),
    lac: Number(row.lac ?? 0),
    ci: Number(row.ci ?? 0),
    gnbid: String(row.gnbid ?? ''),
    tai: String(row.tai ?? ''),
    lai: String(row.lai ?? ''),
    gnb_length: Number(row.gnb_length ?? 24),
    longitude: Number(row.longitude ?? 0),
    latitude: Number(row.latitude ?? 0),
    type_of_shape: String(row.type_of_shape ?? 'Ellipsoid Point'),
    uncertainty_code: Number(row.uncertainty_code ?? 0),
    power_on: Boolean(row.power_on),
    airplane_mode: Boolean(row.airplane_mode),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapDbProfile(row: Record<string, unknown>): DbProfile {
  return {
    id: Number(row.id),
    name: String(row.name),
    engine: String(row.engine) as DbEngine,
    host: String(row.host ?? ''),
    port: Number(row.port ?? 3306),
    database_name: String(row.database_name ?? ''),
    username: String(row.username ?? ''),
    has_password: Boolean(row.password && String(row.password).length > 0),
    table_name: String(row.table_name ?? 'RESPONDER'),
    is_active: Boolean(row.is_active),
    is_builtin: Boolean(row.is_builtin),
    last_loaded_at: row.last_loaded_at ? String(row.last_loaded_at) : null,
    row_count_cache: row.row_count_cache !== null && row.row_count_cache !== undefined ? Number(row.row_count_cache) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapDbProfileSecret(row: Record<string, unknown>): DbProfileSecret {
  return {
    ...mapDbProfile(row),
    password: String(row.password ?? ''),
  };
}

/* ==================== DB CONNECTION PROFILES ==================== */

export function listDbProfiles(): DbProfile[] {
  const rows = getDb()
    .prepare('SELECT * FROM db_connections ORDER BY is_builtin DESC, is_active DESC, id ASC')
    .all() as Record<string, unknown>[];
  return rows.map(mapDbProfile);
}

export function getDbProfileSecretById(id: number): DbProfileSecret | null {
  const row = getDb()
    .prepare('SELECT * FROM db_connections WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapDbProfileSecret(row) : null;
}

export function getActiveDbProfileSecret(): DbProfileSecret {
  const db = getDb();
  let row = db
    .prepare('SELECT * FROM db_connections WHERE is_active = 1 LIMIT 1')
    .get() as Record<string, unknown> | undefined;
  if (!row) {
    row = db
      .prepare('SELECT * FROM db_connections ORDER BY is_builtin DESC, id ASC LIMIT 1')
      .get() as Record<string, unknown>;
  }
  return mapDbProfileSecret(row);
}

export function createDbProfile(input: DbProfileInput): DbProfile {
  const now = new Date().toISOString();
  const isSqlite = input.engine === 'sqlite';
  const result = getDb()
    .prepare(`
      INSERT INTO db_connections (
        name, engine, host, port, database_name, username, password, table_name,
        is_active, is_builtin, last_loaded_at, row_count_cache, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, NULL, NULL, ?, ?)
    `)
    .run(
      input.name.trim(),
      input.engine,
      isSqlite ? (input.host.trim() || './data/cellsim.sqlite') : input.host.trim(),
      isSqlite ? 0 : Number(input.port),
      isSqlite ? (input.database_name.trim() || 'cellsim') : input.database_name.trim(),
      isSqlite ? 'local' : input.username.trim(),
      isSqlite ? '' : (input.password ?? ''),
      input.table_name.trim(),
      now,
      now,
    );
  const created = getDbProfileSecretById(Number(result.lastInsertRowid))!;
  const { password: _hidden, ...publicProfile } = created;
  return publicProfile;
}

export function updateDbProfile(id: number, input: DbProfileInput): DbProfile | null {
  const existing = getDbProfileSecretById(id);
  if (!existing) return null;
  const now = new Date().toISOString();
  const isSqlite = input.engine === 'sqlite';
  const nextPassword =
    isSqlite ? '' : input.password && input.password.length > 0 ? input.password : existing.password;

  getDb()
    .prepare(`
      UPDATE db_connections
      SET name = ?, engine = ?, host = ?, port = ?, database_name = ?,
          username = ?, password = ?, table_name = ?, updated_at = ?
      WHERE id = ?
    `)
    .run(
      input.name.trim(),
      existing.is_builtin ? existing.engine : input.engine,
      isSqlite ? (input.host.trim() || existing.host) : input.host.trim(),
      isSqlite ? 0 : Number(input.port),
      isSqlite ? (input.database_name.trim() || existing.database_name) : input.database_name.trim(),
      isSqlite ? 'local' : input.username.trim(),
      nextPassword,
      input.table_name.trim(),
      now,
      id,
    );

  const updated = getDbProfileSecretById(id)!;
  const { password: _hidden, ...publicProfile } = updated;
  return publicProfile;
}

export function deleteDbProfile(id: number): { deleted: boolean; reason?: string } {
  const existing = getDbProfileSecretById(id);
  if (!existing) return { deleted: false, reason: 'not_found' };
  if (existing.is_builtin) return { deleted: false, reason: 'builtin' };

  const db = getDb();
  db.prepare('DELETE FROM db_connections WHERE id = ?').run(id);
  if (existing.is_active) {
    db.prepare('UPDATE db_connections SET is_active = 1 WHERE is_builtin = 1').run();
  }
  return { deleted: true };
}

export function activateDbProfile(id: number, rowCount: number): DbProfile | null {
  const existing = getDbProfileSecretById(id);
  if (!existing) return null;
  const now = new Date().toISOString();
  const db = getDb();
  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare('UPDATE db_connections SET is_active = 0').run();
    db.prepare(
      'UPDATE db_connections SET is_active = 1, last_loaded_at = ?, row_count_cache = ?, updated_at = ? WHERE id = ?',
    ).run(now, rowCount, now, id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  const updated = getDbProfileSecretById(id)!;
  const { password: _hidden, ...publicProfile } = updated;
  return publicProfile;
}

export function updateCachedRowCount(id: number, rowCount: number): void {
  getDb()
    .prepare('UPDATE db_connections SET row_count_cache = ?, updated_at = ? WHERE id = ?')
    .run(rowCount, new Date().toISOString(), id);
}

/* ==================== LOCAL SQLITE RESPONDER CRUD ==================== */

export interface ResponderQueryOptions {
  search?: string;
  searchBy?: SearchField;
  rat?: string;
  page?: number;
  limit?: number;
}

export function querySqliteResponders(options: ResponderQueryOptions): {
  data: ResponderRecord[];
  total: number;
} {
  const db = getDb();
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (options.rat && ['2G', '3G', '4G', '5G'].includes(options.rat)) {
    conditions.push('rat = ?');
    params.push(options.rat);
  }

  const term = String(options.search ?? '').trim();
  if (term) {
    if (options.searchBy === 'imsi') {
      conditions.push('imsi LIKE ?');
      params.push(`${term}%`);
    } else if (options.searchBy === 'msisdn') {
      conditions.push('msisdn LIKE ?');
      params.push(`${term}%`);
    } else {
      const likeTerm = `%${term}%`;
      conditions.push('(imsi LIKE ? OR msisdn LIKE ? OR label LIKE ? OR tai LIKE ? OR lai LIKE ? OR gnbid LIKE ?)');
      params.push(likeTerm, likeTerm, likeTerm, likeTerm, likeTerm, likeTerm);
    }
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const limit = Math.max(1, Math.min(100, Number(options.limit ?? 25)));
  const page = Math.max(1, Number(options.page ?? 1));
  const offset = (page - 1) * limit;

  const totalRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM RESPONDER ${whereSql}`)
    .get(...params) as { cnt: number };

  const rows = db
    .prepare(`SELECT * FROM RESPONDER ${whereSql} ORDER BY id ASC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset) as Record<string, unknown>[];

  return {
    data: rows.map(mapResponderRow),
    total: Number(totalRow.cnt),
  };
}

export function getAllSqliteResponders(): ResponderRecord[] {
  const rows = getDb()
    .prepare('SELECT * FROM RESPONDER ORDER BY id ASC')
    .all() as Record<string, unknown>[];
  return rows.map(mapResponderRow);
}

export function countSqliteResponders(): number {
  const row = getDb()
    .prepare('SELECT COUNT(*) AS cnt FROM RESPONDER')
    .get() as { cnt: number };
  return Number(row.cnt);
}

export function getSqliteResponderById(id: number): ResponderRecord | null {
  const row = getDb()
    .prepare('SELECT * FROM RESPONDER WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapResponderRow(row) : null;
}

export function findSqliteResponderByImsi(imsi: string, excludeId?: number): ResponderRecord | null {
  const row = excludeId
    ? (getDb().prepare('SELECT * FROM RESPONDER WHERE imsi = ? AND id != ? LIMIT 1').get(imsi, excludeId) as Record<string, unknown> | undefined)
    : (getDb().prepare('SELECT * FROM RESPONDER WHERE imsi = ? LIMIT 1').get(imsi) as Record<string, unknown> | undefined);
  return row ? mapResponderRow(row) : null;
}

export function createSqliteResponder(input: ResponderInput): ResponderRecord {
  const now = new Date().toISOString();
  const res = getDb()
    .prepare(`
      INSERT INTO RESPONDER (
        label, imsi, msisdn,
        subscriber_state, ps_subscriber_state, eps_subscriber_state, fiveg_subscriber_state,
        rat, age_of_location, ps_aol, eps_aol,
        mcc, mnc, lac, ci, gnbid, tai, lai, gnb_length,
        longitude, latitude, type_of_shape, uncertainty_code,
        power_on, airplane_mode, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `)
    .run(
      input.label || `SIM ${input.imsi.slice(-4)}`,
      input.imsi,
      input.msisdn,
      input.subscriber_state,
      input.ps_subscriber_state,
      input.eps_subscriber_state,
      input.fiveg_subscriber_state,
      input.rat,
      input.age_of_location,
      input.ps_aol,
      input.eps_aol,
      input.mcc,
      input.mnc,
      input.lac,
      input.ci,
      input.gnbid || '000000',
      input.tai,
      input.lai,
      input.gnb_length,
      input.longitude,
      input.latitude,
      input.type_of_shape,
      input.uncertainty_code,
      input.power_on === false ? 0 : 1,
      input.airplane_mode ? 1 : 0,
      now,
    );
  return getSqliteResponderById(Number(res.lastInsertRowid))!;
}

export function updateSqliteResponder(id: number, input: ResponderInput): ResponderRecord | null {
  const existing = getSqliteResponderById(id);
  if (!existing) return null;
  const now = new Date().toISOString();
  getDb()
    .prepare(`
      UPDATE RESPONDER SET
        label = ?, imsi = ?, msisdn = ?,
        subscriber_state = ?, ps_subscriber_state = ?, eps_subscriber_state = ?, fiveg_subscriber_state = ?,
        rat = ?, age_of_location = ?, ps_aol = ?, eps_aol = ?,
        mcc = ?, mnc = ?, lac = ?, ci = ?, gnbid = ?, tai = ?, lai = ?, gnb_length = ?,
        longitude = ?, latitude = ?, type_of_shape = ?, uncertainty_code = ?,
        power_on = ?, airplane_mode = ?, updated_at = ?
      WHERE id = ?
    `)
    .run(
      input.label || `SIM ${input.imsi.slice(-4)}`,
      input.imsi,
      input.msisdn,
      input.subscriber_state,
      input.ps_subscriber_state,
      input.eps_subscriber_state,
      input.fiveg_subscriber_state,
      input.rat,
      input.age_of_location,
      input.ps_aol,
      input.eps_aol,
      input.mcc,
      input.mnc,
      input.lac,
      input.ci,
      input.gnbid || '000000',
      input.tai,
      input.lai,
      input.gnb_length,
      input.longitude,
      input.latitude,
      input.type_of_shape,
      input.uncertainty_code,
      (input.power_on ?? existing.power_on) ? 1 : 0,
      (input.airplane_mode ?? existing.airplane_mode) ? 1 : 0,
      now,
      id,
    );
  return getSqliteResponderById(id);
}

export function patchSqliteResponder(id: number, patch: Partial<ResponderRecord>): ResponderRecord | null {
  const existing = getSqliteResponderById(id);
  if (!existing) return null;
  const merged: ResponderRecord = { ...existing, ...patch, updated_at: new Date().toISOString() };
  return updateSqliteResponder(id, merged);
}

export function deleteSqliteResponder(id: number): ResponderRecord | null {
  const existing = getSqliteResponderById(id);
  if (!existing) return null;
  getDb().prepare('DELETE FROM RESPONDER WHERE id = ?').run(id);
  return existing;
}

/* ==================== LOCAL SQLITE SMS LOGS ==================== */

export function listSqliteSmsMessages(msisdn?: string): SmsMessage[] {
  const db = getDb();
  const rows = msisdn
    ? (db.prepare('SELECT * FROM SMS_LOGS WHERE sender_msisdn = ? OR recipient_msisdn = ? ORDER BY id ASC').all(msisdn, msisdn) as Record<string, unknown>[])
    : (db.prepare('SELECT * FROM SMS_LOGS ORDER BY id ASC').all() as Record<string, unknown>[]);
  return rows.map((r) => ({
    id: Number(r.id),
    responder_id: Number(r.responder_id),
    sender_msisdn: String(r.sender_msisdn),
    recipient_msisdn: String(r.recipient_msisdn),
    body: String(r.body),
    rat_used: String(r.rat_used) as RatType,
    status: String(r.status) as SmsMessage['status'],
    sent_at: String(r.sent_at),
  }));
}

export function createSqliteSmsMessage(msg: Omit<SmsMessage, 'id'>): SmsMessage {
  const res = getDb()
    .prepare(`
      INSERT INTO SMS_LOGS (responder_id, sender_msisdn, recipient_msisdn, body, rat_used, status, sent_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(msg.responder_id, msg.sender_msisdn, msg.recipient_msisdn, msg.body, msg.rat_used, msg.status, msg.sent_at);
  return { id: Number(res.lastInsertRowid), ...msg };
}
