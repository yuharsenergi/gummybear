import { useCallback, useEffect, useState } from 'react';
import { Database, Plus, Server, Smartphone } from 'lucide-react';
import { DatabaseModal } from './components/DatabaseModal';
import { DatabaseSettingsTab } from './components/DatabaseSettingsTab';
import { DeleteConfirmDialog } from './components/DeleteConfirmDialog';
import { PhoneSimulator } from './components/PhoneSimulator';
import { ResponderModal } from './components/ResponderModal';
import { ResponderTable } from './components/ResponderTable';
import { TelemetryPanel } from './components/TelemetryPanel';
import {
  ApiError,
  createDbProfile,
  createResponder,
  deleteDbProfile,
  deleteResponder,
  fetchDbProfiles,
  fetchResponders,
  fetchSmsMessages,
  getExportUrl,
  loadDbProfile,
  sendSmsMessage,
  switchResponderRat,
  toggleResponderAirplane,
  toggleResponderPower,
  updateDbProfile,
  updateResponder,
} from './services/api';
import type {
  DbProfile,
  DbProfileInput,
  DbValidationErrors,
  NetworkEvent,
  PageSize,
  PaginationMeta,
  RatType,
  ResponderInput,
  ResponderRecord,
  SearchField,
  SmsMessage,
  ValidationErrors,
} from './types/responder';

