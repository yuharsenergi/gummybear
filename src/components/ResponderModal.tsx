import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  EPS_SUBSCRIBER_STATES,
  FIVEG_SUBSCRIBER_STATES,
  PS_SUBSCRIBER_STATES,
  RAT_OPTIONS,
  SHAPES,
  SUBSCRIBER_STATES,
  type RatType,
  type ResponderInput,
  type ResponderRecord,
  type ValidationErrors,
} from '../types/responder';
import { validateResponderInput } from '../utils/responderLogic';

interface ResponderModalProps {
  open: boolean;
  mode: 'add' | 'edit';
  initialRecord: ResponderRecord | null;
  saving: boolean;
  serverErrors?: ValidationErrors;
  onClose: () => void;
  onSubmit: (input: ResponderInput) => Promise<void>;
}

function makeDefaultForm(): ResponderInput {
  return {
    label: '',
    imsi: '',
    msisdn: '',
    subscriber_state: 'assumedIdle',
    ps_subscriber_state: 'attachedReachableForPaging',
    eps_subscriber_state: 'ecmConnected',
    fiveg_subscriber_state: '5GMM-REGISTERED',
    rat: '5G',
    age_of_location: 0,
    ps_aol: 0,
    eps_aol: 0,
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
    type_of_shape: 'Ellipsoid Point with Uncertainty Circle',
    uncertainty_code: 12,
    power_on: true,
    airplane_mode: false,
  };
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-[11px] font-medium text-[#B91C1C]">{message}</p>;
}

export function ResponderModal({
  open,
  mode,
  initialRecord,
  saving,
  serverErrors,
  onClose,
  onSubmit,
}: ResponderModalProps) {
  const [form, setForm] = useState<ResponderInput>(makeDefaultForm);
  const [errors, setErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialRecord) {
      setForm({
        label: initialRecord.label,
        imsi: initialRecord.imsi,
        msisdn: initialRecord.msisdn,
        subscriber_state: initialRecord.subscriber_state,
        ps_subscriber_state: initialRecord.ps_subscriber_state,
        eps_subscriber_state: initialRecord.eps_subscriber_state,
        fiveg_subscriber_state: initialRecord.fiveg_subscriber_state,
        rat: initialRecord.rat,
        age_of_location: initialRecord.age_of_location,
        ps_aol: initialRecord.ps_aol,
        eps_aol: initialRecord.eps_aol,
        mcc: initialRecord.mcc,
        mnc: initialRecord.mnc,
        lac: initialRecord.lac,
        ci: initialRecord.ci,
        gnbid: initialRecord.gnbid,
        tai: initialRecord.tai,
        lai: initialRecord.lai,
        gnb_length: initialRecord.gnb_length,
        longitude: initialRecord.longitude,
        latitude: initialRecord.latitude,
        type_of_shape: initialRecord.type_of_shape,
        uncertainty_code: initialRecord.uncertainty_code,
        power_on: initialRecord.power_on,
        airplane_mode: initialRecord.airplane_mode,
      });
    } else {
      setForm(makeDefaultForm());
    }
    setErrors({});
  }, [open, mode, initialRecord]);

  useEffect(() => {
    if (serverErrors && Object.keys(serverErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...serverErrors }));
    }
  }, [serverErrors]);

  if (!open) return null;

  const setField = <K extends keyof ResponderInput>(key: K, value: ResponderInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateResponderInput(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    await onSubmit(form);
  };

  const inputClass =
    'mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#0369A1] focus:outline-none';
  const monoInputClass = `${inputClass} font-mono tabular-nums`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="responder-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4 backdrop-blur-[1px]"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E6EC] px-6 py-4">
          <div>
            <h2 id="responder-modal-title" className="text-base font-semibold text-[#0F172A]">
              {mode === 'add' ? 'Add Subscriber to RESPONDER' : `Edit Subscriber (${initialRecord?.msisdn})`}
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              All fields are validated against telecom formatting rules before saving.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form modal"
            className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden" noValidate>
          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
            {Object.keys(errors).length > 0 && (
              <div
                role="alert"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-[#991B1B]"
              >
                Please fix {Object.keys(errors).length} highlighted validation{' '}
                {Object.keys(errors).length === 1 ? 'error' : 'errors'} before saving.
              </div>
            )}

            {/* Identity */}
            <fieldset>
              <legend className="text-xs font-semibold text-[#0F172A]">1. Subscriber Identity</legend>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="f-label" className="block text-xs font-medium text-[#475569]">
                    Profile Label
                  </label>
                  <input
                    id="f-label"
                    type="text"
                    value={form.label ?? ''}
                    onChange={(e) => setField('label', e.target.value)}
                    placeholder="e.g. Jakarta Lab 07"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="f-imsi" className="block text-xs font-medium text-[#475569]">
                    IMSI (15 digits) *
                  </label>
                  <input
                    id="f-imsi"
                    type="text"
                    inputMode="numeric"
                    maxLength={15}
                    value={form.imsi}
                    onChange={(e) => setField('imsi', e.target.value)}
                    placeholder="510100123456789"
                    className={monoInputClass}
                  />
                  <FieldError message={errors.imsi} />
                </div>
                <div>
                  <label htmlFor="f-msisdn" className="block text-xs font-medium text-[#475569]">
                    MSISDN (7–15 digits) *
                  </label>
                  <input
                    id="f-msisdn"
                    type="text"
                    inputMode="numeric"
                    maxLength={15}
                    value={form.msisdn}
                    onChange={(e) => setField('msisdn', e.target.value)}
                    placeholder="6281234567890"
                    className={monoInputClass}
                  />
                  <FieldError message={errors.msisdn} />
                </div>
              </div>
            </fieldset>

            {/* Network States & RAT */}
            <fieldset className="border-t border-[#F1F5F9] pt-5">
              <legend className="text-xs font-semibold text-[#0F172A]">2. Network States & RAT</legend>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label htmlFor="f-rat" className="block text-xs font-medium text-[#475569]">
                    RAT *
                  </label>
                  <select
                    id="f-rat"
                    value={form.rat}
                    onChange={(e) => setField('rat', e.target.value as RatType)}
                    className={monoInputClass}
                  >
                    {RAT_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors.rat} />
                </div>
                <div>
                  <label htmlFor="f-cs" className="block text-xs font-medium text-[#475569]">
                    Subscriber State (CS) *
                  </label>
                  <select
                    id="f-cs"
                    value={form.subscriber_state}
                    onChange={(e) => setField('subscriber_state', e.target.value)}
                    className={monoInputClass}
                  >
                    {SUBSCRIBER_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors.subscriber_state} />
                </div>
                <div>
                  <label htmlFor="f-ps" className="block text-xs font-medium text-[#475569]">
                    PS Subscriber State *
                  </label>
                  <select
                    id="f-ps"
                    value={form.ps_subscriber_state}
                    onChange={(e) => setField('ps_subscriber_state', e.target.value)}
                    className={monoInputClass}
                  >
                    {PS_SUBSCRIBER_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors.ps_subscriber_state} />
                </div>
                <div>
                  <label htmlFor="f-eps" className="block text-xs font-medium text-[#475569]">
                    EPS Subscriber State *
                  </label>
                  <select
                    id="f-eps"
                    value={form.eps_subscriber_state}
                    onChange={(e) => setField('eps_subscriber_state', e.target.value)}
                    className={monoInputClass}
                  >
                    {EPS_SUBSCRIBER_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors.eps_subscriber_state} />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="f-5g" className="block text-xs font-medium text-[#475569]">
                    5G Subscriber State *
                  </label>
                  <select
                    id="f-5g"
                    value={form.fiveg_subscriber_state}
                    onChange={(e) => setField('fiveg_subscriber_state', e.target.value)}
                    className={monoInputClass}
                  >
                    {FIVEG_SUBSCRIBER_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors.fiveg_subscriber_state} />
                </div>
              </div>
            </fieldset>

            {/* Age of Location & Cell IDs */}
            <fieldset className="border-t border-[#F1F5F9] pt-5">
              <legend className="text-xs font-semibold text-[#0F172A]">3. Age of Location & Cell Identifiers</legend>
              <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                <div>
                  <label htmlFor="f-aol" className="block text-xs font-medium text-[#475569]">
                    Age of Location *
                  </label>
                  <input
                    id="f-aol"
                    type="number"
                    min={0}
                    max={65535}
                    value={form.age_of_location}
                    onChange={(e) => setField('age_of_location', e.target.value === '' ? (NaN as number) : Number(e.target.value))}
                    className={monoInputClass}
                  />
                  <FieldError message={errors.age_of_location} />
                </div>
                <div>
                  <label htmlFor="f-ps-aol" className="block text-xs font-medium text-[#475569]">
                    PS AoL *
                  </label>
                  <input
                    id="f-ps-aol"
                    type="number"
                    min={0}
                    max={65535}
                    value={form.ps_aol}
                    onChange={(e) => setField('ps_aol', e.target.value === '' ? (NaN as number) : Number(e.target.value))}
                    className={monoInputClass}
                  />
                  <FieldError message={errors.ps_aol} />
                </div>
                <div>
                  <label htmlFor="f-eps-aol" className="block text-xs font-medium text-[#475569]">
                    EPS AoL *
                  </label>
                  <input
                    id="f-eps-aol"
                    type="number"
                    min={0}
                    max={65535}
                    value={form.eps_aol}
                    onChange={(e) => setField('eps_aol', e.target.value === '' ? (NaN as number) : Number(e.target.value))}
                    className={monoInputClass}
                  />
                  <FieldError message={errors.eps_aol} />
                </div>
                <div>
                  <label htmlFor="f-mcc" className="block text-xs font-medium text-[#475569]">
                    MCC (3 digits) *
                  </label>
                  <input
                    id="f-mcc"
                    type="text"
                    maxLength={3}
                    value={form.mcc}
                    onChange={(e) => setField('mcc', e.target.value)}
                    className={monoInputClass}
                  />
                  <FieldError message={errors.mcc} />
                </div>
                <div>
                  <label htmlFor="f-mnc" className="block text-xs font-medium text-[#475569]">
                    MNC (2–3 digits) *
                  </label>
                  <input
                    id="f-mnc"
                    type="text"
                    maxLength={3}
                    value={form.mnc}
                    onChange={(e) => setField('mnc', e.target.value)}
                    className={monoInputClass}
                  />
                  <FieldError message={errors.mnc} />
                </div>
                <div>
                  <label htmlFor="f-lac" className="block text-xs font-medium text-[#475569]">
                    LAC (0–65535) *
                  </label>
                  <input
                    id="f-lac"
                    type="number"
                    min={0}
                    max={65535}
                    value={form.lac}
                    onChange={(e) => setField('lac', e.target.value === '' ? (NaN as number) : Number(e.target.value))}
                    className={monoInputClass}
                  />
                  <FieldError message={errors.lac} />
                </div>
                <div>
                  <label htmlFor="f-ci" className="block text-xs font-medium text-[#475569]">
                    CI *
                  </label>
                  <input
                    id="f-ci"
                    type="number"
                    min={0}
                    value={form.ci}
                    onChange={(e) => setField('ci', e.target.value === '' ? (NaN as number) : Number(e.target.value))}
                    className={monoInputClass}
                  />
                  <FieldError message={errors.ci} />
                </div>
                <div>
                  <label htmlFor="f-gnbid" className="block text-xs font-medium text-[#475569]">
                    gNB ID (Hex)
                  </label>
                  <input
                    id="f-gnbid"
                    type="text"
                    value={form.gnbid}
                    onChange={(e) => setField('gnbid', e.target.value.toUpperCase())}
                    placeholder="0042A8"
                    className={monoInputClass}
                  />
                  <FieldError message={errors.gnbid} />
                </div>
                <div>
                  <label htmlFor="f-tai" className="block text-xs font-medium text-[#475569]">
                    TAI *
                  </label>
                  <input
                    id="f-tai"
                    type="text"
                    value={form.tai}
                    onChange={(e) => setField('tai', e.target.value)}
                    placeholder="510-10-0102"
                    className={monoInputClass}
                  />
                  <FieldError message={errors.tai} />
                </div>
                <div>
                  <label htmlFor="f-lai" className="block text-xs font-medium text-[#475569]">
                    LAI *
                  </label>
                  <input
                    id="f-lai"
                    type="text"
                    value={form.lai}
                    onChange={(e) => setField('lai', e.target.value)}
                    placeholder="510-10-1204"
                    className={monoInputClass}
                  />
                  <FieldError message={errors.lai} />
                </div>
                <div>
                  <label htmlFor="f-gnblen" className="block text-xs font-medium text-[#475569]">
                    gNB Length (22–32) *
                  </label>
                  <input
                    id="f-gnblen"
                    type="number"
                    min={22}
                    max={32}
                    value={form.gnb_length}
                    onChange={(e) => setField('gnb_length', e.target.value === '' ? (NaN as number) : Number(e.target.value))}
                    className={monoInputClass}
                  />
                  <FieldError message={errors.gnb_length} />
                </div>
              </div>
            </fieldset>

            {/* Coordinates & Shape */}
            <fieldset className="border-t border-[#F1F5F9] pt-5">
              <legend className="text-xs font-semibold text-[#0F172A]">4. Coordinates & Uncertainty Shape</legend>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="f-lat" className="block text-xs font-medium text-[#475569]">
                    Latitude (-90..90) *
                  </label>
                  <input
                    id="f-lat"
                    type="number"
                    step="0.000001"
                    value={form.latitude}
                    onChange={(e) => setField('latitude', e.target.value === '' ? (NaN as number) : Number(e.target.value))}
                    className={monoInputClass}
                  />
                  <FieldError message={errors.latitude} />
                </div>
                <div>
                  <label htmlFor="f-lng" className="block text-xs font-medium text-[#475569]">
                    Longitude (-180..180) *
                  </label>
                  <input
                    id="f-lng"
                    type="number"
                    step="0.000001"
                    value={form.longitude}
                    onChange={(e) => setField('longitude', e.target.value === '' ? (NaN as number) : Number(e.target.value))}
                    className={monoInputClass}
                  />
                  <FieldError message={errors.longitude} />
                </div>
                <div className="sm:col-span-2 lg:col-span-1">
                  <label htmlFor="f-shape" className="block text-xs font-medium text-[#475569]">
                    Type of Shape *
                  </label>
                  <select
                    id="f-shape"
                    value={form.type_of_shape}
                    onChange={(e) => setField('type_of_shape', e.target.value)}
                    className={inputClass}
                  >
                    {SHAPES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors.type_of_shape} />
                </div>
                <div>
                  <label htmlFor="f-unc" className="block text-xs font-medium text-[#475569]">
                    Uncertainty (0–127) *
                  </label>
                  <input
                    id="f-unc"
                    type="number"
                    min={0}
                    max={127}
                    value={form.uncertainty_code}
                    onChange={(e) => setField('uncertainty_code', e.target.value === '' ? (NaN as number) : Number(e.target.value))}
                    className={monoInputClass}
                  />
                  <FieldError message={errors.uncertainty_code} />
                </div>
              </div>
            </fieldset>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 border-t border-[#E2E6EC] bg-[#F8FAFC] px-6 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F1F5F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0F172A] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-60"
            >
              {saving ? 'Saving...' : mode === 'add' ? 'Save Subscriber' : 'Update Subscriber'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
