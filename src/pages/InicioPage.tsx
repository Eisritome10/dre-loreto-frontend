import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { useAuth } from '../auth';
import { fecha } from '../format';
import type { ItemBandeja, Resumen, ResumenMio } from '../types';
import { Cargando, Encabezado, SemaforoBadge, Numero } from '../ui';

function Contador({ numero, etiqueta, nota, clase, a }: { numero: number; etiqueta: string; nota: string; clase: string; a: string }) {
  return (
    <Link to={a} className={`tarjeta contador-tarjeta ${numero > 0 ? clase : ''}`}>
      <span className="contador-numero"><Numero valor={numero} /></span>
      <span className="contador-etiqueta"> {etiqueta}</span>
      <span className="contador-nota" style={{ display: 'block' }}>
        {nota}
      </span>
    </Link>
  );
}

export default function InicioPage() {
  const { user, tieneRol } = useAuth();
  const verResumen = tieneRol('ADMIN', 'DIRECTOR', 'SECRETARIA');
  const mios = useQuery({ queryKey: ['dashboard', 'mine'], queryFn: () => api<ResumenMio>('/dashboard/mine') });
  const bandeja = useQuery({ queryKey: ['inbox'], queryFn: () => api<ItemBandeja[]>('/documents/inbox') });
  const resumen = useQuery({ queryKey: ['dashboard', 'summary', 'actual'], queryFn: () => api<Resumen>('/dashboard/summary'), enabled: verResumen });

  const m = mios.data;
  const puedeRegistrar = !tieneRol('CONSULTA');

  return (
    <>
      <Encabezado
        titulo={`Hola, ${user?.nombres}`}
        subtitulo="Esto es lo que requiere su atención hoy."
        acciones={
          puedeRegistrar && (
            <Link className="btn btn-primario" to="/documentos/nuevo">
              + Registrar documento
            </Link>
          )
        }
      />

      <div className="apilar">
        {mios.isPending ? (
          <Cargando forma="tarjetas" />
        ) : (
          <section aria-label="Mis pendientes" className="rejilla rejilla-4">
            <Contador numero={m?.porRecibir ?? 0} etiqueta="por recibir" nota="Aún no confirma su recepción" clase="alerta-media" a="/bandeja" />
            <Contador numero={m?.enAtencion ?? 0} etiqueta="en atención" nota="Los recibió y siguen abiertos" clase="alerta-info" a="/bandeja" />
            <Contador numero={m?.porVencer ?? 0} etiqueta="por vencer" nota="Vencen hoy o mañana" clase="alerta-media" a="/bandeja" />
            <Contador numero={m?.vencidas ?? 0} etiqueta="vencidos" nota="Pasó su fecha límite" clase="alerta-fuerte" a="/bandeja" />
          </section>
        )}

        <section className="tarjeta" aria-labelledby="titulo-proximos">
          <h2 id="titulo-proximos">Próximos a atender</h2>
          {bandeja.isPending && <Cargando forma="tarjetas" />}
          {bandeja.data && bandeja.data.length === 0 && <p className="subtitulo">No tiene documentos pendientes.</p>}
          {bandeja.data && bandeja.data.length > 0 && (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.75rem' }}>
              {bandeja.data.slice(0, 5).map((d) => (
                <li key={d.id} style={{ display: 'flex', gap: '0.75rem', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <Link className="enlace-fila" to={`/documentos/${d.documentoId}`}>
                      {d.documento.numeroDocumento ?? `${d.documento.tipoDocumento.nombre} N° ${d.documento.numeroRegistro}`}
                    </Link>
                    <div className="recorte">{d.documento.asunto}</div>
                  </div>
                  <div>
                    {fecha(d.fechaLimite)} <SemaforoBadge semaforo={d.semaforo} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          {bandeja.data && bandeja.data.length > 5 && (
            <p style={{ marginTop: '0.75rem' }}>
              <Link to="/bandeja">Ver los {bandeja.data.length} pendientes</Link>
            </p>
          )}
        </section>

        {verResumen && resumen.data && (
          <section aria-label={`Resumen del año ${resumen.data.anio}`} className="rejilla rejilla-4">
            <div className="tarjeta">
              <span className="contador-numero"><Numero valor={resumen.data.total} /></span>
              <span className="contador-etiqueta"> documentos en {resumen.data.anio}</span>
            </div>
            <div className="tarjeta">
              <span className="contador-numero"><Numero valor={resumen.data.pendientes} /></span>
              <span className="contador-etiqueta"> en trámite</span>
            </div>
            <div className="tarjeta">
              <span className="contador-numero"><Numero valor={resumen.data.tiempoPromedioAtencionDias} /></span>
              <span className="contador-etiqueta"> días de atención promedio</span>
              <span className="contador-nota" style={{ display: 'block' }}>
                Desde que se deriva hasta que se atiende
              </span>
            </div>
            <Link to="/reportes" className="tarjeta contador-tarjeta alerta-info">
              <span className="contador-etiqueta">Ver reportes completos →</span>
            </Link>
          </section>
        )}
      </div>
    </>
  );
}