type ActiveTab = 'phone' | 'table' | 'database';

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('phone');
  const [subscribers, setSubscribers] = useState<ResponderRecord[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [activeDbInfo, setActiveDbInfo] = useState<{
    id: number;
    name: string;
    engine: 'sqlite' | 'mariadb';
    table_name: string;
  }>({
    id: 1,
    name: 'Local SQLite (Default)',
    engine: 'sqlite',
    table_name: 'RESPONDER',
  });

  const [messages, setMessages] = useState<SmsMessage[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [activeSnapshot, setActiveSnapshot] = useState<ResponderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Server-side filters & pagination for RESPONDER table
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [searchBy, setSearchBy] = useState<SearchField>('all');
  const [ratFilter, setRatFilter] = useState<'ALL' | RatType>('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState<PageSize>(25);

  // Database Profiles (stored locally in SQLite)
  const [dbProfiles, setDbProfiles] = useState<DbProfile[]>([]);
  const [dbLoading, setDbLoading] = useState(true);
  const [loadingProfileId, setLoadingProfileId] = useState<number | null>(null);
  const [dbModalOpen, setDbModalOpen] = useState(false);
  const [dbModalMode, setDbModalMode] = useState<'add' | 'edit'>('add');
  const [editingDb, setEditingDb] = useState<DbProfile | null>(null);
  const [dbSaving, setDbSaving] = useState(false);
  const [dbServerErrors, setDbServerErrors] = useState<DbValidationErrors | undefined>();
  const [deleteDbTarget, setDeleteDbTarget] = useState<DbProfile | null>(null);
  const [deletingDb, setDeletingDb] = useState(false);

  // Event log for session feedback
  const [events, setEvents] = useState<NetworkEvent[]>([]);

  // Subscriber Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editingRecord, setEditingRecord] = useState<ResponderRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [serverErrors, setServerErrors] = useState<ValidationErrors | undefined>();

  // Delete Subscriber dialog state
  const [deleteTarget, setDeleteTarget] = useState<ResponderRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = useCallback((text: string) => {
    setToast(text);
    window.setTimeout(() => {
      setToast((curr) => (curr === text ? null : curr));
    }, 3200);
  }, []);

  const pushEvent = useCallback((type: NetworkEvent['type'], summary: string, detail: string) => {
    setEvents((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: nowTimeLabel(),
        type,
        summary,
        detail,
      },
      ...prev.slice(0, 24),
    ]);
  }, []);

  // Debounce search input for smooth staging queries
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadResponders = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const result = await fetchResponders({
        search: debouncedSearch,
        searchBy,
        rat: ratFilter,
        page,
        limit,
      });
      setSubscribers(result.data);
      setPagination(result.pagination);
      setActiveDbInfo(result.activeDb);

      setActiveId((prev) => {
        if (prev && result.data.some((r) => r.id === prev)) return prev;
        if (prev && activeSnapshot?.id === prev) return prev;
        return result.data[0]?.id ?? null;
      });
      setActiveSnapshot((prev) => {
        const matchInPage = result.data.find((r) => r.id === (activeId ?? result.data[0]?.id));
        if (matchInPage) return matchInPage;
        if (prev && result.data.some((r) => r.id === prev.id)) return prev;
        return result.data[0] ?? prev;
      });
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to load subscriber data.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, searchBy, ratFilter, page, limit]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadDatabases = useCallback(async () => {
    setDbLoading(true);
    try {
      const profiles = await fetchDbProfiles();
      setDbProfiles(profiles);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to load database profiles.');
    } finally {
      setDbLoading(false);
    }
  }, []);

  const loadMessages = useCallback(async () => {
    try {
      const sms = await fetchSmsMessages();
      setMessages(sms);
    } catch {
      // Keep UI usable if SMS log read fails briefly
    }
  }, []);

  useEffect(() => {
    void loadResponders();
  }, [loadResponders]);

  useEffect(() => {
    void loadDatabases();
    void loadMessages();
  }, [loadDatabases, loadMessages]);

  const activeSubscriber =
    subscribers.find((s) => s.id === activeId) ??
    (activeSnapshot?.id === activeId ? activeSnapshot : null) ??
    subscribers[0] ??
    null;

  const updateLocalSubscriber = (updated: ResponderRecord) => {
    setSubscribers((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    if (activeId === updated.id || activeSnapshot?.id === updated.id) {
      setActiveSnapshot(updated);
      setActiveId(updated.id);
    }
  };

  const handleRatChange = async (rat: RatType) => {
    if (!activeSubscriber || activeSubscriber.rat === rat) return;
    setBusyAction('rat');
    setErrorBanner(null);
    try {
      const updated = await switchResponderRat(activeSubscriber.id, rat);
      updateLocalSubscriber(updated);
      pushEvent(
        'rat',
        `Handover to ${rat}`,
        `${updated.msisdn} switched ${activeSubscriber.rat} → ${rat} (${updated.power_on && !updated.airplane_mode ? 'attached' : 'radio inactive'})`,
      );
      showToast(`Switched ${updated.msisdn} to ${rat}`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to switch RAT.');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePowerToggle = async (powerOn: boolean) => {
    if (!activeSubscriber) return;
    setBusyAction('power');
    setErrorBanner(null);
    try {
      const updated = await toggleResponderPower(activeSubscriber.id, powerOn);
      updateLocalSubscriber(updated);
      pushEvent(
        'power',
        powerOn ? 'Handset Powered On' : 'Handset Powered Off',
        `${updated.msisdn} · ${powerOn ? `Re-attached on ${updated.rat}` : 'netDetNotReachable'}`,
      );
      showToast(powerOn ? 'Device powered on' : 'Device powered off');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update power state.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleAirplaneToggle = async (airplaneMode: boolean) => {
    if (!activeSubscriber) return;
    setBusyAction('airplane');
    setErrorBanner(null);
    try {
      const updated = await toggleResponderAirplane(activeSubscriber.id, airplaneMode);
      updateLocalSubscriber(updated);
      pushEvent(
        'airplane',
        airplaneMode ? 'Airplane Mode Enabled' : 'Airplane Mode Disabled',
        `${updated.msisdn} · ${airplaneMode ? 'Radios detached' : `Registered on ${updated.rat}`}`,
      );
      showToast(airplaneMode ? 'Airplane mode on' : 'Airplane mode off');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update airplane mode.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendSms = async (recipientMsisdn: string, body: string): Promise<boolean> => {
    if (!activeSubscriber) return false;
    setBusyAction('sms');
    setErrorBanner(null);
    try {
      const sent = await sendSmsMessage({
        responder_id: activeSubscriber.id,
        recipient_msisdn: recipientMsisdn,
        body,
      });
      setMessages((prev) => [...prev, sent]);
      pushEvent('sms', `SMS Sent over ${sent.rat_used}`, `To ${recipientMsisdn}: "${body.slice(0, 42)}${body.length > 42 ? '…' : ''}"`);
      showToast(`SMS delivered to ${recipientMsisdn}`);
      return true;
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to send SMS.');
      return false;
    } finally {
      setBusyAction(null);
    }
  };

  const handleExport = async (format: 'csv' | 'sql') => {
    setExporting(true);
    setErrorBanner(null);
    try {
      const response = await fetch(getExportUrl(format));
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `Export failed (${response.status}).`);
      }
      const blob = await response.blob();
      const disposition = response.headers.get('Content-Disposition') ?? '';
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? `RESPONDER_export.${format}`;

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      showToast(`Exported ${format.toUpperCase()} (${filename})`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to export RESPONDER data.');
    } finally {
      setExporting(false);
    }
  };

  /* ==================== SUBSCRIBER CRUD ==================== */

  const openAddModal = () => {
    setModalMode('add');
    setEditingRecord(null);
    setServerErrors(undefined);
    setModalOpen(true);
  };

  const openEditModal = (record: ResponderRecord) => {
    setModalMode('edit');
    setEditingRecord(record);
    setServerErrors(undefined);
    setModalOpen(true);
  };

  const handleModalSubmit = async (input: ResponderInput) => {
    setSaving(true);
    setServerErrors(undefined);
    try {
      if (modalMode === 'add') {
        const created = await createResponder(input);
        setActiveId(created.id);
        setActiveSnapshot(created);
        pushEvent('db', 'Subscriber Added', `${created.label} (${created.imsi}) inserted into ${activeDbInfo.table_name}`);
        showToast(`Added ${created.label}`);
        await loadResponders();
        void loadDatabases();
      } else if (editingRecord) {
        const updated = await updateResponder(editingRecord.id, input);
        updateLocalSubscriber(updated);
        pushEvent('db', 'Subscriber Updated', `${updated.label} (${updated.msisdn}) saved`);
        showToast(`Updated ${updated.label}`);
      }
      setModalOpen(false);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setServerErrors(err.fieldErrors as ValidationErrors);
      } else {
        setErrorBanner(err instanceof Error ? err.message : 'Failed to save subscriber.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorBanner(null);
    try {
      await deleteResponder(deleteTarget.id);
      if (activeId === deleteTarget.id) {
        setActiveId(null);
        setActiveSnapshot(null);
      }
      pushEvent('db', 'Subscriber Deleted', `Removed ${deleteTarget.label} (${deleteTarget.msisdn})`);
      showToast(`Deleted ${deleteTarget.label}`);
      setDeleteTarget(null);
      await loadResponders();
      void loadDatabases();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to delete subscriber.');
    } finally {
      setDeleting(false);
    }
  };

  const handleLoadIntoPhone = (record: ResponderRecord) => {
    setActiveId(record.id);
    setActiveSnapshot(record);
    setActiveTab('phone');
    pushEvent('load', 'SIM Loaded', `${record.label} (${record.msisdn}) mounted in handset`);
    showToast(`Loaded ${record.label}`);
  };

  /* ==================== DATABASE PROFILE CRUD & LOAD ==================== */

  const openAddDbModal = () => {
    setDbModalMode('add');
    setEditingDb(null);
    setDbServerErrors(undefined);
    setDbModalOpen(true);
  };

  const openEditDbModal = (profile: DbProfile) => {
    setDbModalMode('edit');
    setEditingDb(profile);
    setDbServerErrors(undefined);
    setDbModalOpen(true);
  };

  const handleDbModalSubmit = async (input: DbProfileInput) => {
    setDbSaving(true);
    setDbServerErrors(undefined);
    try {
      if (dbModalMode === 'add') {
        const created = await createDbProfile(input);
        setDbProfiles((prev) => [...prev, created]);
        showToast(`Saved database profile "${created.name}"`);
      } else if (editingDb) {
        const updated = await updateDbProfile(editingDb.id, input);
        setDbProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        showToast(`Updated "${updated.name}"`);
      }
      setDbModalOpen(false);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setDbServerErrors(err.fieldErrors as DbValidationErrors);
      } else {
        setErrorBanner(err instanceof Error ? err.message : 'Failed to save database profile.');
      }
    } finally {
      setDbSaving(false);
    }
  };

  const handleLoadDatabase = async (profile: DbProfile) => {
    setLoadingProfileId(profile.id);
    setErrorBanner(null);
    try {
      const { activeDb, rowCount } = await loadDbProfile(profile.id);
      setDbProfiles((prev) =>
        prev.map((p) =>
          p.id === activeDb.id ? activeDb : { ...p, is_active: false },
        ),
      );
      setActiveDbInfo({
        id: activeDb.id,
        name: activeDb.name,
        engine: activeDb.engine,
        table_name: activeDb.table_name,
      });
      setSearch('');
      setDebouncedSearch('');
      setSearchBy('all');
      setRatFilter('ALL');
      setPage(1);
      setActiveId(null);
      setActiveSnapshot(null);

      // Immediately fetch page 1 from the newly loaded database
      const fresh = await fetchResponders({ page: 1, limit, searchBy: 'all' });
      setSubscribers(fresh.data);
      setPagination(fresh.pagination);
      if (fresh.data[0]) {
        setActiveId(fresh.data[0].id);
        setActiveSnapshot(fresh.data[0]);
      }
      pushEvent(
        'db',
        `Loaded DB: ${activeDb.name}`,
        `${rowCount.toLocaleString('en-US')} rows found in ${activeDb.table_name}`,
      );
      showToast(`Loaded ${rowCount.toLocaleString('en-US')} subscribers from ${activeDb.name}`);
      setActiveTab('table');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to connect to database.');
    } finally {
      setLoadingProfileId(null);
    }
  };

  const handleConfirmDeleteDb = async () => {
    if (!deleteDbTarget) return;
    setDeletingDb(true);
    setErrorBanner(null);
    try {
      await deleteDbProfile(deleteDbTarget.id);
      await loadDatabases();
      showToast(`Deleted "${deleteDbTarget.name}"`);
      setDeleteDbTarget(null);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to delete database profile.');
    } finally {
      setDeletingDb(false);
    }
  };

  const primaryCta =
    activeTab === 'database' ? (
      <button
        type="button"
        onClick={openAddDbModal}
        className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1]"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Add Database
      </button>
    ) : (
      <button
        type="button"
        onClick={openAddModal}
        className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1]"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Add Subscriber
      </button>
    );

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#0F172A]">
      {/* Top Bar Contract: Wordmark — Tabs — Single Primary Action */}
      <header className="sticky top-0 z-30 border-b border-[#E2E6EC] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <a
            href="/"
            className="text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            CellSim Desk
          </a>

          <nav aria-label="Workspace tabs" className="flex items-center gap-1 rounded-xl bg-[#F1F5F9] p-1">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'phone'}
              onClick={() => setActiveTab('phone')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0369A1] ${
                activeTab === 'phone'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              Phone Simulator
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'table'}
              onClick={() => setActiveTab('table')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0369A1] ${
                activeTab === 'table'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Subscriber Table ({pagination.total.toLocaleString('en-US')})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'database'}
              onClick={() => setActiveTab('database')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0369A1] ${
                activeTab === 'database'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Server className="h-3.5 w-3.5" aria-hidden="true" />
              Database ({dbProfiles.length})
            </button>
          </nav>

          {primaryCta}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
        {errorBanner && (
          <div
            role="alert"
            className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#991B1B]"
          >
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="underline hover:text-[#7F1D1D]"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'phone' ? (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[380px_minmax(0,1fr)]">
            <PhoneSimulator
              subscriber={activeSubscriber}
              allSubscribers={subscribers}
              messages={messages}
              loading={loading}
              busyAction={busyAction}
              onChangeRat={handleRatChange}
              onTogglePower={handlePowerToggle}
              onToggleAirplane={handleAirplaneToggle}
              onSendSms={handleSendSms}
              onOpenTable={() => setActiveTab('table')}
            />
            <TelemetryPanel
              subscriber={activeSubscriber}
              allSubscribers={subscribers}
              events={events}
              onSelectSubscriber={(id) => {
                setActiveId(id);
                const found = subscribers.find((s) => s.id === id);
                if (found) {
                  setActiveSnapshot(found);
                  pushEvent('load', 'SIM Loaded', `${found.label} (${found.msisdn}) mounted in handset`);
                }
              }}
              onEditSubscriber={openEditModal}
              onRefresh={loadResponders}
            />
          </div>
        ) : activeTab === 'table' ? (
          <ResponderTable
            subscribers={subscribers}
            activeSubscriberId={activeId}
            activeDbLabel={`${activeDbInfo.name} · ${activeDbInfo.table_name}`}
            pagination={pagination}
            search={search}
            searchBy={searchBy}
            ratFilter={ratFilter}
            loading={loading}
            exporting={exporting}
            onSearchChange={setSearch}
            onSearchByChange={(val) => {
              setSearchBy(val);
              setPage(1);
            }}
            onRatFilterChange={(val) => {
              setRatFilter(val);
              setPage(1);
            }}
            onPageChange={setPage}
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
            onExport={(format) => void handleExport(format)}
            onAdd={openAddModal}
            onLoad={handleLoadIntoPhone}
            onEdit={openEditModal}
            onDelete={setDeleteTarget}
          />
        ) : (
          <DatabaseSettingsTab
            profiles={dbProfiles}
            loading={dbLoading}
            loadingProfileId={loadingProfileId}
            onAdd={openAddDbModal}
            onLoad={handleLoadDatabase}
            onEdit={openEditDbModal}
            onDelete={setDeleteDbTarget}
          />
        )}
      </main>

      {/* Subscriber Modals */}
      <ResponderModal
        open={modalOpen}
        mode={modalMode}
        initialRecord={editingRecord}
        saving={saving}
        serverErrors={serverErrors}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
      />

      <DeleteConfirmDialog
        target={deleteTarget}
        deleting={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Database Profile Modals */}
      <DatabaseModal
        open={dbModalOpen}
        mode={dbModalMode}
        initialProfile={editingDb}
        saving={dbSaving}
        serverErrors={dbServerErrors}
        onClose={() => setDbModalOpen(false)}
        onSubmit={handleDbModalSubmit}
      />

      {deleteDbTarget && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-db-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E2E6EC] bg-white p-6 shadow-xl">
            <h2 id="delete-db-title" className="text-base font-semibold text-[#0F172A]">
              Delete Database Profile?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
              This removes <strong className="text-[#0F172A]">{deleteDbTarget.name}</strong> from local SQLite storage. It will not drop or modify any remote database tables.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteDbTarget(null)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteDb()}
                disabled={deletingDb}
                className="rounded-lg bg-[#B91C1C] px-4 py-2 text-xs font-medium text-white hover:bg-[#991B1B] disabled:opacity-60"
              >
                {deletingDb ? 'Deleting...' : 'Delete Profile'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightweight Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
