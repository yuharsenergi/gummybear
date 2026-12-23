import mysql from 'mysql2/promise';
import type {
  RatType,
  ResponderInput,
  ResponderRecord,
} from '../src/types/responder.ts';
import { isValidTableName } from '../src/utils/exportUtils.ts';
import {
  countSqliteResponders,
  createSqliteResponder,
  deleteSqliteResponder,
  findSqliteResponderByImsi,
  getActiveDbProfileSecret,
  getAllSqliteResponders,
  getSqliteResponderById,
  patchSqliteResponder,
  querySqliteResponders,
  updateSqliteResponder,
  type DbProfileSecret,
  type ResponderQueryOptions,
} from './store.ts';

function sanitizeTableName(name: string): string {
  if (!isValidTableName(name)) {
    throw new Error('Invalid table name configured.');
  }
  return name.trim();
}

function mapMariaDbRow(row: Record<string, unknown>): ResponderRecord {
  return {
    id: Number(row.id ?? 0),
    label: String(row.label ?? `SIM ${String(row.imsi ?? '').slice(-4)}`),
    imsi: String(row.imsi ?? ''),
    msisdn: String(row.msisdn ?? ''),
    subscriber_state: String(row.subscriber_state ?? 'assumedIdle'),
    ps_subscriber_state: String(row.ps_subscriber_state ?? 'detached'),
    eps_subscriber_state: String(row.eps_subscriber_state ?? 'emmDeregistered'),
    fiveg_subscriber_state: String(row['5g_subscriber_state'] ?? row.fiveg_subscriber_state ?? '5GMM-DEREGISTERED'),
    rat: (['2G', '3G', '4G', '5G'].includes(String(row.rat)) ? String(row.rat) : '4G') as RatType,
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
    power_on: row.power_on === undefined ? true : Boolean(Number(row.power_on)),
    airplane_mode: row.airplane_mode === undefined ? false : Boolean(Number(row.airplane_mode)),
    updated_at: row.updated_at ? new Date(String(row.updated_at)).toISOString() : new Date().toISOString(),
  };
}

async function openMariaDb(profile: DbProfileSecret): Promise<mysql.Connection> {
  return mysql.createConnection({
    host: profile.host,
    port: profile.port || 3306,
    user: profile.username,
    password: profile.password,
    database: profile.database_name,
    connectTimeout: 5000,
  });
}

export async function testAndCountProfile(profile: DbProfileSecret): Promise<number> {
  if (profile.engine === 'sqlite') {
    return countSqliteResponders();
  }
  const table = sanitizeTableName(profile.table_name);
  const conn = await openMariaDb(profile);
  try {
    const [rows] = await conn.execute(`SELECT COUNT(*) AS cnt FROM \`${table}\``);
    const list = rows as Array<{ cnt: number }>;
    return Number(list[0]?.cnt ?? 0);
  } finally {
    await conn.end().catch(() => {});
  }
}

