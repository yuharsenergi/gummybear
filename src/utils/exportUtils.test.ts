import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeCsvCell,
  escapeSqlString,
  formatRespondersCsv,
  formatRespondersSql,
  isValidTableName,
  normalizePageLimit,
  validateDbProfileInput,
} from './exportUtils';
import type { ResponderRecord } from '../types/responder';

const sampleRow: ResponderRecord = {
  id: 7,
  label: 'Node "Alpha", Lab',
  imsi: '510100123456707',
  msisdn: '628119001007',
  subscriber_state: 'assumedIdle',
  ps_subscriber_state: 'connected',
  eps_subscriber_state: 'ecmConnected',
  fiveg_subscriber_state: '5GMM-REGISTERED',
  rat: '5G',
  age_of_location: 3,
  ps_aol: 2,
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
  type_of_shape: 'Ellipsoid Point',
  uncertainty_code: 12,
  power_on: true,
  airplane_mode: false,
  updated_at: '2026-12-22T09:00:00.000Z',
};

test('isValidTableName rejects injection attempts and allows valid identifiers', () => {
  assert.equal(isValidTableName('RESPONDER'), true);
  assert.equal(isValidTableName('staging_responder_2026'), true);
  assert.equal(isValidTableName('RESPONDER; DROP TABLE x'), false);
  assert.equal(isValidTableName('123bad'), false);
  assert.equal(isValidTableName(''), false);
});

test('escapeCsvCell quotes commas/quotes, preserves negative numbers, and neutralizes formula injection', () => {
  assert.equal(escapeCsvCell('simple'), 'simple');
  assert.equal(escapeCsvCell(-6.17511), '-6.17511');
  assert.equal(escapeCsvCell('a, "b"'), '"a, ""b"""');
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('+62812'), "'+62812");
});

test('formatRespondersCsv outputs header and escaped row data', () => {
  const csv = formatRespondersCsv([sampleRow]);
  const lines = csv.trim().split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].startsWith('id,label,imsi,msisdn,'));
  assert.ok(lines[1].includes('"Node ""Alpha"", Lab"'));
  assert.ok(lines[1].includes('510100123456707'));
});

test('escapeSqlString and formatRespondersSql produce safe MariaDB statements', () => {
  assert.equal(escapeSqlString("O'Reilly\\test"), "O\\'Reilly\\\\test");
  const sql = formatRespondersSql([{ ...sampleRow, label: "Lab's 01" }], 'RESPONDER');
  assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS `RESPONDER`'));
  assert.ok(sql.includes('INSERT INTO `RESPONDER`'));
  assert.ok(sql.includes("'Lab\\'s 01'"));
  assert.ok(sql.includes('`5g_subscriber_state`'));
});

test('validateDbProfileInput validates mariadb credentials and table names', () => {
  assert.deepEqual(
    validateDbProfileInput({
      name: 'Staging MariaDB',
      engine: 'mariadb',
      host: '10.0.0.12',
      port: 3306,
      database_name: 'cellsim_staging',
      username: 'tester',
      table_name: 'RESPONDER',
    }),
    {},
  );
  const errs = validateDbProfileInput({
    name: '',
    engine: 'mariadb',
    host: 'bad host',
    port: 99999,
    database_name: '',
    username: '',
    table_name: 'bad;table',
  });
  assert.ok(errs.name);
  assert.ok(errs.host);
  assert.ok(errs.port);
  assert.ok(errs.database_name);
  assert.ok(errs.username);
  assert.ok(errs.table_name);
});

test('normalizePageLimit snaps to 25, 50, or 100 defaulting to 25', () => {
  assert.equal(normalizePageLimit(25), 25);
  assert.equal(normalizePageLimit(50), 50);
  assert.equal(normalizePageLimit(100), 100);
  assert.equal(normalizePageLimit(999999), 25);
  assert.equal(normalizePageLimit(undefined), 25);
});
