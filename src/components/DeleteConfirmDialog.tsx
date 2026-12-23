import { AlertTriangle } from 'lucide-react';
import type { ResponderRecord } from '../types/responder';

interface DeleteConfirmDialogProps {
  target: ResponderRecord | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteConfirmDialog({
  target,
  deleting,
  onCancel,
  onConfirm,
}: DeleteConfirmDialogProps) {
  if (!target) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E2E6EC] bg-white p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#B91C1C]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="delete-dialog-title" className="text-base font-semibold text-[#0F172A]">
              Delete Subscriber Record?
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              This will permanently remove <strong className="text-[#0F172A]">{target.label}</strong> (
              <span className="font-mono">{target.msisdn}</span> · IMSI{' '}
              <span className="font-mono">{target.imsi}</span>) from the <span className="font-mono">RESPONDER</span> table.
            </p>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={deleting}
            className="rounded-lg bg-[#B91C1C] px-4 py-2 text-xs font-medium text-white hover:bg-[#991B1B] disabled:opacity-60"
          >
            {deleting ? 'Deleting...' : 'Delete Record'}
          </button>
        </div>
      </div>
    </div>
  );
}
