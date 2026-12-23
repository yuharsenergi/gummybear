import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  listResponders,
  listSmsMessages,
  saveResponders,
  saveSmsMessages,
} from './server/store.ts';
import {
  computeAirplaneState,
  computePowerState,
  computeRatTransition,
  validateResponderInput,
  validateSmsInput,
} from './src/utils/responderLogic.ts';
import {
  RAT_OPTIONS,
  type RatType,
  type ResponderInput,
  type ResponderRecord,
  type SmsMessage,
} from './src/types/responder.ts';

const PORT = Number(process.env.PORT ?? 3000);
const isProduction = process.env.NODE_ENV === 'production';

function normalizeInput(body: Record<string, unknown>, existing?: ResponderRecord): ResponderInput {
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

function parsePositiveId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/responders', (req, res) => {
    const search = String(req.query.search ?? '').trim().toLowerCase();
    const rat = String(req.query.rat ?? '').trim();
    let rows = listResponders();

    if (rat && RAT_OPTIONS.includes(rat as RatType)) {
      rows = rows.filter((r) => r.rat === rat);
    }
    if (search) {
      rows = rows.filter(
        (r) =>
          r.imsi.toLowerCase().includes(search) ||
          r.msisdn.toLowerCase().includes(search) ||
          r.label.toLowerCase().includes(search) ||
          r.tai.toLowerCase().includes(search) ||
          r.lai.toLowerCase().includes(search) ||
          r.gnbid.toLowerCase().includes(search),
      );
    }
    res.json({ data: rows });
  });

  app.get('/api/responders/:id', (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid subscriber ID.' });
      return;
    }
    const found = listResponders().find((r) => r.id === id);
    if (!found) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }
    res.json({ data: found });
  });

  app.post('/api/responders', (req, res) => {
    const input = normalizeInput((req.body ?? {}) as Record<string, unknown>);
    const errors = validateResponderInput(input);
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: 'Validation failed.', errors });
      return;
    }

    const rows = listResponders();
    if (rows.some((r) => r.imsi === input.imsi)) {
      res.status(409).json({
        error: 'A subscriber with this IMSI already exists.',
        errors: { imsi: 'IMSI must be unique in RESPONDER.' },
      });
      return;
    }

    const nextId = rows.reduce((max, r) => Math.max(max, r.id), 0) + 1;
    const created: ResponderRecord = {
      id: nextId,
      label: input.label || `SIM ${input.imsi.slice(-4)}`,
      imsi: input.imsi,
      msisdn: input.msisdn,
      subscriber_state: input.subscriber_state,
      ps_subscriber_state: input.ps_subscriber_state,
      eps_subscriber_state: input.eps_subscriber_state,
      fiveg_subscriber_state: input.fiveg_subscriber_state,
      rat: input.rat,
      age_of_location: input.age_of_location,
      ps_aol: input.ps_aol,
      eps_aol: input.eps_aol,
      mcc: input.mcc,
      mnc: input.mnc,
      lac: input.lac,
      ci: input.ci,
      gnbid: input.gnbid || '000000',
      tai: input.tai,
      lai: input.lai,
      gnb_length: input.gnb_length,
      longitude: input.longitude,
      latitude: input.latitude,
      type_of_shape: input.type_of_shape,
      uncertainty_code: input.uncertainty_code,
      power_on: input.power_on ?? true,
      airplane_mode: input.airplane_mode ?? false,
      updated_at: new Date().toISOString(),
    };

    rows.push(created);
    saveResponders(rows);
    res.status(201).json({ data: created });
  });

  app.put('/api/responders/:id', (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid subscriber ID.' });
      return;
    }
    const rows = listResponders();
    const index = rows.findIndex((r) => r.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }

    const input = normalizeInput((req.body ?? {}) as Record<string, unknown>, rows[index]);
    const errors = validateResponderInput(input);
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: 'Validation failed.', errors });
      return;
    }

    if (rows.some((r) => r.id !== id && r.imsi === input.imsi)) {
      res.status(409).json({
        error: 'A subscriber with this IMSI already exists.',
        errors: { imsi: 'IMSI must be unique in RESPONDER.' },
      });
      return;
    }

    const updated: ResponderRecord = {
      ...rows[index],
      ...input,
      label: input.label || `SIM ${input.imsi.slice(-4)}`,
      gnbid: input.gnbid || '000000',
      power_on: input.power_on ?? rows[index].power_on,
      airplane_mode: input.airplane_mode ?? rows[index].airplane_mode,
      updated_at: new Date().toISOString(),
    };

    rows[index] = updated;
    saveResponders(rows);
    res.json({ data: updated });
  });

  app.patch('/api/responders/:id/rat', (req, res) => {
    const id = parsePositiveId(req.params.id);
    const nextRat = String(req.body?.rat ?? '').trim() as RatType;
    if (!id || !RAT_OPTIONS.includes(nextRat)) {
      res.status(400).json({ error: 'Valid subscriber ID and RAT (2G, 3G, 4G, 5G) are required.' });
      return;
    }

    const rows = listResponders();
    const index = rows.findIndex((r) => r.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }

    const patch = computeRatTransition(rows[index], nextRat);
    rows[index] = { ...rows[index], ...patch };
    saveResponders(rows);
    res.json({ data: rows[index] });
  });

  app.patch('/api/responders/:id/power', (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id || typeof req.body?.power_on !== 'boolean') {
      res.status(400).json({ error: 'Valid subscriber ID and boolean power_on are required.' });
      return;
    }

    const rows = listResponders();
    const index = rows.findIndex((r) => r.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }

    const patch = computePowerState(rows[index], req.body.power_on);
    rows[index] = { ...rows[index], ...patch };
    saveResponders(rows);
    res.json({ data: rows[index] });
  });

  app.patch('/api/responders/:id/airplane', (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id || typeof req.body?.airplane_mode !== 'boolean') {
      res.status(400).json({ error: 'Valid subscriber ID and boolean airplane_mode are required.' });
      return;
    }

    const rows = listResponders();
    const index = rows.findIndex((r) => r.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }

    const patch = computeAirplaneState(rows[index], req.body.airplane_mode);
    rows[index] = { ...rows[index], ...patch };
    saveResponders(rows);
    res.json({ data: rows[index] });
  });

  app.delete('/api/responders/:id', (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid subscriber ID.' });
      return;
    }
    const rows = listResponders();
    const index = rows.findIndex((r) => r.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }
    const [removed] = rows.splice(index, 1);
    saveResponders(rows);
    res.json({ data: removed });
  });

  app.get('/api/sms', (req, res) => {
    const msisdn = String(req.query.msisdn ?? '').trim();
    let messages = listSmsMessages();
    if (msisdn) {
      messages = messages.filter(
        (m) => m.sender_msisdn === msisdn || m.recipient_msisdn === msisdn,
      );
    }
    res.json({ data: messages });
  });

  app.post('/api/sms', (req, res) => {
    const responderId = Number(req.body?.responder_id);
    const recipient = String(req.body?.recipient_msisdn ?? '').trim();
    const bodyText = String(req.body?.body ?? '').trim();

    const errors = validateSmsInput(recipient, bodyText);
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: 'SMS validation failed.', errors });
      return;
    }

    const responder = listResponders().find((r) => r.id === responderId);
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

    const messages = listSmsMessages();
    const nextId = messages.reduce((max, m) => Math.max(max, m.id), 0) + 1;
    const sms: SmsMessage = {
      id: nextId,
      responder_id: responder.id,
      sender_msisdn: responder.msisdn,
      recipient_msisdn: recipient,
      body: bodyText,
      rat_used: responder.rat,
      status: 'delivered',
      sent_at: new Date().toISOString(),
    };
    messages.push(sms);
    saveSmsMessages(messages);
    res.status(201).json({ data: sms });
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
