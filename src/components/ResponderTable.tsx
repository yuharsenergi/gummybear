import { Pencil, Plus, Search, Smartphone, Trash2 } from 'lucide-react';
import { RAT_OPTIONS, type RatType, type ResponderRecord } from '../types/responder';

interface ResponderTableProps {
  subscribers: ResponderRecord[];
  activeSubscriberId: number | null;
  search: string;
  ratFilter: 'ALL' | RatType;
  loading: boolean;
  onSearchChange: (val: string) => void;
  onRatFilterChange: (val: 'ALL' | RatType) => void;
  onAdd: () => void;
  onLoad: (record: ResponderRecord) => void;
  onEdit: (record: ResponderRecord) => void;
  onDelete: (record: ResponderRecord) => void;
}

export function ResponderTable({
  subscribers,
  activeSubscriberId,
  search,
  ratFilter,
  loading,
  onSearchChange,
  onRatFilterChange,
  onAdd,
  onLoad,
  onEdit,
  onDelete,
}: ResponderTableProps) {
  return (
    <section className="rounded-2xl border border-[#E2E6EC] bg-white">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 border-b border-[#E2E6EC] p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">RESPONDER Subscriber Table</h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {subscribers.length} {subscribers.length === 1 ? 'record' : 'records'} listed · Load any subscriber into the handset simulator
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search IMSI, MSISDN, TAI..."
              aria-label="Search subscribers"
              className="h-9 w-60 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] pl-9 pr-3 text-xs text-[#0F172A] focus:border-[#0369A1] focus:bg-white focus:outline-none"
            />
          </div>

          {/* RAT Filter Segmented Control */}
          <div
            role="group"
            aria-label="Filter by RAT"
            className="flex items-center gap-0.5 rounded-lg bg-[#F1F5F9] p-1"
          >
            {(['ALL', ...RAT_OPTIONS] as const).map((opt) => {
              const selected = ratFilter === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onRatFilterChange(opt)}
                  aria-pressed={selected}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#0369A1] ${
                    selected
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {opt === 'ALL' ? 'All' : opt}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onAdd}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1] sm:hidden"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Subscriber
          </button>
        </div>
      </div>

      {/* Table Body */}
      <div className="overflow-x-auto">
        {loading ? (
          <div className="space-y-2 p-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-11 w-full animate-pulse rounded-lg bg-[#F1F5F9]" />
            ))}
          </div>
        ) : subscribers.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <p className="text-sm font-medium text-[#0F172A]">No matching subscribers</p>
            <p className="mt-1 max-w-sm text-xs text-[#64748B]">
              Adjust your search or RAT filter, or add a new subscriber record to the RESPONDER table.
            </p>
            <button
              type="button"
              onClick={onAdd}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E293B]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add First Subscriber
            </button>
          </div>
        ) : (
          <table className="w-full min-w-[1020px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E6EC] bg-[#F8FAFC] text-[11px] font-semibold text-[#475569]">
                <th className="px-3 py-3 whitespace-nowrap">Subscriber / IMSI</th>
                <th className="px-2 py-3 whitespace-nowrap">MSISDN</th>
                <th className="px-2 py-3 whitespace-nowrap">RAT</th>
                <th className="px-2 py-3 whitespace-nowrap">Device</th>
                <th className="px-2 py-3 whitespace-nowrap">States (CS/PS · EPS/5G)</th>
                <th className="px-2 py-3 text-right whitespace-nowrap">AoL</th>
                <th className="px-2 py-3 whitespace-nowrap">PLMN / LAC / CI</th>
                <th className="px-2 py-3 whitespace-nowrap">TAI / gNB ID</th>
                <th className="px-2 py-3 text-right whitespace-nowrap">Lat, Lng</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {subscribers.map((row) => {
                const isLoaded = row.id === activeSubscriberId;
                const deviceLabel = !row.power_on
                  ? 'Powered Off'
                  : row.airplane_mode
                    ? 'Airplane'
                    : 'Online';

                return (
                  <tr
                    key={row.id}
                    className={`transition-colors hover:bg-[#F8FAFC] ${
                      isLoaded ? 'bg-[#F0F9FF]/50' : 'bg-white'
                    }`}
                  >
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <p className="font-medium text-[#0F172A]">
                        {row.label}
                        {isLoaded && (
                          <span className="ml-1.5 text-[11px] font-medium text-[#0369A1]">
                            · Active
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#64748B] tabular-nums">
                        {row.imsi}
                      </p>
                    </td>
                    <td className="px-2 py-2.5 font-mono text-[#0F172A] tabular-nums whitespace-nowrap">
                      {row.msisdn}
                    </td>
                    <td className="px-2 py-2.5 font-mono font-semibold text-[#0369A1] whitespace-nowrap">
                      {row.rat}
                    </td>
                    <td
                      className={`px-2 py-2.5 text-xs font-medium whitespace-nowrap ${
                        !row.power_on
                          ? 'text-[#B91C1C]'
                          : row.airplane_mode
                            ? 'text-[#B45309]'
                            : 'text-[#15803D]'
                      }`}
                    >
                      {deviceLabel}
                    </td>
                    <td className="px-2 py-2.5 font-mono text-[11px] text-[#334155]">
                      <div className="max-w-[165px] truncate" title={`CS: ${row.subscriber_state} · PS: ${row.ps_subscriber_state}`}>
                        {row.subscriber_state} · {row.ps_subscriber_state}
                      </div>
                      <div className="max-w-[165px] truncate text-[#64748B]" title={`EPS: ${row.eps_subscriber_state} · 5G: ${row.fiveg_subscriber_state}`}>
                        {row.eps_subscriber_state} · {row.fiveg_subscriber_state}
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono text-[11px] text-[#334155] tabular-nums whitespace-nowrap">
                      {row.age_of_location}/{row.ps_aol}/{row.eps_aol}
                    </td>
                    <td className="px-2 py-2.5 font-mono text-[11px] text-[#334155] tabular-nums whitespace-nowrap">
                      <div>
                        {row.mcc}-{row.mnc} · {row.lac}
                      </div>
                      <div className="text-[#64748B]">CI {row.ci}</div>
                    </td>
                    <td className="px-2 py-2.5 font-mono text-[11px] text-[#334155] tabular-nums whitespace-nowrap">
                      <div>{row.tai}</div>
                      <div className="text-[#64748B]">
                        {row.gnbid || '—'} ({row.gnb_length}b)
                      </div>
                    </td>
                    <td
                      className="px-2 py-2.5 text-right font-mono text-[11px] text-[#334155] tabular-nums whitespace-nowrap"
                      title={`${row.latitude.toFixed(6)}, ${row.longitude.toFixed(6)} · ${row.type_of_shape}`}
                    >
                      <div>
                        {row.latitude.toFixed(3)}, {row.longitude.toFixed(3)}
                      </div>
                      <div className="text-[#64748B]">unc {row.uncertainty_code}</div>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onLoad(row)}
                          aria-label={`Load ${row.label} into phone`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-medium text-[#0F172A] transition-colors hover:border-[#0369A1] hover:text-[#0369A1] focus-visible:outline-2 focus-visible:outline-[#0369A1]"
                        >
                          <Smartphone className="h-3 w-3" aria-hidden="true" />
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(row)}
                          aria-label={`Edit ${row.msisdn}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-medium text-[#334155] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#0369A1]"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(row)}
                          aria-label={`Delete ${row.msisdn}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-white px-2 py-1 text-[11px] font-medium text-[#B91C1C] transition-colors hover:bg-[#FEF2F2] focus-visible:outline-2 focus-visible:outline-[#B91C1C]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
