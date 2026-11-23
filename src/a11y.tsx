import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export type Tema = 'claro' | 'oscuro' | 'contraste';
export type Tamano = 'normal' | 'grande' | 'muygrande';

interface Preferencias {
  tema: Tema;
  tamano: Tamano;
  sonido: boolean;
}

interface A11yState extends Preferencias {
  setTema: (t: Tema) => void;
  setTamano: (t: Tamano) => void;
  setSonido: (s: boolean) => void;
  /** Tono corto de confirmación o de error (solo si el usuario activó el sonido). */
  tono: (tipo: 'ok' | 'error') => void;
}

const KEY = 'drel.a11y';
const A11yContext = createContext<A11yState | null>(null);

function leer(): Preferencias {
  const base: Preferencias = {
    tema: matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro',
    tamano: 'normal',
    sonido: false,
  };
  try {
    return { ...base, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return base;
  }
}

export function A11yProvider({ children }: { children: ReactNode }) {
  const [pref, setPref] = useState<Preferencias>(leer);
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = pref.tema;
    document.documentElement.dataset.size = pref.tamano;
    try {
      localStorage.setItem(KEY, JSON.stringify(pref));
    } catch {
      /* noop */
    }
  }, [pref]);

  const tono = useCallback(
    (tipo: 'ok' | 'error') => {
      if (!pref.sonido) return;
      try {
        audio.current ??= new AudioContext();
        const ctx = audio.current;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = tipo === 'ok' ? 880 : 220;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (tipo === 'ok' ? 0.18 : 0.35));
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      } catch {
        /* el navegador puede bloquear el audio: no es crítico */
      }
    },
    [pref.sonido],
  );

  const value = useMemo<A11yState>(
    () => ({
      ...pref,
      setTema: (tema) => setPref((p) => ({ ...p, tema })),
      setTamano: (tamano) => setPref((p) => ({ ...p, tamano })),
      setSonido: (sonido) => setPref((p) => ({ ...p, sonido })),
      tono,
    }),
    [pref, tono],
  );

  return <A11yContext.Provider value={value}>{children}</A11yContext.Provider>;
}

export function useA11y() {
  const ctx = useContext(A11yContext);
  if (!ctx) throw new Error('useA11y debe usarse dentro de A11yProvider');
  return ctx;
}
