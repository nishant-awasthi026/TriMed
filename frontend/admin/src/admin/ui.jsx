import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import icons from '../icons.js';

export const Icon = ({ name, className = '' }) => (
  <svg viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true" className={`w-[1em] h-[1em] shrink-0 ${className}`}>
    <path d={icons[name]} />
  </svg>
);

// TriMed Solutions logo mark (same shapes as public/favicon.svg and public/static/trimed-logo.png)
export const Logo = ({ className = '' }) => (
  <svg viewBox="45 56 1114 1114" aria-hidden="true" className={`shrink-0 ${className}`}>
    <rect x="539" y="490" width="596" height="680" fill="#112C42" />
    <circle cx="408" cy="830" r="340" fill="#00C753" />
    <path d="M623 56 970 660H276Z" fill="#00B2D4" />
    <path d="M539 490h170v170h170v170H709v170H539V830H369V660h170Z" fill="#fff" />
  </svg>
);

export const Brand = ({ small }) => (
  <a href="/" aria-label="TriMed Solutions home" className={`flex items-center gap-sm font-headline ${small ? 'text-title-md' : 'text-headline-md'}`}>
    <Logo className={small ? 'w-8 h-8' : 'w-9 h-9'} />
    <span className={small ? 'hidden sm:inline' : ''}>TriMed Solutions</span>
  </a>
);

export const Spinner = ({ className = '' }) => (
  <svg viewBox="0 0 24 24" className={`w-[1em] h-[1em] animate-spin ${className}`} aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.25" />
    <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

// A labelled form field. The input gets the id, label, hint and error wiring.
export function Field({ label, hint, error, optional, children, className = '' }) {
  const id = useId();
  const input = typeof children === 'function'
    ? children({ id, 'aria-invalid': error ? 'true' : undefined, 'aria-describedby': error || hint ? `${id}-note` : undefined })
    : children;
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
        {optional && <span className="font-normal"> (optional)</span>}
      </label>
      {input}
      {error ? <p id={`${id}-note`} className="error">{error}</p> : hint && <p id={`${id}-note`} className="hint">{hint}</p>}
    </div>
  );
}

export function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? 'text' : 'password'} className="field pr-12" />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}
        className="icon-btn absolute right-0.5 top-0.5">
        <Icon name={show ? 'visibility_off' : 'visibility'} className="text-headline-md" />
      </button>
    </div>
  );
}

// Bottom sheet on phones, dialog on desktop. Native <dialog>: Esc and focus trapping come free.
export function Sheet({ open, onClose, title, children, footer, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`sheet ${wide ? 'sm:max-w-2xl' : ''}`} onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-label={title}>
      {open && (
        <div className="flex flex-col max-h-[92dvh]">
          <div className="flex items-center justify-between gap-sm pl-md pr-xs py-xs border-b border-line">
            <h2 className="text-title-md">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="icon-btn"><Icon name="close" className="text-headline-md" /></button>
          </div>
          <div className="overflow-y-auto p-md flex flex-col gap-md">{children}</div>
          {footer && <div className="border-t border-line p-md pb-[max(1rem,env(safe-area-inset-bottom))] flex items-center gap-sm">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

// ---------- toasts: "Done · Undo" ----------

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(0);

  const say = useCallback((text, options = {}) => {
    clearTimeout(timer.current);
    setToast({ text, ...options, id: Date.now() });
    timer.current = setTimeout(() => setToast(null), options.action ? 6000 : 3500);
  }, []);

  return (
    <ToastContext value={say}>
      {children}
      <div role="status" aria-live="polite" className="fixed inset-x-md bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-50 flex justify-center pointer-events-none">
        {toast && (
          <div key={toast.id} className={`rise pointer-events-auto max-w-md w-full sm:w-auto flex items-center gap-md pl-md pr-xs py-xs rounded-xl shadow-lg ${toast.tone === 'error' ? 'bg-danger text-white' : 'bg-inverse text-on-inverse'}`}>
            <p className="text-body-md flex-1 py-xs">{toast.text}</p>
            {toast.action && (
              <button type="button" onClick={() => { toast.action.run(); setToast(null); }}
                className="btn rounded-full px-md h-9 text-label-lg text-[rgb(132_212_211)] hover:bg-white/10">
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  );
}

// Copy with a short "Copied" confirmation on the button itself
export function CopyButton({ text, label = 'Copy', className = '' }) {
  const [done, setDone] = useState(false);
  const say = useToast();
  useEffect(() => {
    if (!done) return undefined;
    const t = setTimeout(() => setDone(false), 2000);
    return () => clearTimeout(t);
  }, [done]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
    } catch {
      say('Could not copy. Press and hold the text to copy it.');
    }
  };
  return (
    <button type="button" onClick={copy} className={`btn-quiet pill ${className}`}>
      <Icon name={done ? 'check' : 'content_copy'} className="text-title-md" />
      {done ? 'Copied' : label}
    </button>
  );
}
