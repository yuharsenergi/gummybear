import { useCallback, useEffect, useState } from 'react';
import { Database, Plus, Smartphone } from 'lucide-react';
import { DeleteConfirmDialog } from './components/DeleteConfirmDialog';
import { PhoneSimulator } from './components/PhoneSimulator';
import { ResponderModal } from './components/ResponderModal';
import { ResponderTable } from './components/ResponderTable';
import { TelemetryPanel } from './components/TelemetryPanel';
import {
  ApiError,
  createResponder,
  deleteResponder,
  fetchResponders,
  fetchSmsMessages,
  sendSmsMessage,
  switchResponderRat,
  toggleResponderAirplane,
  toggleResponderPower,
  updateResponder,
} from './services/api';
import type {
  NetworkEvent,
  RatType,
  ResponderInput,
  ResponderRecord,
  SmsMessage,
  ValidationErrors,
} from './types/responder';

type ActiveTab = 'phone' | 'table';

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
  const [messages, setMessages] = useState<SmsMessage[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Filters for RESPONDER table
  const [search, setSearch] = useState('');
  const [ratFilter, setRatFilter] = useState<'ALL' | RatType>('ALL');

  // Event log for session feedback
  const [events, setEvents] = useState<NetworkEvent[]>([]);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editingRecord, setEditingRecord] = useState<ResponderRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [serverErrors, setServerErrors] = useState<ValidationErrors | undefined>();

  // Delete dialog state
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

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const [rows, sms] = await Promise.all([fetchResponders(), fetchSmsMessages()]);
      setSubscribers(rows);
      setMessages(sms);
      setActiveId((prev) => {
        if (prev && rows.some((r) => r.id === prev)) return prev;
        return rows[0]?.id ?? null;
      });
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to load subscriber data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeSubscriber = subscribers.find((s) => s.id === activeId) ?? null;

  const filteredSubscribers = subscribers.filter((r) => {
    if (ratFilter !== 'ALL' && r.rat !== ratFilter) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      r.imsi.toLowerCase().includes(q) ||
      r.msisdn.toLowerCase().includes(q) ||
      r.label.toLowerCase().includes(q) ||
      r.tai.toLowerCase().includes(q) ||
      r.lai.toLowerCase().includes(q) ||
      r.gnbid.toLowerCase().includes(q)
    );
  });

  const handleRatChange = async (rat: RatType) => {
    if (!activeSubscriber || activeSubscriber.rat === rat) return;
    setBusyAction('rat');
    setErrorBanner(null);
    try {
      const updated = await switchResponderRat(activeSubscriber.id, rat);
      setSubscribers((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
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
      setSubscribers((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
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
      setSubscribers((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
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
        setSubscribers((prev) => [...prev, created]);
        setActiveId(created.id);
        pushEvent('db', 'Subscriber Added', `${created.label} (${created.imsi}) inserted into RESPONDER`);
        showToast(`Added ${created.label}`);
      } else if (editingRecord) {
        const updated = await updateResponder(editingRecord.id, input);
        setSubscribers((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        pushEvent('db', 'Subscriber Updated', `${updated.label} (${updated.msisdn}) saved`);
        showToast(`Updated ${updated.label}`);
      }
      setModalOpen(false);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setServerErrors(err.fieldErrors);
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
      setSubscribers((prev) => {
        const remaining = prev.filter((r) => r.id !== deleteTarget.id);
        if (activeId === deleteTarget.id) {
          setActiveId(remaining[0]?.id ?? null);
        }
        return remaining;
      });
      pushEvent('db', 'Subscriber Deleted', `Removed ${deleteTarget.label} (${deleteTarget.msisdn})`);
      showToast(`Deleted ${deleteTarget.label}`);
      setDeleteTarget(null);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to delete subscriber.');
    } finally {
      setDeleting(false);
    }
  };

  const handleLoadIntoPhone = (record: ResponderRecord) => {
    setActiveId(record.id);
    setActiveTab('phone');
    pushEvent('load', 'SIM Loaded', `${record.label} (${record.msisdn}) mounted in handset`);
    showToast(`Loaded ${record.label}`);
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#0F172A]">
      {/* Top Bar Contract: Wordmark — Nav — Single Primary Action */}
      <header className="sticky top-0 z-30 border-b border-[#E2E6EC] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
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
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0369A1] ${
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
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0369A1] ${
                activeTab === 'table'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Subscriber Table ({subscribers.length})
            </button>
          </nav>

          <button
            type="button"
            onClick={openAddModal}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Subscriber
          </button>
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
                  pushEvent('load', 'SIM Loaded', `${found.label} (${found.msisdn}) mounted in handset`);
                }
              }}
              onEditSubscriber={openEditModal}
              onRefresh={loadData}
            />
          </div>
        ) : (
          <ResponderTable
            subscribers={filteredSubscribers}
            activeSubscriberId={activeId}
            search={search}
            ratFilter={ratFilter}
            loading={loading}
            onSearchChange={setSearch}
            onRatFilterChange={setRatFilter}
            onAdd={openAddModal}
            onLoad={handleLoadIntoPhone}
            onEdit={openEditModal}
            onDelete={setDeleteTarget}
          />
        )}
      </main>

      {/* Modals */}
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
