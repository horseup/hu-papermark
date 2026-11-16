import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

/**
 * In-page replacement for window.prompt / window.confirm.
 * Native dialogs block the whole tab, which breaks browser automation and looks out of place.
 */
export type AskRequest = {
  title: string;
  message?: string;
  /** Show a text field; the dialog resolves with its trimmed value. Without it, the dialog is a confirmation. */
  input?: { label: string; initial?: string };
  confirmLabel: string;
  danger?: boolean;
};
type Pending = AskRequest & { resolve: (value: string | null) => void };

/** `ask` resolves with the entered text (or '' for a confirmation), or null when cancelled. Render `dialog` once. */
export function useAskDialog() {
  const [pending, setPending] = useState<Pending | null>(null);
  const ask = useCallback((request: AskRequest) => new Promise<string | null>(resolve => setPending({ ...request, resolve })), []);
  const finish = useCallback((value: string | null) => { setPending(current => { current?.resolve(value); return null; }); }, []);
  return [ask, <AskDialog key="ask-dialog" request={pending} onFinish={finish} />] as const;
}

function AskDialog({ request, onFinish }: { request: Pending | null; onFinish: (value: string | null) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');
  useEffect(() => {
    const el = dialog.current; if (!el) return;
    if (request && !el.open) {
      setValue(request.input?.initial ?? '');
      el.showModal();
      requestAnimationFrame(() => { field.current?.focus(); field.current?.select(); });
    }
    if (!request && el.open) el.close();
  }, [request]);

  const needsText = Boolean(request?.input);
  const blocked = needsText && !value.trim();
  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!request || blocked) return;
    onFinish(needsText ? value.trim() : '');
  }

  return <dialog ref={dialog} className="modal ask-dialog" aria-labelledby="ask-title"
    onCancel={e => { e.preventDefault(); onFinish(null); }}
    onClick={e => { if (e.target === dialog.current) onFinish(null); }}>
    {request && <form className="modal-body" onSubmit={submit}>
      <header className="modal-head">
        <div><h2 id="ask-title">{request.title}</h2>{request.message && <p className="muted small">{request.message}</p>}</div>
        <button type="button" className="icon-btn" aria-label="Close" onClick={() => onFinish(null)}><X size={18} aria-hidden="true" /></button>
      </header>
      {request.input && <div className="ask-field">
        <label>{request.input.label}<input ref={field} type="text" autoComplete="off" value={value} onChange={e => setValue(e.target.value)} /></label>
      </div>}
      <footer className="modal-foot ask-foot">
        <button type="button" className="ghost" onClick={() => onFinish(null)}>Cancel</button>
        <button type="submit" className={request.danger ? 'danger' : 'solid'} disabled={blocked}>{request.confirmLabel}</button>
      </footer>
    </form>}
  </dialog>;
}
