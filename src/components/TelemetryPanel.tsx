import { MapPin, Pencil, RefreshCw } from 'lucide-react';
import type { NetworkEvent, ResponderRecord } from '../types/responder';
import { formatUncertainty, getUncertaintyMeters, resolveCarrierName } from '../utils/responderLogic';

interface TelemetryPanelProps {
  subscriber: ResponderRecord | null;
  allSubscribers: ResponderRecord[];
  events: NetworkEvent[];
  onSelectSubscriber: (id: number) => void;
  onEditSubscriber: (record: ResponderRecord) => void;
  onRefresh: () => Promise<void>;
}

function CoordinateRadar({ subscriber }: { subscriber: ResponderRecord }) {
  // Normalize Indonesia/regional viewport (-12..8 lat, 95..120 lng) or center dot if outside.
  const inRegion =
    subscriber.latitude >= -12 &&
    subscriber.latitude <= 8 &&
    subscriber.longitude >= 94 &&
    subscriber.longitude <= 122;

  const xPct = inRegion ? ((subscriber.longitude - 94) / (122 - 94)) * 220 + 20 : 130;
  const yPct = inRegion ? ((8 - subscriber.latitude) / (8 - -12)) * 84 + 18 : 60;
  const meters = getUncertaintyMeters(subscriber.uncertainty_code);
  const ringRadius = Math.max(10, Math.min(34, 8 + Math.log10(Math.max(10, meters)) * 6.5));

  return (
    <div className="relative overflow-hidden rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-3">
      <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#64748B]">
        <span className="inline-flex items-center gap-1 font-medium text-[#334155]">
          <MapPin className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
          3GPP Location Area
        </span>
        <span className="font-mono tabular-nums">
          ±{formatUncertainty(subscriber.uncertainty_code)} (code {subscriber.uncertainty_code})
        </span>
      </div>
      <svg
        viewBox="0 0 260 120"
        role="img"
        aria-label={`Location plot at latitude ${subscriber.latitude.toFixed(4)}, longitude ${subscriber.longitude.toFixed(4)}`}
        className="h-[112px] w-full rounded-lg bg-white ring-1 ring-[#E2E6EC]"
      >
        {/* Subtle lat/lon graticule */}
        {[30, 60, 90].map((y) => (
          <line key={y} x1="0" y1={y} x2="260" y2={y} stroke="#EEF2F6" strokeWidth="1" />
        ))}
        {[52, 104, 156, 208].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="120" stroke="#EEF2F6" strokeWidth="1" />
        ))}

        {/* Uncertainty ring */}
        <circle
          cx={xPct}
          cy={yPct}
          r={ringRadius}
          fill={subscriber.power_on && !subscriber.airplane_mode ? 'rgba(3, 105, 161, 0.10)' : 'rgba(148, 163, 184, 0.14)'}
          stroke={subscriber.power_on && !subscriber.airplane_mode ? '#0369A1' : '#94A3B8'}
          strokeWidth="1.25"
          strokeDasharray="3 2"
        />
        <circle
          cx={xPct}
          cy={yPct}
          r="4"
          fill={subscriber.power_on && !subscriber.airplane_mode ? '#0369A1' : '#64748B'}
        />
        <text
          x={xPct > 155 ? xPct - ringRadius - 6 : xPct + ringRadius + 6}
          y={yPct + 3}
          textAnchor={xPct > 155 ? 'end' : 'start'}
          fill="#0F172A"
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
        >
          {subscriber.latitude.toFixed(3)}, {subscriber.longitude.toFixed(3)}
        </text>
      </svg>
    </div>
  );
}

