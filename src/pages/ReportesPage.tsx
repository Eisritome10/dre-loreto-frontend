import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, descargar } from '../api';
import { useAreas } from '../catalogos';
import { ESTADO_TEXTO, MESES, ORIGEN_TEXTO } from '../format';
import { useToast } from '../toast';
import type { Resumen } from '../types';
import { Alerta, Campo, Cargando, Encabezado } from '../ui';

function Barras({ titulo, filas }: { titulo: string; filas: { nombre: string; total: number }[] }) {
  const max = Math.max(1, ...filas.map((f) => f.total));
  return (
    <section className="tarjeta" aria-label={titulo}>
      <h2>{titulo}</h2>
      {filas.length === 0 ? (
        <p className="subtitulo">Sin datos para este periodo.</p>
      ) : (
        <div className="barras">
          {filas.map((f) => (
            <div className="barra-fila" key={f.nombre}>
              <span className="barra-nombre" title={f.nombre}>
                {f.nombre}
              </span>
              <div className="barra-pista" aria-hidden="true">
                <div className="barra-relleno" style={{ width: `${(f.total / max) * 100}%` }} />
              </div>
              <strong>{f.total.toLocaleString('es-PE')}</strong>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** Año, o rango de fechas si se elige uno; y la oficina, si se filtra por una. Solo se envían los filtros con valor. */
type Periodo = { anio?: number; desde?: string; hasta?: string; areaId?: string };

export default function ReportesPage() {
  const toast = useToast();
  const areas = useAreas();
  const anioActual = new Date().getFullYear();
  const [anio, setAnio] = useState(anioActual);
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [areaId, setAreaId] = useState('');

  const usaRango = !!(desde || hasta);
  const periodo: Periodo = usaRango ? { desde: desde || undefined, hasta: hasta || undefined } : { anio };
  const filtros: Periodo = { ...periodo, areaId: areaId || undefined };
  const area = areas.data?.find((a) => a.id === areaId);

  const { data, isPending, error } = useQuery({
    queryKey: ['dashboard', 'summary', filtros],
    queryFn: () => api<Resumen>('/dashboard/summary', { query: filtros }),
  });

  async function exportar() {
    try {
      await descargar('/documents/export', filtros, `documentos${area ? `-${area.codigo}` : ''}-${usaRango ? `${desde || 'inicio'}_${hasta || 'hoy'}` : anio}.xlsx`);
      toast.ok('Se descargó el archivo de Excel');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo exportar');
    }
  }

  const maxMes = Math.max(1, ...(data?.porMes.map((m) => m.total) ?? [1]));
  const subtitulo = usaRango
    ? `Indicadores del ${desde || 'inicio'} al ${hasta || 'día de hoy'}${area ? ` · ${area.nombre}` : ''}.`
    : `Indicadores del año ${anio}${area ? ` · ${area.nombre}` : ''}.`;

  return (
    <>
      <Encabezado
        titulo="Reportes"
        subtitulo={subtitulo}
        acciones={
          <button type="button" className="btn" onClick={exportar}>
            Exportar documentos a Excel
          </button>
        }
      />
      <div className="tarjeta filtros" role="search" aria-label="Filtros de reportes" style={{ marginBottom: '1rem' }}>
        <Campo etiqueta="Año" ayuda={usaRango ? 'Se ignora mientras use un rango de fechas.' : undefined}>
          {(p) => (
            <select {...p} value={anio} onChange={(e) => setAnio(Number(e.target.value))} disabled={usaRango}>
              {Array.from({ length: 4 }, (_, i) => anioActual - i).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          )}
        </Campo>
        <Campo etiqueta="Desde">{(p) => <input {...p} type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} />}</Campo>
        <Campo etiqueta="Hasta">{(p) => <input {...p} type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} />}</Campo>
        <Campo etiqueta="Oficina">
          {(p) => (
            <select {...p} value={areaId} onChange={(e) => setAreaId(e.target.value)}>
              <option value="">Todas las oficinas</option>
              {areas.data
                ?.filter((a) => a.activo)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.codigo} · {a.nombre}
                  </option>
                ))}
            </select>
          )}
        </Campo>
        {(usaRango || areaId) && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setDesde('');
              setHasta('');
              setAreaId('');
            }}
          >
            Quitar filtros
          </button>
        )}
      </div>

      {isPending && <Cargando forma="tarjetas" />}
      {error && <Alerta>{error.message}</Alerta>}
      {data && (
        <div className="apilar">
          <section className="rejilla rejilla-4" aria-label="Cifras principales">
            <div className="tarjeta">
              <span className="contador-numero">{data.total.toLocaleString('es-PE')}</span>
              <span className="contador-etiqueta"> documentos</span>
            </div>
            <div className="tarjeta">
              <span className="contador-numero">{data.pendientes.toLocaleString('es-PE')}</span>
              <span className="contador-etiqueta"> en trámite</span>
            </div>
            <div className="tarjeta">
              <span className="contador-numero">{data.tiempoPromedioAtencionDias ?? '—'}</span>
              <span className="contador-etiqueta"> días de atención promedio</span>
            </div>
            <div className="tarjeta">
              <span className="contador-numero">{data.vencidasTotal.toLocaleString('es-PE')}</span>
              <span className="contador-etiqueta"> con plazo vencido</span>
            </div>
          </section>

          <section className="tarjeta" aria-label="Documentos por mes">
            <h2>Documentos por mes</h2>
            <div className="meses" role="img" aria-label={data.porMes.map((m) => `${MESES[m.mes - 1]}: ${m.total}`).join(', ')}>
              {data.porMes.map((m) => (
                <div className="mes" key={m.mes}>
                  <strong>{m.total || ''}</strong>
                  <div className="mes-barra" style={{ height: `${(m.total / maxMes) * 82}%` }} />
                  <span>{MESES[m.mes - 1]}</span>
                </div>
              ))}
            </div>
          </section>

          <div className="rejilla rejilla-2">
            <Barras titulo="Por estado" filas={Object.entries(data.porEstado).map(([k, v]) => ({ nombre: ESTADO_TEXTO[k as keyof typeof ESTADO_TEXTO] ?? k, total: v }))} />
            <Barras titulo="Por origen" filas={Object.entries(data.porOrigen).map(([k, v]) => ({ nombre: ORIGEN_TEXTO[k as keyof typeof ORIGEN_TEXTO] ?? k, total: v }))} />
            <Barras titulo="Por tipo de documento" filas={data.porTipo.map((t) => ({ nombre: t.tipo, total: t.total }))} />
            <Barras titulo="Por área" filas={data.porArea.map((a) => ({ nombre: a.area, total: a.total }))} />
          </div>
          <Barras titulo="Trámites pendientes por responsable" filas={data.pendientesPorResponsable.map((r) => ({ nombre: r.responsable, total: r.total }))} />
          <Barras titulo="Plazo vencido por oficina" filas={data.vencidasPorArea} />
          <Barras titulo="Plazo vencido por responsable" filas={data.vencidasPorPersona} />
        </div>
      )}
    </>
  );
}
