import { Database, Loader2, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import type { DbProfile } from '../types/responder';

interface DatabaseSettingsTabProps {
  profiles: DbProfile[];
  loading: boolean;
  loadingProfileId: number | null;
  onAdd: () => void;
  onLoad: (profile: DbProfile) => Promise<void>;
  onEdit: (profile: DbProfile) => void;
  onDelete: (profile: DbProfile) => void;
}

export function DatabaseSettingsTab({
  profiles,
  loading,
  loadingProfileId,
  onAdd,
  onLoad,
  onEdit,
  onDelete,
}: DatabaseSettingsTabProps) {
  return (
    <section className="rounded-2xl border border-[#E2E6EC] bg-white">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 border-b border-[#E2E6EC] p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">Database Connections</h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Stored locally in SQLite · Click Load to connect and populate the Subscriber Table from its RESPONDER table
          </p>
        </div>

        <button
          type="button"
          onClick={onAdd}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1] sm:hidden"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Database
        </button>
      </div>

      {/* Profiles Table */}
      <div className="overflow-x-auto">
        {loading ? (
          <div className="space-y-2 p-5">
            {[1, 2].map((n) => (
              <div key={n} className="h-12 w-full animate-pulse rounded-lg bg-[#F1F5F9]" />
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <Database className="h-8 w-8 text-[#94A3B8]" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-[#0F172A]">No database connections saved</p>
            <p className="mt-1 max-w-sm text-xs text-[#64748B]">
              Add a MariaDB staging database or local SQLite profile to query its RESPONDER table.
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[960px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E6EC] bg-[#F8FAFC] text-[11px] font-semibold text-[#475569]">
                <th className="px-4 py-3 whitespace-nowrap">Profile Name</th>
                <th className="px-3 py-3 whitespace-nowrap">Engine</th>
                <th className="px-3 py-3 whitespace-nowrap">Host / Path</th>
                <th className="px-3 py-3 whitespace-nowrap">Database / Table</th>
                <th className="px-3 py-3 whitespace-nowrap">User</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Rows</th>
                <th className="px-3 py-3 whitespace-nowrap">Last Loaded</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {profiles.map((profile) => {
                const isConnecting = loadingProfileId === profile.id;
                return (
                  <tr
                    key={profile.id}
                    className={`transition-colors hover:bg-[#F8FAFC] ${
                      profile.is_active ? 'bg-[#F0F9FF]/50' : 'bg-white'
                    }`}
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-medium text-[#0F172A]">
                        {profile.name}
                        {profile.is_active && (
                          <span className="ml-1.5 text-[11px] font-medium text-[#0369A1]">
                            · Active
                          </span>
                        )}
                      </p>
                      {profile.is_builtin && (
                        <p className="mt-0.5 text-[11px] text-[#64748B]">Built-in local store</p>
                      )}
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] font-semibold text-[#334155] whitespace-nowrap">
                      {profile.engine === 'sqlite' ? 'SQLite' : 'MariaDB'}
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] text-[#334155] tabular-nums whitespace-nowrap">
                      {profile.engine === 'sqlite'
                        ? profile.host
                        : `${profile.host}:${profile.port}`}
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] text-[#334155] whitespace-nowrap">
                      {profile.database_name} · <span className="text-[#0F172A]">{profile.table_name}</span>
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] text-[#334155] whitespace-nowrap">
                      {profile.username || '—'}
                      {profile.has_password ? ' (•••)' : ''}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-[11px] text-[#0F172A] tabular-nums whitespace-nowrap">
                      {profile.row_count_cache !== null
                        ? profile.row_count_cache.toLocaleString('en-US')
                        : '—'}
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] text-[#64748B] tabular-nums whitespace-nowrap">
                      {profile.last_loaded_at
                        ? new Date(profile.last_loaded_at).toLocaleString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Never'}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void onLoad(profile)}
                          disabled={loadingProfileId !== null}
                          aria-label={`Load ${profile.name} database`}
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#0369A1] disabled:opacity-60 ${
                            profile.is_active
                              ? 'border-[#0369A1] bg-[#0369A1] text-white hover:bg-[#0284C7]'
                              : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#0369A1] hover:text-[#0369A1]'
                          }`}
                        >
                          {isConnecting ? (
                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          ) : (
                            <Play className="h-3 w-3" aria-hidden="true" />
                          )}
                          {isConnecting ? 'Loading...' : 'Load'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(profile)}
                          aria-label={`Edit ${profile.name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-medium text-[#334155] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#0369A1]"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(profile)}
                          disabled={profile.is_builtin}
                          aria-label={`Delete ${profile.name}`}
                          title={profile.is_builtin ? 'Built-in Local SQLite cannot be deleted' : 'Delete profile'}
                          className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-white px-2.5 py-1 text-[11px] font-medium text-[#B91C1C] transition-colors hover:bg-[#FEF2F2] focus-visible:outline-2 focus-visible:outline-[#B91C1C] disabled:cursor-not-allowed disabled:border-[#E2E6EC] disabled:text-[#94A3B8] disabled:hover:bg-white"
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
