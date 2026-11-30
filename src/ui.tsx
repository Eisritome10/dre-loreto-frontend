import { useEffect, useId, useLayoutEffect, useRef, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Icono } from './iconos';
import { ESTADO_DERIVACION_TEXTO, ESTADO_TEXTO, SEMAFORO_TEXTO } from './format';
import type { Estado, EstadoDerivacion, Semaforo } from './types';

// ───────────── Estados con icono + texto (no dependen solo del color)

const ICONO_ESTADO: Record<Estado, string> = {
  REGISTRADO: '●',
  DERIVADO: '➜',
  EN_ATENCION: '◔',
  ATENDIDO: '✓',
  ARCHIVADO: '▣',
  ANULADO: '✕',
};
const CLASE_ESTADO: Record<Estado, string> = {
  REGISTRADO: 'neutro',
  DERIVADO: 'info',
  EN_ATENCION: 'aviso',
  ATENDIDO: 'ok',
  ARCHIVADO: 'neutro',
  ANULADO: 'error',
};

export function EstadoBadge({ estado }: { estado: Estado }) {
  return (
    <span className={`badge badge-${CLASE_ESTADO[estado]}`}>
      <span aria-hidden="true">{ICONO_ESTADO[estado]}</span> {ESTADO_TEXTO[estado]}
    </span>
  );
}

export function DerivacionBadge({ estado }: { estado: EstadoDerivacion }) {
  const clase = { EN_ESPERA: 'neutro', PENDIENTE: 'aviso', RECIBIDA: 'info', ATENDIDA: 'ok', DEVUELTA: 'neutro' }[estado];
  return <span className={`badge badge-${clase}`}>{ESTADO_DERIVACION_TEXTO[estado]}</span>;
}

const ICONO_SEMAFORO: Record<Semaforo, string> = { SIN_PLAZO: '–', EN_PLAZO: '●', POR_VENCER: '▲', VENCIDO: '■' };
const CLASE_SEMAFORO: Record<Semaforo, string> = { SIN_PLAZO: 'neutro', EN_PLAZO: 'ok', POR_VENCER: 'aviso', VENCIDO: 'error' };

export function SemaforoBadge({ semaforo }: { semaforo: Semaforo }) {
  if (semaforo === 'SIN_PLAZO') return null;
  return (
    <span className={`badge badge-${CLASE_SEMAFORO[semaforo]}`}>
      <span aria-hidden="true">{ICONO_SEMAFORO[semaforo]}</span> {SEMAFORO_TEXTO[semaforo]}
    </span>
  );
}

// ───────────── Diálogo (elemento <dialog> nativo: atrapa el foco y se cierra con Esc)

export function Modal({
  titulo,
  onClose,
  children,
  ancho,
}: {
  titulo: string;
  onClose: () => void;
  children: ReactNode;
  ancho?: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const tituloId = useId();

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="modal"
      style={ancho ? { maxWidth: ancho } : undefined}
      aria-labelledby={tituloId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="modal-cabecera">
        <h2 id={tituloId}>{titulo}</h2>
        <button type="button" className="btn btn-icono" onClick={onClose} aria-label="Cerrar">
          ×
        </button>
      </div>
      <div className="modal-cuerpo">{children}</div>
    </dialog>
  );
}

// ───────────── Formulario con navegación por teclado: Enter pasa al siguiente campo, Ctrl+Enter guarda

const CONTROLES = 'input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button[type=submit]:not([disabled])';

export function Form({
  onSubmit,
  children,
  className,
  ...rest
}: {
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
  className?: string;
  'aria-label'?: string;
}) {
  function alTeclear(e: KeyboardEvent<HTMLFormElement>) {
    const t = e.target as HTMLElement;
    if (e.key !== 'Enter' || e.shiftKey) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      e.currentTarget.requestSubmit();
      return;
    }
    const input = t as HTMLInputElement;
    if (t.tagName !== 'INPUT' || ['submit', 'checkbox', 'radio', 'button'].includes(input.type)) return;
    const lista = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(CONTROLES));
    const siguiente = lista[lista.indexOf(t) + 1];
    // En el último campo, Enter envía el formulario como siempre
    if (!siguiente || (siguiente as HTMLButtonElement).type === 'submit') return;
    e.preventDefault();
    siguiente.focus();
  }

  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(e);
      }}
      onKeyDown={alTeclear}
      {...rest}
    >
      {children}
    </form>
  );
}

// ───────────── Campos

