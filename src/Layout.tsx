import { useEffect, useRef, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { useA11y, type Tamano, type Tema } from './a11y';
import { useAuth } from './auth';
import { ROL_TEXTO } from './format';
import { Icono } from './iconos';
import type { ResumenMio } from './types';

function PanelAccesibilidad() {
  const { tema, setTema, tamano, setTamano, sonido, setSonido } = useA11y();
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const cerrar = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent && e.key === 'Escape') setAbierto(false);
      if (e instanceof MouseEvent && caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener('keydown', cerrar);
    document.addEventListener('mousedown', cerrar);
    return () => {
      document.removeEventListener('keydown', cerrar);
      document.removeEventListener('mousedown', cerrar);
    };
  }, [abierto]);

  const segmento = <T extends string>(nombre: string, valor: T, set: (v: T) => void, opciones: [T, string][]) => (
    <div className="segmentos">
      {opciones.map(([v, texto]) => (
        <label key={v}>
          <input type="radio" name={nombre} value={v} checked={valor === v} onChange={() => set(v)} />
          <span>{texto}</span>
        </label>
      ))}
    </div>
  );

  return (
    <div className="a11y" ref={caja}>
      <button type="button" className="btn" aria-label="Accesibilidad" aria-expanded={abierto} aria-controls="panel-a11y" onClick={() => setAbierto((a) => !a)}>
        <span aria-hidden="true">Aa</span>
        <span className="oculto-movil" aria-hidden="true">Accesibilidad</span>
      </button>
      {abierto && (
        <div className="a11y-panel" id="panel-a11y" role="group" aria-label="Opciones de accesibilidad">
          <fieldset>
            <legend>Apariencia</legend>
            {segmento<Tema>('tema', tema, setTema, [['claro', 'Claro'], ['oscuro', 'Oscuro'], ['contraste', 'Alto contraste']])}
          </fieldset>
          <fieldset>
            <legend>Tamaño de letra</legend>
            {segmento<Tamano>('tamano', tamano, setTamano, [['normal', 'Normal'], ['grande', 'Grande'], ['muygrande', 'Muy grande']])}
          </fieldset>
          <label className="check">
            <input type="checkbox" checked={sonido} onChange={(e) => setSonido(e.target.checked)} />
            Tono al guardar o al ocurrir un error
          </label>
          <p className="sugerencia">
            Atajos: <kbd>/</kbd> busca, <kbd>Alt</kbd>+<kbd>N</kbd> registra un documento, <kbd>Alt</kbd>+<kbd>B</kbd> abre la bandeja, <kbd>Alt</kbd>+<kbd>D</kbd> los documentos, <kbd>Enter</kbd> pasa al siguiente campo, <kbd>Ctrl</kbd>+<kbd>Enter</kbd> guarda.
          </p>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user, logout, tieneRol, puedeGestionar } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const principal = useRef<HTMLElement>(null);

  const { data: mios } = useQuery({ queryKey: ['dashboard', 'mine'], queryFn: () => api<ResumenMio>('/dashboard/mine'), refetchInterval: 60_000 });
  const pendientes = (mios?.porRecibir ?? 0) + (mios?.enAtencion ?? 0);

  // Al cambiar de pantalla el foco vuelve al contenido y se anuncia el cambio a lectores de pantalla
  useEffect(() => {
    principal.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    // En el menú horizontal, el enlace de la pantalla actual queda a la vista
    document.querySelector('.menu a[aria-current="page"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [pathname]);

  useEffect(() => {
    const atajo = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const escribiendo = ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable;
      if (e.key === '/' && !escribiendo) {
        const campo = document.querySelector<HTMLInputElement>('[data-busqueda]');
        if (campo) {
          e.preventDefault();
          campo.focus();
        }
      }
      if (e.altKey && e.key.toLowerCase() === 'n' && puedeGestionar) {
        e.preventDefault();
        navigate('/documentos/nuevo');
      }
      if (e.altKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        navigate('/bandeja');
      }
      if (e.altKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        navigate('/documentos');
      }
    };
    document.addEventListener('keydown', atajo);
    return () => document.removeEventListener('keydown', atajo);
  }, [navigate, puedeGestionar]);

  if (user?.debeCambiarPassword) return <Navigate to="/cambiar-password" replace />;

  const puedeRegistrar = !tieneRol('CONSULTA');

  return (
    <div className="app">
      <a className="salto" href="#contenido">
        Saltar al contenido
      </a>
      <aside className="lateral">
        <NavLink to="/" className="marca" aria-label="DRE Loreto, ir al inicio">
          <img src="/logo-drel.jpeg" alt="" />
          <div>
            <strong>Trámite Documentario</strong>
            <span>DRE Loreto</span>
          </div>
        </NavLink>
        <nav className="menu" aria-label="Principal">
          <NavLink to="/" end>
            <Icono nombre="inicio" />
            Inicio
          </NavLink>
          <NavLink to="/bandeja" title="Atajo: Alt + B" aria-keyshortcuts="Alt+B">
            <Icono nombre="bandeja" />
            Mi bandeja
            {pendientes > 0 && (
              <span className="contador" aria-label={`${pendientes} pendientes`}>
                {pendientes}
              </span>
            )}
          </NavLink>
          <NavLink to="/documentos" end title="Atajo: Alt + D" aria-keyshortcuts="Alt+D">
            <Icono nombre="documentos" />
            Documentos
          </NavLink>
          {puedeRegistrar && (
            <NavLink to="/documentos/nuevo" title="Atajo: Alt + N" aria-keyshortcuts="Alt+N">
              <Icono nombre="registrar" />
              Registrar documento
            </NavLink>
          )}
          {tieneRol('ADMIN', 'SECRETARIA', 'DIRECTOR', 'MESA_PARTES') && (
            <>
              <span className="menu-titulo">Gestión</span>
              <NavLink to="/instituciones">
                <Icono nombre="remitentes" />
                Remitentes
              </NavLink>
              {tieneRol('ADMIN', 'SECRETARIA', 'DIRECTOR') && (
                <NavLink to="/reportes">
                  <Icono nombre="reportes" />
                  Reportes
                </NavLink>
              )}
            </>
          )}
          {tieneRol('ADMIN', 'DIRECTOR') && (
            <>
              <span className="menu-titulo">Administración</span>
              {tieneRol('ADMIN') && (
                <>
                  <NavLink to="/admin/usuarios">
                    <Icono nombre="usuarios" />
                    Usuarios
                  </NavLink>
                  <NavLink to="/admin/areas">
                    <Icono nombre="areas" />
                    Áreas
                  </NavLink>
                  <NavLink to="/admin/tipos">
                    <Icono nombre="tipos" />
                    Tipos de documento
                  </NavLink>
                  <NavLink to="/admin/numeracion">
                    <Icono nombre="numeracion" />
                    Numeración
                  </NavLink>
                  <NavLink to="/admin/feriados">
                    <Icono nombre="feriados" />
                    Feriados
                  </NavLink>
                </>
              )}
              <NavLink to="/admin/auditoria">
                <Icono nombre="auditoria" />
                Auditoría
              </NavLink>
            </>
          )}
          <div className="menu-pie">
            <NavLink to="/ayuda">
              <Icono nombre="ayuda" />
              Ayuda
            </NavLink>
            <a href="/consulta" target="_blank" rel="noreferrer">
              <Icono nombre="consulta" />
              Consulta pública <span className="solo-lectores">(se abre en otra pestaña)</span>
            </a>
          </div>
        </nav>
      </aside>

      <div className="principal">
        <header className="barra">
          <PanelAccesibilidad />
          <div className="barra-usuario">
            <div>
              <strong>
                {user?.nombres} {user?.apellidos}
              </strong>
              <small>
                {user && ROL_TEXTO[user.rol]}
                {user?.area ? ` · ${user.area.codigo}` : ''}
              </small>
            </div>
            <button type="button" className="btn" onClick={logout}>
              Salir
            </button>
          </div>
        </header>
        <main id="contenido" className="contenido" tabIndex={-1} ref={principal} style={{ outline: 'none' }}>
          <Outlet />
        </main>
        <footer className="pie">Dirección Regional de Educación de Loreto · Proyecto RSO de transformación digital inclusiva</footer>
      </div>
    </div>
  );
}
