import { useEffect, useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import type {
  DbProfile,
  DbProfileInput,
  DbValidationErrors,
} from '../types/responder';
import { validateDbProfileInput } from '../utils/exportUtils';

interface DatabaseModalProps {
  open: boolean;
  mode: 'add' | 'edit';
  initialProfile: DbProfile | null;
  saving: boolean;
  serverErrors?: DbValidationErrors;
  onClose: () => void;
  onSubmit: (input: DbProfileInput) => Promise<void>;
}

function makeDefaultProfile(): DbProfileInput {
  return {
    name: '',
    engine: 'mariadb',
    host: '',
    port: 3306,
    database_name: '',
    username: '',
    password: '',
    table_name: 'RESPONDER',
  };
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-[11px] font-medium text-[#B91C1C]">{message}</p>;
}

export function DatabaseModal({
  open,
  mode,
  initialProfile,
  saving,
  serverErrors,
  onClose,
  onSubmit,
}: DatabaseModalProps) {
  const [form, setForm] = useState<DbProfileInput>(makeDefaultProfile);
  const [errors, setErrors] = useState<DbValidationErrors>({});
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialProfile) {
      setForm({
        name: initialProfile.name,
        engine: initialProfile.is_builtin ? 'sqlite' : 'mariadb',
        host: initialProfile.host,
        port: initialProfile.port || 3306,
        database_name: initialProfile.database_name,
        username: initialProfile.username,
        password: '',
        table_name: initialProfile.table_name,
      });
    } else {
      setForm(makeDefaultProfile());
    }
    setShowPassword(false);
    setErrors({});
  }, [open, mode, initialProfile]);

  useEffect(() => {
    if (serverErrors && Object.keys(serverErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...serverErrors }));
    }
  }, [serverErrors]);

  if (!open) return null;

  const setField = <K extends keyof DbProfileInput>(key: K, value: DbProfileInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: DbProfileInput = initialProfile?.is_builtin
      ? { ...form, engine: 'sqlite' }
      : { ...form, engine: 'mariadb' };
    const validationErrors = validateDbProfileInput(payload);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    await onSubmit(payload);
  };

  const isLocalBuiltin = Boolean(initialProfile?.is_builtin && mode === 'edit');
  const inputClass =
    'mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#0369A1] focus:outline-none';
  const monoInputClass = `${inputClass} font-mono tabular-nums`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="db-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4 backdrop-blur-[1px]"
    >
      <div className="flex w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E6EC] px-6 py-4">
          <div>
            <h2 id="db-modal-title" className="text-base font-semibold text-[#0F172A]">
              {isLocalBuiltin
                ? `Edit ${initialProfile?.name}`
                : mode === 'add'
                  ? 'Add MariaDB Connection'
                  : `Edit MariaDB — ${initialProfile?.name}`}
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {isLocalBuiltin
                ? 'Configure the built-in local SQLite store used for your local environment.'
                : 'MariaDB staging settings are saved locally in SQLite.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close database form modal"
            className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-4 px-6 py-5">
            {Object.keys(errors).length > 0 && (
              <div
                role="alert"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-[#991B1B]"
              >
                Please fix the highlighted fields before saving.
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="db-name" className="block text-xs font-medium text-[#475569]">
                  Profile Name *
                </label>
                <input
                  id="db-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  placeholder="e.g. Staging MariaDB Jakarta"
                  className={inputClass}
                />
                <FieldError message={errors.name} />
              </div>

              <div>
                <label htmlFor="db-table" className="block text-xs font-medium text-[#475569]">
                  Table Name *
                </label>
                <input
                  id="db-table"
                  type="text"
                  value={form.table_name}
                  onChange={(e) => setField('table_name', e.target.value)}
                  placeholder="RESPONDER"
                  className={monoInputClass}
                />
                <FieldError message={errors.table_name} />
              </div>
            </div>

            {!isLocalBuiltin && (
              <div className="grid grid-cols-1 gap-4 border-t border-[#F1F5F9] pt-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="db-host" className="block text-xs font-medium text-[#475569]">
                    MariaDB Host *
                  </label>
                  <input
                    id="db-host"
                    type="text"
                    value={form.host}
                    onChange={(e) => setField('host', e.target.value)}
                    placeholder="10.20.30.40"
                    className={monoInputClass}
                  />
                  <FieldError message={errors.host} />
                </div>

                <div>
                  <label htmlFor="db-port" className="block text-xs font-medium text-[#475569]">
                    Port *
                  </label>
                  <input
                    id="db-port"
                    type="number"
                    min={1}
                    max={65535}
                    value={form.port}
                    onChange={(e) => setField('port', e.target.value === '' ? (NaN as number) : Number(e.target.value))}
                    className={monoInputClass}
                  />
                  <FieldError message={errors.port} />
                </div>

                <div className="sm:col-span-3">
                  <label htmlFor="db-database" className="block text-xs font-medium text-[#475569]">
                    Database Name *
                  </label>
                  <input
                    id="db-database"
                    type="text"
                    value={form.database_name}
                    onChange={(e) => setField('database_name', e.target.value)}
                    placeholder="cellsim_staging"
                    className={monoInputClass}
                  />
                  <FieldError message={errors.database_name} />
                </div>

                <div>
                  <label htmlFor="db-username" className="block text-xs font-medium text-[#475569]">
                    User *
                  </label>
                  <input
                    id="db-username"
                    type="text"
                    value={form.username}
                    onChange={(e) => setField('username', e.target.value)}
                    placeholder="sim_user"
                    className={monoInputClass}
                  />
                  <FieldError message={errors.username} />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="db-password" className="block text-xs font-medium text-[#475569]">
                    Password {mode === 'edit' && initialProfile?.has_password ? '(optional)' : ''}
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="db-password"
                      type={showPassword ? 'text' : 'password'}
                      value={form.password ?? ''}
                      onChange={(e) => setField('password', e.target.value)}
                      placeholder={
                        mode === 'edit' && initialProfile?.has_password
                          ? 'Leave blank to keep saved password'
                          : 'Enter MariaDB password'
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pl-3 pr-10 font-mono text-xs text-[#0F172A] focus:border-[#0369A1] focus:outline-none"
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#64748B] hover:text-[#0F172A]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E2E6EC] bg-[#F8FAFC] px-6 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0F172A] px-5 py-2 text-xs font-medium text-white hover:bg-[#1E293B] disabled:opacity-60"
            >
              {saving ? 'Saving...' : mode === 'add' ? 'Save MariaDB Profile' : 'Update Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
