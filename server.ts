import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  activateDbProfile,
  createDbProfile,
  createSqliteSmsMessage,
  deleteDbProfile,
  getDbProfileSecretById,
  listDbProfiles,
  listSqliteSmsMessages,
  updateCachedRowCount,
  updateDbProfile,
} from './server/store.ts';
import {
  createActiveResponder,
  deleteActiveResponder,
  getActiveResponderById,
  getAllActiveRespondersForExport,
  patchActiveResponder,
  queryActiveResponders,
  testAndCountProfile,
  updateActiveResponder,
} from './server/dataSource.ts';
import {
  computeAirplaneState,
  computePowerState,
  computeRatTransition,
  validateResponderInput,
  validateSmsInput,
} from './src/utils/responderLogic.ts';
import {
  formatRespondersCsv,
  formatRespondersSql,
  normalizePageLimit,
  validateDbProfileInput,
} from './src/utils/exportUtils.ts';
import {
  RAT_OPTIONS,
  type DbEngine,
  type DbProfileInput,
  type RatType,
  type ResponderInput,
  type ResponderRecord,
  type SearchField,
} from './src/types/responder.ts';

const PORT = Number(process.env.PORT ?? 3000);
const isProduction = process.env.NODE_ENV === 'production';

function normalizeResponderInput(body: Record<string, unknown>, existing?: ResponderRecord): ResponderInput {
  return {
    label: String(body.label ?? existing?.label ?? '').trim().slice(0, 100),
    imsi: String(body.imsi ?? '').trim(),
    msisdn: String(body.msisdn ?? '').trim(),
    subscriber_state: String(body.subscriber_state ?? '').trim(),
    ps_subscriber_state: String(body.ps_subscriber_state ?? '').trim(),
    eps_subscriber_state: String(body.eps_subscriber_state ?? '').trim(),
    fiveg_subscriber_state: String(body.fiveg_subscriber_state ?? '').trim(),
    rat: String(body.rat ?? '').trim() as RatType,
    age_of_location: Number(body.age_of_location),
    ps_aol: Number(body.ps_aol),
    eps_aol: Number(body.eps_aol),
    mcc: String(body.mcc ?? '').trim(),
    mnc: String(body.mnc ?? '').trim(),
    lac: Number(body.lac),
    ci: Number(body.ci),
    gnbid: String(body.gnbid ?? '').trim().toUpperCase(),
    tai: String(body.tai ?? '').trim(),
    lai: String(body.lai ?? '').trim(),
    gnb_length: Number(body.gnb_length),
    longitude: Number(body.longitude),
    latitude: Number(body.latitude),
    type_of_shape: String(body.type_of_shape ?? '').trim(),
    uncertainty_code: Number(body.uncertainty_code),
    power_on: typeof body.power_on === 'boolean' ? body.power_on : (existing?.power_on ?? true),
    airplane_mode: typeof body.airplane_mode === 'boolean' ? body.airplane_mode : (existing?.airplane_mode ?? false),
  };
}

function normalizeDbInput(body: Record<string, unknown>): DbProfileInput {
  return {
    name: String(body.name ?? '').trim(),
    engine: String(body.engine ?? 'mariadb').trim() as DbEngine,
    host: String(body.host ?? '').trim(),
    port: Number(body.port ?? 3306),
    database_name: String(body.database_name ?? '').trim(),
    username: String(body.username ?? '').trim(),
    password: typeof body.password === 'string' ? body.password : undefined,
    table_name: String(body.table_name ?? 'RESPONDER').trim(),
  };
}

