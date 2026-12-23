import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BatteryFull,
  MessageSquare,
  Plane,
  Power,
  Radio,
  Send,
  Signal,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import {
  RAT_OPTIONS,
  type RatType,
  type ResponderRecord,
  type SmsMessage,
  type ValidationErrors,
} from '../types/responder';
import {
  calculateSmsSegments,
  getRatDetails,
  resolveCarrierName,
  validateSmsInput,
} from '../utils/responderLogic';

interface PhoneSimulatorProps {
  subscriber: ResponderRecord | null;
  allSubscribers: ResponderRecord[];
  messages: SmsMessage[];
  loading?: boolean;
  busyAction: string | null;
  onChangeRat: (rat: RatType) => Promise<void>;
  onTogglePower: (powerOn: boolean) => Promise<void>;
  onToggleAirplane: (airplaneMode: boolean) => Promise<void>;
  onSendSms: (recipientMsisdn: string, body: string) => Promise<boolean>;
  onOpenTable: () => void;
}

export function PhoneSimulator({
  subscriber,
  allSubscribers,
  messages,
  loading = false,
  busyAction,
  onChangeRat,
  onTogglePower,
  onToggleAirplane,
  onSendSms,
  onOpenTable,
}: PhoneSimulatorProps) {
  const [screen, setScreen] = useState<'home' | 'messages'>('home');
  const [clock, setClock] = useState<string>(() =>
    new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
  );
  const [recipient, setRecipient] = useState('');
  const [smsBody, setSmsBody] = useState('');
  const [smsErrors, setSmsErrors] = useState<ValidationErrors>({});
  const [smsStatusNote, setSmsStatusNote] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!subscriber) return;
    if (recipient === subscriber.msisdn || !recipient) {
      const other = allSubscribers.find((s) => s.id !== subscriber.id);
      if (other) setRecipient(other.msisdn);
    }
  }, [subscriber, allSubscribers, recipient]);

  if (loading && !subscriber) {
    return (
      <div className="flex flex-col items-center">
        <div className="h-[662px] w-[336px] animate-pulse rounded-[46px] bg-[#E2E6EC]" />
      </div>
    );
  }

  if (!subscriber) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E6EC] bg-white px-8 py-16 text-center">
        <Smartphone className="h-10 w-10 text-[#64748B]" aria-hidden="true" />
        <h2 className="mt-4 text-base font-semibold text-[#0F172A]">No subscriber loaded</h2>
        <p className="mt-1 max-w-sm text-sm text-[#475569]">
          Add a subscriber record or load an existing entry from the RESPONDER table to start simulating.
        </p>
        <button
          type="button"
          onClick={onOpenTable}
          className="mt-5 rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1]"
        >
          Open Subscriber Table
        </button>
      </div>
    );
  }

  const carrier = resolveCarrierName(subscriber.mcc, subscriber.mnc);
  const ratInfo = getRatDetails(subscriber.rat);
  const isPoweredOn = subscriber.power_on;
  const isAirplane = subscriber.airplane_mode;
  const isHandingOver = busyAction === 'rat';
  const smsMeta = calculateSmsSegments(smsBody);

  const subscriberMessages = messages.filter(
    (m) => m.sender_msisdn === subscriber.msisdn || m.recipient_msisdn === subscriber.msisdn,
  );

  const handleSubmitSms = async (e: React.FormEvent) => {
    e.preventDefault();
    setSmsStatusNote(null);

    if (!isPoweredOn) {
      setSmsErrors({ body: 'Device is powered off. Turn power on to transmit SMS.' });
      return;
    }
    if (isAirplane) {
      setSmsErrors({ body: 'Airplane mode is active. Disable it to transmit SMS.' });
      return;
    }

    const errors = validateSmsInput(recipient, smsBody);
    setSmsErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const ok = await onSendSms(recipient.trim(), smsBody.trim());
    if (ok) {
      setSmsBody('');
      setSmsErrors({});
      setSmsStatusNote(`Sent over ${subscriber.rat}`);
    }
  };

  const quickPickContacts = allSubscribers.filter((s) => s.id !== subscriber.id);

  return (
    <div className="flex flex-col items-center">
      {/* Smartphone Hardware Frame */}
      <div className="relative flex items-center justify-center">
        {/* Left Volume Buttons (decorative hardware geometry) */}
        <div
          aria-hidden="true"
          className="absolute -left-[5px] top-[118px] h-10 w-[4px] rounded-l-sm bg-[#334155]"
        />
        <div
          aria-hidden="true"
          className="absolute -left-[5px] top-[170px] h-10 w-[4px] rounded-l-sm bg-[#334155]"
        />

        {/* Right Interactive Hardware Power Button */}
        <button
          type="button"
          onClick={() => void onTogglePower(!isPoweredOn)}
          disabled={busyAction === 'power'}
          aria-label={isPoweredOn ? 'Hardware power button: Turn phone off' : 'Hardware power button: Turn phone on'}
          title={isPoweredOn ? 'Power Off' : 'Power On'}
          className={`absolute -right-[7px] top-[140px] h-14 w-[7px] rounded-r-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1] ${
            isPoweredOn ? 'bg-[#475569] hover:bg-[#DC2626]' : 'bg-[#15803D] hover:bg-[#16A34A]'
          }`}
        />

        {/* Titanium Bezel */}
        <div
          className="w-[336px] rounded-[46px] bg-[#0F172A] p-[11px] shadow-[0_24px_56px_-18px_rgba(15,23,42,0.42)] ring-1 ring-[#334155]"
          data-testid="phone-simulator"
          data-power={isPoweredOn ? 'on' : 'off'}
          data-airplane={isAirplane ? 'on' : 'off'}
          data-rat={subscriber.rat}
        >
          {/* Screen Display */}
          <div className="relative flex h-[640px] w-full flex-col overflow-hidden rounded-[36px] bg-[#F8FAFC]">
            {/* Status Bar */}
            <div
              className={`flex h-11 shrink-0 items-center justify-between px-6 text-[12px] font-semibold transition-colors ${
                isPoweredOn ? 'bg-white text-[#0F172A]' : 'bg-[#090D16] text-[#475569]'
              }`}
            >
              <span className="w-12 font-mono tabular-nums">{isPoweredOn ? clock : '--:--'}</span>

              {/* Dynamic Island / Speaker */}
              <div
                aria-hidden="true"
                className="flex h-[22px] w-[88px] items-center justify-end rounded-full bg-[#0F172A] px-2"
              >
                <span className="h-2 w-2 rounded-full bg-[#1E293B] ring-1 ring-[#334155]" />
              </div>

              <div className="flex w-16 items-center justify-end gap-1.5">
                {!isPoweredOn ? (
                  <span className="font-mono text-[10px]">OFF</span>
                ) : isAirplane ? (
                  <Plane className="h-3.5 w-3.5 text-[#B45309]" aria-label="Airplane mode active" />
                ) : (
                  <>
                    <span className="font-mono text-[11px] font-semibold text-[#0369A1]">
                      {subscriber.rat}
                    </span>
                    <Signal className="h-3.5 w-3.5 text-[#0F172A]" aria-label={`${ratInfo.signalBars} signal bars`} />
                  </>
                )}
                <BatteryFull
                  className={`h-4 w-4 ${isPoweredOn ? 'text-[#0F172A]' : 'text-[#334155]'}`}
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Powered Off Screen */}
            {!isPoweredOn ? (
              <div className="flex flex-1 flex-col items-center justify-center bg-[#090D16] px-6 text-center text-white">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#1E293B] bg-[#0F172A]">
                  <Power className="h-7 w-7 text-[#64748B]" aria-hidden="true" />
                </div>
                <p className="mt-5 text-sm font-medium text-[#E2E8F0]">Device Powered Off</p>
                <p className="mt-1 font-mono text-xs text-[#94A3B8] tabular-nums">
                  {subscriber.imsi}
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  netDetNotReachable · Radio Detached
                </p>
                <button
                  type="button"
                  onClick={() => void onTogglePower(true)}
                  disabled={busyAction === 'power'}
                  className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#15803D] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#16A34A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60"
                >
                  <Power className="h-4 w-4" aria-hidden="true" />
                  Power On
                </button>
              </div>
            ) : screen === 'home' ? (
              /* Home & Radio Control Screen */
              <div className="flex flex-1 flex-col justify-between px-4 pb-3 pt-2">
                <div className="space-y-2.5">
                  {/* Carrier & Subscriber Header */}
                  <div className="rounded-2xl border border-[#E2E6EC] bg-white p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-medium text-[#64748B]">
                          {isAirplane ? 'Radio Suspended' : carrier}
                        </p>
                        <h2 className="mt-0.5 text-[17px] font-semibold tracking-tight text-[#0F172A]">
                          {isAirplane ? 'Airplane Mode' : ratInfo.techName}
                        </h2>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-xs font-medium text-[#0F172A] tabular-nums">
                          {subscriber.mcc}-{subscriber.mnc}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#64748B] tabular-nums">
                          LAC {subscriber.lac}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3.5 border-t border-[#F1F5F9] pt-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#64748B]">MSISDN</span>
                        <span className="font-mono font-medium text-[#0F172A] tabular-nums">
                          {subscriber.msisdn}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-xs">
                        <span className="text-[#64748B]">IMSI</span>
                        <span className="font-mono text-[#334155] tabular-nums">
                          {subscriber.imsi}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-xs">
                        <span className="text-[#64748B]">State</span>
                        <span
                          className={`font-mono font-medium ${
                            isAirplane ? 'text-[#B45309]' : 'text-[#15803D]'
                          }`}
                        >
                          {isAirplane
                            ? 'detached'
                            : subscriber.rat === '5G'
                              ? subscriber.fiveg_subscriber_state
                              : subscriber.rat === '4G'
                                ? subscriber.eps_subscriber_state
                                : subscriber.ps_subscriber_state}
                        </span>
                      </div>
                    </div>

                    {/* Signal Metrics Row */}
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#F1F5F9] pt-3">
                      <div>
                        <p className="text-[10px] font-medium text-[#64748B]">Downlink Est.</p>
                        <p className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                          {isAirplane ? '0 Mbps' : ratInfo.downlinkLabel}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium text-[#64748B]">Latency / Band</p>
                        <p className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                          {isAirplane ? 'No Service' : ratInfo.latencyLabel}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Interactive Handover Notice */}
                  {isAirplane && (
                    <div className="flex items-center gap-2.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E]">
                      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Cellular radios are detached. SMS and paging are paused.</span>
                    </div>
                  )}

                  {/* Real-Time RAT Switcher */}
                  <div className="rounded-2xl border border-[#E2E6EC] bg-white p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                        <Radio className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                        Radio Access (RAT)
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        {isHandingOver ? 'Handing over...' : ratInfo.bandLabel}
                      </span>
                    </div>

                    <div
                      role="group"
                      aria-label="Select Radio Access Technology"
                      className="mt-2.5 grid grid-cols-4 gap-1.5 rounded-xl bg-[#F1F5F9] p-1"
                    >
                      {RAT_OPTIONS.map((ratOption) => {
                        const active = subscriber.rat === ratOption;
                        return (
                          <button
                            key={ratOption}
                            type="button"
                            onClick={() => void onChangeRat(ratOption)}
                            disabled={isHandingOver}
                            aria-pressed={active}
                            className={`rounded-lg py-2 font-mono text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0369A1] ${
                              active
                                ? 'bg-[#0F172A] text-white shadow-sm'
                                : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
                            }`}
                          >
                            {ratOption}
                          </button>
                        );
                      })}
                    </div>

                    {/* Handover progress rail */}
                    <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                      <div
                        className={`h-full rounded-full bg-[#0369A1] transition-all duration-200 ${
                          isHandingOver ? 'w-3/4 opacity-100' : 'w-full opacity-25'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Quick Hardware Controls: Airplane & Power */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => void onToggleAirplane(!isAirplane)}
                      disabled={busyAction === 'airplane'}
                      aria-pressed={isAirplane}
                      className={`flex flex-col items-start gap-1.5 rounded-2xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1] ${
                        isAirplane
                          ? 'border-[#D97706] bg-[#FFFBEB] text-[#92400E]'
                          : 'border-[#E2E6EC] bg-white text-[#0F172A] hover:bg-[#F1F5F9]'
                      }`}
                    >
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                          isAirplane ? 'bg-[#D97706] text-white' : 'bg-[#F1F5F9] text-[#334155]'
                        }`}
                      >
                        <Plane className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold">Airplane</p>
                        <p className="text-[11px] opacity-75 whitespace-nowrap">{isAirplane ? 'Active' : 'Off'}</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => void onTogglePower(false)}
                      disabled={busyAction === 'power'}
                      className="flex flex-col items-start gap-1.5 rounded-2xl border border-[#E2E6EC] bg-white p-3 text-left text-[#0F172A] transition-colors hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#991B1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1]"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F1F5F9] text-[#334155]">
                        <Power className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold">Power</p>
                        <p className="text-[11px] opacity-75 whitespace-nowrap">On · Tap Off</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Bottom App Dock with Messaging Icon */}
                <div className="mt-2.5">
                  <div className="flex items-center justify-center gap-6 rounded-3xl border border-[#E2E6EC] bg-white px-5 py-2.5 shadow-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setScreen('messages');
                        setSmsStatusNote(null);
                      }}
                      aria-label="Open Messaging SMS app"
                      className="group relative flex flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1]"
                    >
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0369A1] text-white transition-transform duration-150 group-hover:scale-105">
                        <MessageSquare className="h-5 w-5" aria-hidden="true" />
                      </div>
                      {subscriberMessages.length > 0 && (
                        <span className="absolute -right-1.5 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#0F172A] px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                          {subscriberMessages.length}
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-[#334155]">Messages</span>
                    </button>

                    <button
                      type="button"
                      onClick={onOpenTable}
                      aria-label="View RESPONDER subscriber database"
                      className="group flex flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1]"
                    >
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F1F5F9] text-[#0F172A] transition-transform duration-150 group-hover:scale-105">
                        <Smartphone className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="text-[11px] font-medium text-[#334155]">SIMs</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Messaging (SMS) App View Inside Phone */
              <div className="flex flex-1 flex-col overflow-hidden bg-white">
                <div className="flex items-center justify-between border-b border-[#E2E6EC] px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setScreen('home')}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#0369A1] hover:bg-[#F0F9FF] focus-visible:outline-2 focus-visible:outline-[#0369A1]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Home
                  </button>
                  <span className="text-sm font-semibold text-[#0F172A]">SMS Center</span>
                  <span className="font-mono text-[11px] text-[#64748B]">
                    {isAirplane ? 'OFFLINE' : subscriber.rat}
                  </span>
                </div>

                {/* Conversation History */}
                <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#F8FAFC] px-3.5 py-3">
                  {subscriberMessages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center text-xs text-[#64748B]">
                      <MessageSquare className="mb-2 h-6 w-6 text-[#94A3B8]" aria-hidden="true" />
                      <p>No SMS traffic for this SIM yet.</p>
                    </div>
                  ) : (
                    subscriberMessages.map((msg) => {
                      const outgoing = msg.sender_msisdn === subscriber.msisdn;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${outgoing ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                              outgoing
                                ? 'rounded-br-md bg-[#0F172A] text-white'
                                : 'rounded-bl-md border border-[#E2E6EC] bg-white text-[#0F172A]'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                          </div>
                          <span className="mt-1 font-mono text-[10px] text-[#64748B] tabular-nums">
                            {outgoing ? `To ${msg.recipient_msisdn}` : `From ${msg.sender_msisdn}`} · {msg.rat_used} ·{' '}
                            {new Date(msg.sent_at).toLocaleTimeString('en-GB', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* SMS Composer */}
                <form onSubmit={handleSubmitSms} className="border-t border-[#E2E6EC] bg-white p-3.5">
                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="sms-recipient" className="text-[11px] font-medium text-[#475569]">
                        Recipient MSISDN
                      </label>
                      {quickPickContacts.length > 0 && (
                        <select
                          aria-label="Choose recipient subscriber"
                          value={quickPickContacts.some((c) => c.msisdn === recipient) ? recipient : ''}
                          onChange={(e) => {
                            if (e.target.value) setRecipient(e.target.value);
                          }}
                          className="max-w-[140px] truncate bg-transparent text-[11px] font-medium text-[#0369A1] focus:outline-none"
                        >
                          <option value="">Contacts...</option>
                          {quickPickContacts.map((c) => (
                            <option key={c.id} value={c.msisdn}>
                              {c.msisdn} ({c.rat})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <input
                      id="sms-recipient"
                      type="text"
                      inputMode="numeric"
                      value={recipient}
                      onChange={(e) => {
                        setRecipient(e.target.value);
                        if (smsErrors.recipient_msisdn) {
                          setSmsErrors((prev) => ({ ...prev, recipient_msisdn: undefined }));
                        }
                      }}
                      placeholder="628159002002"
                      className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 font-mono text-xs text-[#0F172A] tabular-nums focus:border-[#0369A1] focus:bg-white focus:outline-none"
                    />
                    {smsErrors.recipient_msisdn && (
                      <p className="mt-1 text-[11px] text-[#B91C1C]">{smsErrors.recipient_msisdn}</p>
                    )}
                  </div>

                  <div className="mt-2.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="sms-body" className="text-[11px] font-medium text-[#475569]">
                        Message
                      </label>
                      <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                        {smsMeta.length}/{smsMeta.maxPerSegment} · {smsMeta.segments} seg
                      </span>
                    </div>
                    <textarea
                      id="sms-body"
                      rows={3}
                      value={smsBody}
                      onChange={(e) => {
                        setSmsBody(e.target.value);
                        if (smsErrors.body) {
                          setSmsErrors((prev) => ({ ...prev, body: undefined }));
                        }
                      }}
                      placeholder="Type test SMS message..."
                      className="mt-1 w-full resize-none rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:border-[#0369A1] focus:bg-white focus:outline-none"
                    />
                    {smsErrors.body && (
                      <p className="mt-1 text-[11px] text-[#B91C1C]">{smsErrors.body}</p>
                    )}
                  </div>

                  {smsStatusNote && (
                    <p className="mt-1.5 text-[11px] font-medium text-[#15803D]">{smsStatusNote}</p>
                  )}

                  <button
                    type="submit"
                    disabled={busyAction === 'sms'}
                    className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0369A1] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0284C7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1] disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    {busyAction === 'sms' ? 'Sending...' : 'Send SMS'}
                  </button>
                </form>
              </div>
            )}

            {/* Bottom Home Gesture Bar */}
            <div className={`flex h-5 shrink-0 items-center justify-center ${isPoweredOn ? (screen === 'messages' ? 'bg-white' : 'bg-[#F8FAFC]') : 'bg-[#090D16]'}`}>
              <button
                type="button"
                aria-label="Go to phone home screen"
                onClick={() => isPoweredOn && setScreen('home')}
                className={`h-1 w-24 rounded-full transition-colors ${
                  isPoweredOn ? 'bg-[#CBD5E1] hover:bg-[#64748B]' : 'bg-[#1E293B]'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Caption below phone */}
      <p className="mt-4 text-center text-xs text-[#64748B]">
        Right side button toggles power · Switching RAT updates <span className="font-mono text-[#334155]">RESPONDER</span> immediately
      </p>
    </div>
  );
}
