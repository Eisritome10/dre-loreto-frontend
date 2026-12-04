import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, descargar } from '../api';
import { useAuth } from '../auth';
import { ModalDerivar } from '../derivaciones';
import { useAreas, useTipos } from '../catalogos';
import { ESTADO_TEXTO, expediente, fecha, nombreCompleto, ORIGEN_TEXTO } from '../format';
import { Icono } from '../iconos';
import { useToast } from '../toast';
import type { Documento, Pagina } from '../types';
import { Alerta, Campo, Cargando, Encabezado, EstadoBadge, Paginador, Vacio } from '../ui';

const FILTROS = ['q', 'estado', 'origen', 'tipoDocumentoId', 'areaId', 'anio', 'desde', 'hasta'] as const;

export default function DocumentosPage() {
  const { tieneRol, puedeGestionar, puedeDerivar } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tipos = useTipos();
  const areas = useAreas();
  const verAreas = tieneRol('ADMIN', 'DIRECTOR');
  // Selección para derivar varios documentos a la vez (solo los recién registrados)
  const [seleccion, setSeleccion] = useState<Set<string>>(new Set());
  const [derivando, setDerivando] = useState(false);

  const filtros = Object.fromEntries(FILTROS.map((f) => [f, params.get(f) ?? '']));
  const page = Number(params.get('page') ?? 1);

  // La búsqueda por texto espera a que termine de escribir
  const [q, setQ] = useState(filtros.q);
  useEffect(() => {
    const t = setTimeout(() => {
      if (q !== filtros.q) cambiar({ q });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  function cambiar(cambios: Record<string, string>) {
    const n = new URLSearchParams(params);
    Object.entries(cambios).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    if (!('page' in cambios)) n.delete('page');
    setParams(n, { replace: true });
  }

  const consulta = { ...filtros, page, limit: 20 };
  const { data, isPending, isFetching, error } = useQuery({
    queryKey: ['documentos', consulta],
    queryFn: () => api<Pagina<Documento>>('/documents', { query: consulta }),
    placeholderData: keepPreviousData,
  });

  const elegibles = data?.items.filter((d) => d.estado === 'REGISTRADO' && puedeDerivar(d)) ?? [];
  const todosMarcados = elegibles.length > 0 && elegibles.every((d) => seleccion.has(d.id));
  function alternar(id: string) {
    setSeleccion((x) => {
      const n = new Set(x);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }
  function marcarTodos() {
    setSeleccion((x) => {
      const n = new Set(x);
      for (const d of elegibles) {
        if (todosMarcados) n.delete(d.id);
        else n.add(d.id);
      }
      return n;
    });
  }

  async function exportar() {
    try {
      await descargar('/documents/export', filtros, 'documentos-drel.xlsx');
      toast.ok('Se descargó el archivo de Excel');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo exportar');
    }
  }

  const hayFiltros = FILTROS.some((f) => filtros[f]);

  return (
    <>
      <Encabezado
        titulo="Documentos"
        subtitulo="Busque por asunto, remitente, número de documento, expediente o N° de registro. No distingue tildes."
        acciones={
          <>
            <button type="button" className="btn" onClick={exportar}>
              Exportar a Excel
            </button>
            {!tieneRol('CONSULTA') && (
              <Link to="/documentos/nuevo" className="btn btn-primario">
                <Icono nombre="registrar" tamano={16} />
                Registrar documento
              </Link>
            )}
          </>
        }
      />

      <div className="tarjeta" role="search" aria-label="Filtros de documentos" style={{ marginBottom: '1rem' }}>
        <div className="filtros">
          <Campo etiqueta="Buscar" className="amplio" ayuda={matchMedia('(pointer: fine)').matches ? 'Pulse / para ir a este campo' : undefined}>
            {(p) => <input {...p} data-busqueda type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Asunto, remitente, N° de expediente…" />}
          </Campo>
          <Campo etiqueta="Estado">
            {(p) => (
              <select {...p} value={filtros.estado} onChange={(e) => cambiar({ estado: e.target.value })}>
                <option value="">Todos</option>
                {Object.entries(ESTADO_TEXTO).map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            )}
          </Campo>
          <Campo etiqueta="Origen">
            {(p) => (
              <select {...p} value={filtros.origen} onChange={(e) => cambiar({ origen: e.target.value })}>
                <option value="">Todos</option>
                {Object.entries(ORIGEN_TEXTO).map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            )}
          </Campo>
          <Campo etiqueta="Tipo de documento">
            {(p) => (
              <select {...p} value={filtros.tipoDocumentoId} onChange={(e) => cambiar({ tipoDocumentoId: e.target.value })}>
                <option value="">Todos</option>
                {tipos.data?.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            )}
          </Campo>
          {verAreas && (
            <Campo etiqueta="Área">
              {(p) => (
                <select {...p} value={filtros.areaId} onChange={(e) => cambiar({ areaId: e.target.value })}>
                  <option value="">Todas</option>
                  {areas.data?.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.codigo}
                    </option>
                  ))}
                </select>
              )}
            </Campo>
          )}
          <Campo etiqueta="Desde">{(p) => <input {...p} type="date" value={filtros.desde} onChange={(e) => cambiar({ desde: e.target.value })} />}</Campo>
          <Campo etiqueta="Hasta">{(p) => <input {...p} type="date" value={filtros.hasta} onChange={(e) => cambiar({ hasta: e.target.value })} />}</Campo>
          {hayFiltros && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setQ('');
                setParams({}, { replace: true });
              }}
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {puedeGestionar && seleccion.size > 0 && (
        <div className="barra-seleccion" role="region" aria-label="Documentos seleccionados">
          <span>
            <strong>{seleccion.size}</strong> {seleccion.size === 1 ? 'documento seleccionado' : 'documentos seleccionados'}
          </span>
          <span className="fila-botones">
            <button type="button" className="btn" onClick={() => setSeleccion(new Set())}>
              Quitar selección
            </button>
            <button type="button" className="btn btn-primario" onClick={() => setDerivando(true)}>
              <Icono nombre="derivar" tamano={16} />
              Derivar seleccionados
            </button>
          </span>
        </div>
      )}
      {error && <Alerta>{error.message}</Alerta>}
      {isPending && <Cargando forma="tabla" />}
      {data && (
        <div style={{ opacity: isFetching ? 0.6 : 1 }} aria-busy={isFetching}>
          {data.items.length === 0 ? (
            <div className="tarjeta">
              <Vacio
                accion={
                  hayFiltros ? (
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setQ('');
                        setParams({}, { replace: true });
                      }}
                    >
                      Limpiar filtros
                    </button>
                  ) : !tieneRol('CONSULTA') ? (
                    <Link to="/documentos/nuevo" className="btn btn-primario">
                      Registrar documento
                    </Link>
                  ) : undefined
                }
              >
                <strong>No hay documentos con esos datos.</strong>
                <p>Pruebe con menos filtros o revise la escritura.</p>
              </Vacio>
            </div>
          ) : (
            <div className="tabla-caja">
              <table>
                <caption className="solo-lectores">Lista de documentos</caption>
                <thead>
                  <tr>
                    {puedeGestionar && (
                      <th scope="col">
                        <input type="checkbox" aria-label="Seleccionar todos los recién registrados de esta página" checked={todosMarcados} disabled={elegibles.length === 0} onChange={marcarTodos} />
                      </th>
                    )}
                    <th scope="col">N°</th>
                    <th scope="col">Ingreso</th>
                    <th scope="col">Documento</th>
                    <th scope="col">Remitente / destinatario</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Ubicación actual</th>
                    <th scope="col">Responsable</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((d) => (
                    <tr key={d.id}>
                      {puedeGestionar && (
                        <td data-label="Seleccionar">
                          {d.estado === 'REGISTRADO' && puedeDerivar(d) ? (
                            <input type="checkbox" aria-label={`Seleccionar ${d.numeroDocumento ?? `documento ${d.numeroRegistro}`}`} checked={seleccion.has(d.id)} onChange={() => alternar(d.id)} />
                          ) : null}
                        </td>
                      )}
                      <td className="num" data-label="N°">
                        {d.numeroRegistro}
                        <small>{d.area.codigo}</small>
                      </td>
                      <td data-label="Ingreso">
                        {fecha(d.fechaIngreso)}
                        <small>{ORIGEN_TEXTO[d.origen]}</small>
                      </td>
                      <td data-label="Documento" style={{ maxWidth: '28rem' }}>
                        <Link className="enlace-fila" to={`/documentos/${d.id}`}>
                          {d.numeroDocumento ?? d.tipoDocumento.nombre}
                        </Link>
                        <div className="recorte">{d.asunto}</div>
                        {d.numeroExpediente && <small>EXP. {expediente(d.numeroExpediente, d.anio)}</small>}
                      </td>
                      <td data-label="Remitente / destinatario">{d.origen === 'EMITIDO' ? d.destinatario : d.remitente}</td>
                      <td data-label="Estado">
                        <EstadoBadge estado={d.estado} />
                        {d.entregadoEn ? (
                          <span className="badge badge-ok" style={{ marginTop: '0.25rem' }}>✓ Entregado</span>
                        ) : (
                          d.listoParaRecoger && <span className="badge badge-ok" style={{ marginTop: '0.25rem' }}>✓ Listo para recoger</span>
                        )}
                      </td>
                      <td data-label="Ubicación actual">
                        {d.ubicacionActual ? (
                          <>
                            <span className="principal-texto">{d.ubicacionActual.area}</span>
                            <small>{d.ubicacionActual.persona ?? d.ubicacionActual.situacion}</small>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td data-label="Responsable">{d.responsable ? nombreCompleto(d.responsable) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Paginador page={data.page} limit={data.limit} total={data.total} onPage={(p) => cambiar({ page: String(p) })} />
        </div>
      )}
      {derivando && <ModalDerivar ids={[...seleccion]} onClose={() => setDerivando(false)} onListo={() => setSeleccion(new Set())} />}
    </>
  );
}