export function Campo({
  etiqueta,
  ayuda,
  error,
  obligatorio,
  children,
  className,
}: {
  etiqueta: string;
  ayuda?: string;
  error?: string;
  obligatorio?: boolean;
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode;
  className?: string;
}) {
  const id = useId();
  const desc = [ayuda ? `${id}-ayuda` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`campo ${className ?? ''}`}>
      <label htmlFor={id}>
        {etiqueta}
        {obligatorio && (
          <span className="obligatorio" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children({ id, 'aria-describedby': desc, 'aria-invalid': error ? true : undefined })}
      {ayuda && (
        <small id={`${id}-ayuda`} className="ayuda">
          {ayuda}
        </small>
      )}
      {error && (
        <small id={`${id}-error`} className="error-texto" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}

/** Pide confirmación antes de una acción que cierra un trámite o no tiene vuelta atrás fácil. */
export function ModalConfirmar({
  titulo,
  mensaje,
  boton,
  peligro = true,
  onConfirmar,
  onClose,
}: {
  titulo: string;
  mensaje: string;
  boton: string;
  peligro?: boolean;
  onConfirmar: () => void;
  onClose: () => void;
}) {
  return (
    <Modal titulo={titulo} onClose={onClose}>
      <div className="apilar">
        <p>{mensaje}</p>
        <div className="form-acciones">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className={`btn ${peligro ? 'btn-peligro' : 'btn-primario'}`} onClick={onConfirmar} autoFocus>
            {boton}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function Alerta({ tipo = 'error', children }: { tipo?: 'error' | 'info' | 'aviso'; children: ReactNode }) {
  return (
    <div className={`alerta alerta-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

/**
 * Carga con esqueleto: muestra la forma de lo que va a llegar (filas de tabla o tarjetas) en lugar de un texto suelto.
 * El texto sigue disponible para lectores de pantalla.
 */
export function Cargando({ texto = 'Cargando…', forma = 'lineas' }: { texto?: string; forma?: 'lineas' | 'tabla' | 'tarjetas' }) {
  const piezas = forma === 'tarjetas' ? 4 : forma === 'tabla' ? 6 : 3;
  return (
    <div className={`esqueleto esqueleto-${forma}`} role="status" aria-live="polite">
      <span className="solo-lectores">{texto}</span>
      {Array.from({ length: piezas }, (_, i) => (
        <div key={i} className="esq-pieza" aria-hidden="true" style={{ animationDelay: `${i * 90}ms` }} />
      ))}
    </div>
  );
}

/**
 * Cifra que cuenta desde 0 hasta su valor al aparecer (unos 600 ms, desaceleración fuerte).
 * Con "reducir movimiento" muestra el valor final de inmediato. El texto se escribe directo en el nodo para no re-renderizar por cuadro.
 */
export function Numero({ valor }: { valor: number | null | undefined }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (valor === null || valor === undefined) {
      el.textContent = '—';
      return;
    }
    const entero = Number.isInteger(valor);
    const dar = (n: number) => (entero ? Math.round(n).toLocaleString('es-PE') : n.toLocaleString('es-PE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || valor === 0) {
      el.textContent = dar(valor);
      return;
    }
    el.textContent = dar(0);
    const inicio = performance.now();
    let cuadro = 0;
    const paso = (ahora: number) => {
      const p = Math.min(1, (ahora - inicio) / 600);
      el.textContent = dar(valor * (1 - Math.pow(1 - p, 4)));
      if (p < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => {
      cancelAnimationFrame(cuadro);
      el.textContent = dar(valor);
    };
  }, [valor]);
  return <span ref={ref} />;
}

/** Estado vacío: un icono, el mensaje y, si conviene, la acción que lleva a lo siguiente. */
export function Vacio({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="vacio">
      <span className="vacio-icono" aria-hidden="true">
        <Icono nombre="vacio" tamano={26} />
      </span>
      {children}
      {accion && <div className="vacio-accion">{accion}</div>}
    </div>
  );
}

export function Encabezado({ titulo, subtitulo, acciones }: { titulo: string; subtitulo?: string; acciones?: ReactNode }) {
  return (
    <div className="encabezado">
      <div>
        <h1>{titulo}</h1>
        {subtitulo && <p className="subtitulo">{subtitulo}</p>}
      </div>
      {acciones && <div className="encabezado-acciones">{acciones}</div>}
    </div>
  );
}

export function Paginador({
  page,
  limit,
  total,
  onPage,
}: {
  page: number;
  limit: number;
  total: number;
  onPage: (p: number) => void;
}) {
  const paginas = Math.max(1, Math.ceil(total / limit));
  const desde = total ? (page - 1) * limit + 1 : 0;
  const hasta = Math.min(page * limit, total);
  return (
    <nav className="paginador" aria-label="Paginación">
      <span aria-live="polite">
        {desde}–{hasta} de {total.toLocaleString('es-PE')}
      </span>
      <div>
        <button type="button" className="btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          ‹ Anterior
        </button>
        <span className="paginador-pagina">
          Página {page} de {paginas}
        </span>
        <button type="button" className="btn" disabled={page >= paginas} onClick={() => onPage(page + 1)}>
          Siguiente ›
        </button>
      </div>
    </nav>
  );
}
