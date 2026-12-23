import type {
  DbProfileInput,
  DbValidationErrors,
  ResponderRecord,
} from '../types/responder';

export const RESPONDER_COLUMNS = [
  'id',
  'label',
  'imsi',
  'msisdn',
  'subscriber_state',
  'ps_subscriber_state',
  'eps_subscriber_state',
  '5g_subscriber_state',
  'rat',
  'age_of_location',
  'ps_aol',
  'eps_aol',
  'mcc',
  'mnc',
  'lac',
  'ci',
  'gnbid',
  'tai',
  'lai',
  'gnb_length',
  'longitude',
  'latitude',
  'type_of_shape',
  'uncertainty_code',
  'power_on',
  'airplane_mode',
  'updated_at',
] as const;

export function isValidTableName(name: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(name.trim());
}

/**
 * RFC 4180 CSV escaping with spreadsheet formula-injection neutralization.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function responderToRowValues(row: ResponderRecord): Array<string | number> {
  return [
    row.id,
    row.label ?? '',
    row.imsi,
    row.msisdn,
    row.subscriber_state,
    row.ps_subscriber_state,
    row.eps_subscriber_state,
    row.fiveg_subscriber_state,
    row.rat,
    row.age_of_location,
    row.ps_aol,
    row.eps_aol,
    row.mcc,
    row.mnc,
    row.lac,
    row.ci,
    row.gnbid ?? '',
    row.tai,
    row.lai,
    row.gnb_length,
    row.longitude,
    row.latitude,
    row.type_of_shape,
    row.uncertainty_code,
    row.power_on ? 1 : 0,
    row.airplane_mode ? 1 : 0,
    row.updated_at,
  ];
}

export function formatCsvRow(row: ResponderRecord): string {
  return responderToRowValues(row).map(escapeCsvCell).join(',');
}

export function formatRespondersCsv(rows: ResponderRecord[]): string {
  const header = RESPONDER_COLUMNS.join(',');
  if (rows.length === 0) return `${header}\n`;
  return `${header}\n${rows.map(formatCsvRow).join('\n')}\n`;
}

export function escapeSqlString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\0/g, '\\0')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r');
}

export function formatSqlHeader(tableName = 'RESPONDER'): string {
  const safeTable = isValidTableName(tableName) ? tableName.trim() : 'RESPONDER';
  return `-- CellSim Desk SQL Export (${safeTable})
-- Generated at ${new Date().toISOString()}

CREATE TABLE IF NOT EXISTS \`${safeTable}\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`label\` VARCHAR(100) NULL,
  \`imsi\` VARCHAR(15) NOT NULL,
  \`msisdn\` VARCHAR(15) NOT NULL,
  \`subscriber_state\` VARCHAR(64) NOT NULL,
  \`ps_subscriber_state\` VARCHAR(64) NOT NULL,
  \`eps_subscriber_state\` VARCHAR(64) NOT NULL,
  \`5g_subscriber_state\` VARCHAR(64) NOT NULL,
  \`rat\` ENUM('2G', '3G', '4G', '5G') NOT NULL,
  \`age_of_location\` INT UNSIGNED NOT NULL DEFAULT 0,
  \`ps_aol\` INT UNSIGNED NOT NULL DEFAULT 0,
  \`eps_aol\` INT UNSIGNED NOT NULL DEFAULT 0,
  \`mcc\` VARCHAR(3) NOT NULL,
  \`mnc\` VARCHAR(3) NOT NULL,
  \`lac\` INT UNSIGNED NOT NULL DEFAULT 0,
  \`ci\` INT UNSIGNED NOT NULL DEFAULT 0,
  \`gnbid\` VARCHAR(16) NOT NULL DEFAULT '',
  \`tai\` VARCHAR(32) NOT NULL DEFAULT '',
  \`lai\` VARCHAR(32) NOT NULL DEFAULT '',
  \`gnb_length\` TINYINT UNSIGNED NOT NULL DEFAULT 24,
  \`longitude\` DECIMAL(10, 6) NOT NULL DEFAULT 0.000000,
  \`latitude\` DECIMAL(9, 6) NOT NULL DEFAULT 0.000000,
  \`type_of_shape\` VARCHAR(64) NOT NULL DEFAULT 'Ellipsoid Point',
  \`uncertainty_code\` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  \`power_on\` TINYINT(1) NOT NULL DEFAULT 1,
  \`airplane_mode\` TINYINT(1) NOT NULL DEFAULT 0,
  \`updated_at\` VARCHAR(40) NOT NULL,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uq_responder_imsi\` (\`imsi\`),
  KEY \`idx_responder_msisdn\` (\`msisdn\`),
  KEY \`idx_responder_rat\` (\`rat\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

`;
}

export function formatSqlValueList(row: ResponderRecord): string {
  const numericIndices = new Set([0, 9, 10, 11, 14, 15, 19, 20, 21, 23, 24, 25]);
  const values = responderToRowValues(row);
  return `(${values
    .map((val, idx) => {
      if (numericIndices.has(idx)) {
        const num = Number(val);
        return Number.isFinite(num) ? String(num) : '0';
      }
      return `'${escapeSqlString(String(val))}'`;
    })
    .join(', ')})`;
}

export function formatRespondersSql(rows: ResponderRecord[], tableName = 'RESPONDER'): string {
  const safeTable = isValidTableName(tableName) ? tableName.trim() : 'RESPONDER';
  const columnList = RESPONDER_COLUMNS.map((c) => `\`${c}\``).join(', ');
  let out = formatSqlHeader(safeTable);

  const batchSize = 250;
  for (let i = 0; i < rows.length; i += batchSize) {
    const slice = rows.slice(i, i + batchSize);
    out += `INSERT INTO \`${safeTable}\` (${columnList}) VALUES\n`;
    out += slice.map(formatSqlValueList).join(',\n');
    out += ';\n\n';
  }
  return out;
}

export function validateDbProfileInput(raw: Partial<DbProfileInput>): DbValidationErrors {
  const errors: DbValidationErrors = {};
  const name = String(raw.name ?? '').trim();
  if (!name || name.length > 80) {
    errors.name = 'Profile name is required (max 80 characters).';
  }

  if (raw.engine !== 'sqlite' && raw.engine !== 'mariadb') {
    errors.engine = 'Engine must be MariaDB/MySQL or Local SQLite.';
  }

  const tableName = String(raw.table_name ?? '').trim();
  if (!isValidTableName(tableName)) {
    errors.table_name = 'Use only letters, numbers, and underscores (must start with a letter or _).';
  }

  if (raw.engine === 'mariadb') {
    const host = String(raw.host ?? '').trim();
    if (!host || host.length > 255 || /\s/.test(host)) {
      errors.host = 'Enter a valid hostname or IP address.';
    }

    const port = Number(raw.port);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      errors.port = 'Port must be between 1 and 65535.';
    }

    const dbName = String(raw.database_name ?? '').trim();
    if (!dbName || dbName.length > 64) {
      errors.database_name = 'Database name is required (max 64 characters).';
    }

    const username = String(raw.username ?? '').trim();
    if (!username || username.length > 64) {
      errors.username = 'Username is required.';
    }
  }

  return errors;
}

export function normalizePageLimit(rawLimit: unknown): 25 | 50 | 100 {
  const num = Number(rawLimit);
  if (num === 50) return 50;
  if (num === 100) return 100;
  return 25;
}
