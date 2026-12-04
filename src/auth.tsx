import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, tokenStore } from './api';
import type { Rol, Usuario } from './types';

interface AuthState {
  user: Usuario | null;
  cargando: boolean;
  login: (email: string, password: string) => Promise<Usuario>;
  logout: () => void;
  refrescar: () => Promise<void>;
  /** ¿Puede registrar y derivar documentos? (incluye Mesa de Partes) */
  puedeGestionar: boolean;
  /**
   * ¿Puede derivar este documento a otra oficina? Ya no hay especialistas: la secretaría atiende lo que recibe
   * y solo envía los documentos que registró su propia oficina. Mesa de Partes, la jefatura y el admin reparten.
   */
  puedeDerivar: (doc: { area: { id: string } }) => boolean;
  /** ¿Puede además archivar, armar circuitos y numerar documentos firmados? */
  puedeCerrar: boolean;
  tieneRol: (...roles: Rol[]) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(!!tokenStore.get());

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    qc.clear();
  }, [qc]);

  const refrescar = useCallback(async () => {
    setUser(await api<Usuario>('/auth/me'));
  }, []);

  useEffect(() => {
    if (!tokenStore.get()) return;
    // Al arrancar la app se valida la sesión guardada: es una sincronización con el servidor, no un cambio en cascada
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refrescar()
      .catch(() => tokenStore.clear())
      .finally(() => setCargando(false));
  }, [refrescar]);

  useEffect(() => {
    const alExpirar = () => {
      setUser(null);
      qc.clear();
    };
    window.addEventListener('drel:sesion-expirada', alExpirar);
    return () => window.removeEventListener('drel:sesion-expirada', alExpirar);
  }, [qc]);

  const login = useCallback(async (email: string, password: string) => {
    const r = await api<{ accessToken: string; user: Usuario }>('/auth/login', { method: 'POST', body: { email, password } });
    tokenStore.set(r.accessToken);
    setUser(r.user);
    return r.user;
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      cargando,
      login,
      logout,
      refrescar,
      puedeGestionar: !!user && ['ADMIN', 'SECRETARIA', 'DIRECTOR', 'MESA_PARTES'].includes(user.rol),
      puedeDerivar: (doc) =>
        !!user && (['ADMIN', 'DIRECTOR', 'MESA_PARTES'].includes(user.rol) || (user.rol === 'SECRETARIA' && !!user.areaId && doc.area.id === user.areaId)),
      puedeCerrar: !!user && ['ADMIN', 'SECRETARIA', 'DIRECTOR'].includes(user.rol),
      tieneRol: (...roles) => !!user && roles.includes(user.rol),
    }),
    [user, cargando, login, logout, refrescar],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