export async function queryActiveResponders(options: ResponderQueryOptions): Promise<{
  data: ResponderRecord[];
  total: number;
  profile: DbProfileSecret;
}> {
  const profile = getActiveDbProfileSecret();
  if (profile.engine === 'sqlite') {
    const result = querySqliteResponders(options);
    return { ...result, profile };
  }

  const table = sanitizeTableName(profile.table_name);
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (options.rat && ['2G', '3G', '4G', '5G'].includes(options.rat)) {
    conditions.push('`rat` = ?');
    params.push(options.rat);
  }

  const term = String(options.search ?? '').trim();
  if (term) {
    if (options.searchBy === 'imsi') {
      conditions.push('`imsi` LIKE ?');
      params.push(`${term}%`);
    } else if (options.searchBy === 'msisdn') {
      conditions.push('`msisdn` LIKE ?');
      params.push(`${term}%`);
    } else {
      const likeTerm = `%${term}%`;
      conditions.push('(`imsi` LIKE ? OR `msisdn` LIKE ? OR `tai` LIKE ? OR `lai` LIKE ? OR `gnbid` LIKE ?)');
      params.push(likeTerm, likeTerm, likeTerm, likeTerm, likeTerm);
    }
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const limit = Math.max(1, Math.min(100, Number(options.limit ?? 25)));
  const page = Math.max(1, Number(options.page ?? 1));
  const offset = (page - 1) * limit;

  const conn = await openMariaDb(profile);
  try {
    const [countRows] = await conn.execute(`SELECT COUNT(*) AS cnt FROM \`${table}\` ${whereSql}`, params);
    const total = Number((countRows as Array<{ cnt: number }>)[0]?.cnt ?? 0);

    const [dataRows] = await conn.query(
      `SELECT * FROM \`${table}\` ${whereSql} ORDER BY \`id\` ASC LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    return {
      data: (dataRows as Record<string, unknown>[]).map(mapMariaDbRow),
      total,
      profile,
    };
  } finally {
    await conn.end().catch(() => {});
  }
}

export async function getAllActiveRespondersForExport(): Promise<{
  rows: ResponderRecord[];
  tableName: string;
}> {
  const profile = getActiveDbProfileSecret();
  if (profile.engine === 'sqlite') {
    return { rows: getAllSqliteResponders(), tableName: profile.table_name || 'RESPONDER' };
  }
  const table = sanitizeTableName(profile.table_name);
  const conn = await openMariaDb(profile);
  try {
    const [rows] = await conn.query(`SELECT * FROM \`${table}\` ORDER BY \`id\` ASC`);
    return {
      rows: (rows as Record<string, unknown>[]).map(mapMariaDbRow),
      tableName: table,
    };
  } finally {
    await conn.end().catch(() => {});
  }
}

export async function getActiveResponderById(id: number): Promise<ResponderRecord | null> {
  const profile = getActiveDbProfileSecret();
  if (profile.engine === 'sqlite') {
    return getSqliteResponderById(id);
  }
  const table = sanitizeTableName(profile.table_name);
  const conn = await openMariaDb(profile);
  try {
    const [rows] = await conn.execute(`SELECT * FROM \`${table}\` WHERE \`id\` = ? LIMIT 1`, [id]);
    const list = rows as Record<string, unknown>[];
    return list[0] ? mapMariaDbRow(list[0]) : null;
  } finally {
    await conn.end().catch(() => {});
  }
}

export async function createActiveResponder(input: ResponderInput): Promise<
  | { record: ResponderRecord; duplicate?: false }
  | { duplicate: true }
> {
  const profile = getActiveDbProfileSecret();
  if (profile.engine === 'sqlite') {
    if (findSqliteResponderByImsi(input.imsi)) return { duplicate: true };
    return { record: createSqliteResponder(input) };
  }
  const table = sanitizeTableName(profile.table_name);
  const conn = await openMariaDb(profile);
  try {
    const [dup] = await conn.execute(`SELECT \`id\` FROM \`${table}\` WHERE \`imsi\` = ? LIMIT 1`, [input.imsi]);
    if ((dup as unknown[]).length > 0) return { duplicate: true };

    const [res] = await conn.execute(
      `INSERT INTO \`${table}\` (
        label, imsi, msisdn,
        subscriber_state, ps_subscriber_state, eps_subscriber_state, \`5g_subscriber_state\`,
        rat, age_of_location, ps_aol, eps_aol,
        mcc, mnc, lac, ci, gnbid, tai, lai, gnb_length,
        longitude, latitude, type_of_shape, uncertainty_code,
        power_on, airplane_mode
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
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
      ],
    );
    const insertId = Number((res as mysql.ResultSetHeader).insertId);
    const [created] = await conn.execute(`SELECT * FROM \`${table}\` WHERE \`id\` = ? LIMIT 1`, [insertId]);
    return { record: mapMariaDbRow((created as Record<string, unknown>[])[0]) };
  } finally {
    await conn.end().catch(() => {});
  }
}

export async function updateActiveResponder(id: number, input: ResponderInput): Promise<
  | { record: ResponderRecord | null; duplicate?: false }
  | { duplicate: true }
> {
  const profile = getActiveDbProfileSecret();
  if (profile.engine === 'sqlite') {
    if (findSqliteResponderByImsi(input.imsi, id)) return { duplicate: true };
    return { record: updateSqliteResponder(id, input) };
  }
  const table = sanitizeTableName(profile.table_name);
  const conn = await openMariaDb(profile);
  try {
    const [dup] = await conn.execute(`SELECT \`id\` FROM \`${table}\` WHERE \`imsi\` = ? AND \`id\` != ? LIMIT 1`, [input.imsi, id]);
    if ((dup as unknown[]).length > 0) return { duplicate: true };

    const [res] = await conn.execute(
      `UPDATE \`${table}\` SET
        label = ?, imsi = ?, msisdn = ?,
        subscriber_state = ?, ps_subscriber_state = ?, eps_subscriber_state = ?, \`5g_subscriber_state\` = ?,
        rat = ?, age_of_location = ?, ps_aol = ?, eps_aol = ?,
        mcc = ?, mnc = ?, lac = ?, ci = ?, gnbid = ?, tai = ?, lai = ?, gnb_length = ?,
        longitude = ?, latitude = ?, type_of_shape = ?, uncertainty_code = ?,
        power_on = ?, airplane_mode = ?
      WHERE \`id\` = ?`,
      [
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
        id,
      ],
    );
    if ((res as mysql.ResultSetHeader).affectedRows === 0) return { record: null };
    const [rows] = await conn.execute(`SELECT * FROM \`${table}\` WHERE \`id\` = ? LIMIT 1`, [id]);
    return { record: mapMariaDbRow((rows as Record<string, unknown>[])[0]) };
  } finally {
    await conn.end().catch(() => {});
  }
}

export async function patchActiveResponder(id: number, patch: Partial<ResponderRecord>): Promise<ResponderRecord | null> {
  const profile = getActiveDbProfileSecret();
  if (profile.engine === 'sqlite') {
    return patchSqliteResponder(id, patch);
  }
  const existing = await getActiveResponderById(id);
  if (!existing) return null;
  const merged = { ...existing, ...patch };
  const result = await updateActiveResponder(id, merged);
  return 'record' in result ? result.record : null;
}

export async function deleteActiveResponder(id: number): Promise<ResponderRecord | null> {
  const profile = getActiveDbProfileSecret();
  if (profile.engine === 'sqlite') {
    return deleteSqliteResponder(id);
  }
  const existing = await getActiveResponderById(id);
  if (!existing) return null;
  const table = sanitizeTableName(profile.table_name);
  const conn = await openMariaDb(profile);
  try {
    await conn.execute(`DELETE FROM \`${table}\` WHERE \`id\` = ?`, [id]);
    return existing;
  } finally {
    await conn.end().catch(() => {});
  }
}