function parsePositiveId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function toPublicDbError(err: unknown): string {
  const msg = err instanceof Error ? err.message : '';
  if (msg.includes('ECONNREFUSED')) return 'Connection refused by database server.';
  if (msg.includes('ETIMEDOUT') || msg.includes('TIMEOUT')) return 'Connection timed out while contacting the database.';
  if (msg.includes('ER_ACCESS_DENIED_ERROR')) return 'Authentication failed for the provided database credentials.';
  if (msg.includes('ER_NO_SUCH_TABLE')) return 'The specified RESPONDER table does not exist in that database.';
  if (msg.includes('ER_BAD_DB_ERROR')) return 'The specified database name does not exist.';
  if (msg.includes('ENOTFOUND')) return 'Database hostname could not be resolved.';
  return 'Database request failed. Verify connection details and table schema.';
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  /* ==================== DATABASE PROFILES (LOCAL SQLITE) ==================== */

  app.get('/api/databases', (_req, res) => {
    try {
      res.json({ data: listDbProfiles() });
    } catch (err) {
      console.error('Failed to list DB profiles:', err);
      res.status(500).json({ error: 'Unable to read saved database profiles.' });
    }
  });

  app.post('/api/databases', (req, res) => {
    try {
      const input = normalizeDbInput((req.body ?? {}) as Record<string, unknown>);
      const errors = validateDbProfileInput(input);
      if (Object.keys(errors).length > 0) {
        res.status(400).json({ error: 'Validation failed.', errors });
        return;
      }
      const created = createDbProfile(input);
      res.status(201).json({ data: created });
    } catch (err) {
      console.error('Failed to create DB profile:', err);
      res.status(500).json({ error: 'Unable to save database profile.' });
    }
  });

  app.put('/api/databases/:id', (req, res) => {
    try {
      const id = parsePositiveId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid database profile ID.' });
        return;
      }
      const input = normalizeDbInput((req.body ?? {}) as Record<string, unknown>);
      const errors = validateDbProfileInput(input);
      if (Object.keys(errors).length > 0) {
        res.status(400).json({ error: 'Validation failed.', errors });
        return;
      }
      const updated = updateDbProfile(id, input);
      if (!updated) {
        res.status(404).json({ error: 'Database profile not found.' });
        return;
      }
      res.json({ data: updated });
    } catch (err) {
      console.error('Failed to update DB profile:', err);
      res.status(500).json({ error: 'Unable to update database profile.' });
    }
  });

  app.delete('/api/databases/:id', (req, res) => {
    try {
      const id = parsePositiveId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid database profile ID.' });
        return;
      }
      const outcome = deleteDbProfile(id);
      if (!outcome.deleted) {
        if (outcome.reason === 'builtin') {
          res.status(400).json({ error: 'The built-in Local SQLite database cannot be deleted.' });
          return;
        }
        res.status(404).json({ error: 'Database profile not found.' });
        return;
      }
      res.json({ data: { id } });
    } catch (err) {
      console.error('Failed to delete DB profile:', err);
      res.status(500).json({ error: 'Unable to delete database profile.' });
    }
  });

  app.post('/api/databases/:id/load', async (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid database profile ID.' });
      return;
    }
    const profile = getDbProfileSecretById(id);
    if (!profile) {
      res.status(404).json({ error: 'Database profile not found.' });
      return;
    }
    try {
      const rowCount = await testAndCountProfile(profile);
      const activated = activateDbProfile(id, rowCount);
      res.json({
        data: {
          activeDb: activated,
          rowCount,
        },
      });
    } catch (err) {
      console.error('Failed to load DB profile:', err);
      res.status(502).json({ error: toPublicDbError(err) });
    }
  });

  /* ==================== RESPONDER EXPORT (MUST BE BEFORE :id) ==================== */

  app.get('/api/responders/export', async (req, res) => {
    const format = String(req.query.format ?? 'csv').toLowerCase();
    if (format !== 'csv' && format !== 'sql') {
      res.status(400).json({ error: 'Format must be csv or sql.' });
      return;
    }
    try {
      const { rows, tableName } = await getAllActiveRespondersForExport();
      const dateStamp = new Date().toISOString().slice(0, 10);
      if (format === 'csv') {
        const csv = formatRespondersCsv(rows);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${tableName}_export_${dateStamp}.csv"`);
        res.send(csv);
        return;
      }
      const sql = formatRespondersSql(rows, tableName);
      res.setHeader('Content-Type', 'application/sql; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${tableName}_export_${dateStamp}.sql"`);
      res.send(sql);
    } catch (err) {
      console.error('Export failed:', err);
      res.status(502).json({ error: toPublicDbError(err) });
    }
  });

  /* ==================== RESPONDER CRUD & PAGINATION ==================== */

  app.get('/api/responders', async (req, res) => {
    try {
      const search = String(req.query.search ?? '').trim();
      const rawSearchBy = String(req.query.searchBy ?? 'all').trim();
      const searchBy: SearchField =
        rawSearchBy === 'imsi' || rawSearchBy === 'msisdn' ? rawSearchBy : 'all';
      const rat = String(req.query.rat ?? '').trim();
      const limit = normalizePageLimit(req.query.limit);
      const rawPage = Number(req.query.page ?? 1);
      const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

      const { data, total, profile } = await queryActiveResponders({
        search,
        searchBy,
        rat,
        page,
        limit,
      });

      if (!search && (!rat || rat === 'ALL')) {
        updateCachedRowCount(profile.id, total);
      }

      const totalPages = Math.max(1, Math.ceil(total / limit));
      res.json({
        data,
        pagination: {
          page: Math.min(page, totalPages),
          limit,
          total,
          totalPages,
        },
        activeDb: {
          id: profile.id,
          name: profile.name,
          engine: profile.engine,
          table_name: profile.table_name,
        },
      });
    } catch (err) {
      console.error('Failed to query RESPONDER:', err);
      res.status(502).json({ error: toPublicDbError(err) });
    }
  });

  app.get('/api/responders/:id', async (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid subscriber ID.' });
      return;
    }
    try {
      const found = await getActiveResponderById(id);
      if (!found) {
        res.status(404).json({ error: 'Subscriber not found.' });
        return;
      }
      res.json({ data: found });
    } catch (err) {
      console.error('Failed to get subscriber:', err);
      res.status(502).json({ error: toPublicDbError(err) });
    }
  });

  app.post('/api/responders', async (req, res) => {
    const input = normalizeResponderInput((req.body ?? {}) as Record<string, unknown>);
    const errors = validateResponderInput(input);
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: 'Validation failed.', errors });
      return;
    }
    try {
      const result = await createActiveResponder(input);
      if (result.duplicate) {
        res.status(409).json({
          error: 'A subscriber with this IMSI already exists.',
          errors: { imsi: 'IMSI must be unique in RESPONDER.' },
        });
        return;
      }
      res.status(201).json({ data: result.record });
    } catch (err) {
      console.error('Failed to create subscriber:', err);
      res.status(502).json({ error: toPublicDbError(err) });
    }
  });

  app.put('/api/responders/:id', async (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid subscriber ID.' });
      return;
    }
    try {
      const existing = await getActiveResponderById(id);
      if (!existing) {
        res.status(404).json({ error: 'Subscriber not found.' });
        return;
      }
      const input = normalizeResponderInput((req.body ?? {}) as Record<string, unknown>, existing);
      const errors = validateResponderInput(input);
      if (Object.keys(errors).length > 0) {
        res.status(400).json({ error: 'Validation failed.', errors });
        return;
      }
      const result = await updateActiveResponder(id, input);
      if (result.duplicate) {
        res.status(409).json({
          error: 'A subscriber with this IMSI already exists.',
          errors: { imsi: 'IMSI must be unique in RESPONDER.' },
        });
        return;
      }
      res.json({ data: result.record });
    } catch (err) {
      console.error('Failed to update subscriber:', err);
      res.status(502).json({ error: toPublicDbError(err) });
    }
  });

  app.patch('/api/responders/:id/rat', async (req, res) => {
    const id = parsePositiveId(req.params.id);
    const nextRat = String(req.body?.rat ?? '').trim() as RatType;
    if (!id || !RAT_OPTIONS.includes(nextRat)) {
      res.status(400).json({ error: 'Valid subscriber ID and RAT (2G, 3G, 4G, 5G) are required.' });
      return;
    }
    try {
      const existing = await getActiveResponderById(id);
      if (!existing) {
        res.status(404).json({ error: 'Subscriber not found.' });
        return;
      }
      const patch = computeRatTransition(existing, nextRat);
      const updated = await patchActiveResponder(id, patch);
      res.json({ data: updated });
    } catch (err) {
      console.error('Failed to switch RAT:', err);
      res.status(502).json({ error: toPublicDbError(err) });
    }
  });

  app.patch('/api/responders/:id/power', async (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id || typeof req.body?.power_on !== 'boolean') {
      res.status(400).json({ error: 'Valid subscriber ID and boolean power_on are required.' });
      return;
    }
    try {
      const existing = await getActiveResponderById(id);
      if (!existing) {
        res.status(404).json({ error: 'Subscriber not found.' });
        return;
      }
      const patch = computePowerState(existing, req.body.power_on);
      const updated = await patchActiveResponder(id, patch);
      res.json({ data: updated });
    } catch (err) {
      console.error('Failed to toggle power:', err);
      res.status(502).json({ error: toPublicDbError(err) });
    }
  });

  app.patch('/api/responders/:id/airplane', async (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id || typeof req.body?.airplane_mode !== 'boolean') {
      res.status(400).json({ error: 'Valid subscriber ID and boolean airplane_mode are required.' });
      return;
    }
    try {
      const existing = await getActiveResponderById(id);
      if (!existing) {
        res.status(404).json({ error: 'Subscriber not found.' });
        return;
      }
      const patch = computeAirplaneState(existing, req.body.airplane_mode);
      const updated = await patchActiveResponder(id, patch);
      res.json({ data: updated });
    } catch (err) {
      console.error('Failed to toggle airplane mode:', err);
      res.status(502).json({ error: toPublicDbError(err) });
    }
  });

  app.delete('/api/responders/:id', async (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid subscriber ID.' });
      return;
    }
    try {
      const removed = await deleteActiveResponder(id);
      if (!removed) {
        res.status(404).json({ error: 'Subscriber not found.' });
        return;
      }
      res.json({ data: removed });
    } catch (err) {
      console.error('Failed to delete subscriber:', err);
      res.status(502).json({ error: toPublicDbError(err) });
    }
  });

  /* ==================== SMS LOGS (LOCAL SQLITE) ==================== */

  app.get('/api/sms', (req, res) => {
    try {
      const msisdn = String(req.query.msisdn ?? '').trim();
      res.json({ data: listSqliteSmsMessages(msisdn || undefined) });
    } catch (err) {
      console.error('Failed to list SMS:', err);
      res.status(500).json({ error: 'Unable to load SMS logs.' });
    }
  });

  app.post('/api/sms', async (req, res) => {
    const responderId = Number(req.body?.responder_id);
    const recipient = String(req.body?.recipient_msisdn ?? '').trim();
    const bodyText = String(req.body?.body ?? '').trim();

    const errors = validateSmsInput(recipient, bodyText);
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: 'SMS validation failed.', errors });
      return;
    }

    try {
      const responder = await getActiveResponderById(responderId);
      if (!responder) {
        res.status(404).json({ error: 'Sender subscriber not found.' });
        return;
      }
      if (!responder.power_on) {
        res.status(409).json({ error: 'Cannot send SMS while the device is powered off.' });
        return;
      }
      if (responder.airplane_mode) {
        res.status(409).json({ error: 'Cannot send SMS while Airplane mode is active.' });
        return;
      }

      const sms = createSqliteSmsMessage({
        responder_id: responder.id,
        sender_msisdn: responder.msisdn,
        recipient_msisdn: recipient,
        body: bodyText,
        rat_used: responder.rat,
        status: 'delivered',
        sent_at: new Date().toISOString(),
      });
      res.status(201).json({ data: sms });
    } catch (err) {
      console.error('Failed to send SMS:', err);
      res.status(500).json({ error: 'Unable to transmit SMS.' });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CellSim Desk server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CellSim Desk server:', err);
  process.exit(1);
});
