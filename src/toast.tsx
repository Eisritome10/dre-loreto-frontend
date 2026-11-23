import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useA11y } from './a11y';

interface Aviso {
  id: number;
  tipo: 'ok' | 'error';
  texto: string;
}

interface ToastApi {
  ok: (texto: string) => void;
  error: (texto: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);
let seq = 0;

/**
 * Avisos de confirmación y de error. Se anuncian a lectores de pantalla (aria-live),
 * se distinguen por icono y texto además del color, y pueden acompañarse de un tono.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { tono } = useA11y();
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  const quitar = useCallback((id: number) => setAvisos((a) => a.filter((x) => x.id !== id)), []);

  const mostrar = useCallback(
    (tipo: Aviso['tipo'], texto: string) => {
      const id = ++seq;
      setAvisos((a) => [...a.slice(-3), { id, tipo, texto }]);
      tono(tipo);
      setTimeout(() => quitar(id), tipo === 'error' ? 9000 : 5000);
    },
    [quitar, tono],
  );

  const api = useMemo<ToastApi>(() => ({ ok: (t) => mostrar('ok', t), error: (t) => mostrar('error', t) }), [mostrar]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toasts" role="region" aria-label="Avisos" aria-live="polite">
        {avisos.map((a) => (
          <div key={a.id} className={`toast toast-${a.tipo}`} role={a.tipo === 'error' ? 'alert' : 'status'}>
            <span className="toast-icono" aria-hidden="true">
              {a.tipo === 'ok' ? '✓' : '!'}
            </span>
            <span>{a.texto}</span>
            <button type="button" className="toast-cerrar" onClick={() => quitar(a.id)} aria-label="Cerrar aviso">
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast debe usarse dentro de ToastProvider');
  return ctx;
}