function DataRow({ label, value, mono = true }: { label: string; value: string | number; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-[#F1F5F9] py-2 last:border-b-0">
      <dt className="text-xs text-[#64748B] whitespace-nowrap">{label}</dt>
      <dd
        className={`text-right text-xs font-medium text-[#0F172A] truncate ${
          mono ? 'font-mono tabular-nums' : ''
        }`}
        title={String(value)}
      >
        {value}
      </dd>
    </div>
  );
}

export function TelemetryPanel({
  subscriber,
  allSubscribers,
  events,
  onSelectSubscriber,
  onEditSubscriber,
  onRefresh,
}: TelemetryPanelProps) {
  if (!subscriber) return null;

  const carrier = resolveCarrierName(subscriber.mcc, subscriber.mnc);

  return (
    <div className="space-y-4">
      {/* Active Subscriber Switcher */}
      <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">Active Subscriber Record</h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {carrier} · IMSI {subscriber.imsi} · Updated{' '}
              {new Date(subscriber.updated_at).toLocaleTimeString('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void onRefresh()}
              aria-label="Refresh subscriber data"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E6EC] text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#0369A1]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onEditSubscriber(subscriber)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E6EC] px-3 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#0369A1]"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Fields
            </button>
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="active-sim-select" className="block text-xs font-medium text-[#475569]">
            Switch Loaded SIM
          </label>
          <select
            id="active-sim-select"
            value={subscriber.id}
            onChange={(e) => onSelectSubscriber(Number(e.target.value))}
            className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#0369A1] focus:bg-white focus:outline-none"
          >
            {allSubscribers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} — {s.msisdn} ({s.rat}{!s.power_on ? ' · OFF' : s.airplane_mode ? ' · Airplane' : ''})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Live RESPONDER Readout Grid */}
      <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4">
        <h3 className="text-sm font-semibold text-[#0F172A]">RESPONDER Parameters</h3>

        <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
          {/* Registration States */}
          <div>
            <p className="mb-1.5 text-xs font-semibold text-[#334155]">Registration States</p>
            <dl>
              <DataRow label="Active RAT" value={subscriber.rat} />
              <DataRow label="Subscriber State (CS)" value={subscriber.subscriber_state} />
              <DataRow label="PS Subscriber State" value={subscriber.ps_subscriber_state} />
              <DataRow label="EPS Subscriber State" value={subscriber.eps_subscriber_state} />
              <DataRow label="5G Subscriber State" value={subscriber.fiveg_subscriber_state} />
              <DataRow label="Age of Location" value={`${subscriber.age_of_location} min`} />
              <DataRow label="PS AoL / EPS AoL" value={`${subscriber.ps_aol} / ${subscriber.eps_aol} min`} />
            </dl>
          </div>

          {/* Cell & Tracking Identities */}
          <div>
            <p className="mb-1.5 text-xs font-semibold text-[#334155]">Cell & Tracking</p>
            <dl>
              <DataRow label="MCC / MNC" value={`${subscriber.mcc} / ${subscriber.mnc}`} />
              <DataRow label="LAC" value={subscriber.lac} />
              <DataRow label="CI" value={subscriber.ci} />
              <DataRow label="LAI" value={subscriber.lai} />
              <DataRow label="TAI" value={subscriber.tai} />
              <DataRow label="gNB ID" value={subscriber.gnbid || '—'} />
              <DataRow label="gNB Length" value={`${subscriber.gnb_length} bits`} />
            </dl>
          </div>
        </div>

        {/* Shape & Map */}
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#F1F5F9] pt-5 md:grid-cols-2 md:items-center">
          <dl>
            <DataRow label="Latitude" value={subscriber.latitude.toFixed(6)} />
            <DataRow label="Longitude" value={subscriber.longitude.toFixed(6)} />
            <DataRow label="Type of Shape" value={subscriber.type_of_shape} mono={false} />
            <DataRow label="Uncertainty Code" value={subscriber.uncertainty_code} />
          </dl>
          <CoordinateRadar subscriber={subscriber} />
        </div>
      </div>

      {/* Session Event Log */}
      <div className="rounded-2xl border border-[#E2E6EC] bg-white p-4">
        <h3 className="text-sm font-semibold text-[#0F172A]">Handover & Action Log</h3>
        {events.length === 0 ? (
          <p className="mt-3 text-xs text-[#64748B]">
            Switch RAT, toggle Airplane/Power, or send an SMS to record live session events.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#F1F5F9]">
            {events.slice(0, 6).map((evt) => (
              <li key={evt.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                <div>
                  <p className="font-medium text-[#0F172A]">{evt.summary}</p>
                  <p className="mt-0.5 text-[#64748B]">{evt.detail}</p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-[#64748B] tabular-nums">
                  {evt.timestamp}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
