import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

const ToastContext = createContext(null);
const HIDE_AFTER_MS = 4000;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);
  const timersRef = useRef(new Set());

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const add = useCallback(
    (type, message) => {
      const id = nextId.current++;
      setToasts((list) => [...list, { id, type, message }]);
      const timer = setTimeout(() => {
        timersRef.current.delete(timer);
        dismiss(id);
      }, HIDE_AFTER_MS);
      timersRef.current.add(timer);
    },
    [dismiss],
  );

  const api = useMemo(
    () => ({
      success: (message) => add('success', message),
      error: (message) => add('error', message),
    }),
    [add],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4 md:inset-x-auto md:right-4 md:items-end"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded border p-3 shadow ${
              t.type === 'success'
                ? 'border-green-400 bg-green-50 text-green-900'
                : 'border-red-400 bg-red-50 text-red-900'
            }`}
          >
            <p className="flex-1">
              <strong>{t.type === 'success' ? 'Success: ' : 'Error: '}</strong>
              {t.message}
            </p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss message"
              className="min-h-11 min-w-11 rounded border border-current bg-white"
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
