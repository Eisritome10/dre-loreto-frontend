import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { AccionesDerivacion } from '../derivaciones';
import { fecha, nombreCompleto } from '../format';
import type { ItemBandeja } from '../types';
import { Alerta, Cargando, DerivacionBadge, Encabezado, SemaforoBadge, Vacio } from '../ui';

export default function BandejaPage() {
  const { data, isPending, error } = useQuery({ queryKey: ['inbox'], queryFn: () => api<ItemBandeja[]>('/documents/inbox') });

  return (
    <>
      <Encabezado titulo="Mi bandeja" subtitulo="Documentos que le derivaron y siguen pendientes. Los más urgentes aparecen primero." />
      {isPending && <Cargando forma="tabla" />}
      {error && <Alerta>{error.message}</Alerta>}
      {data && data.length === 0 && (
        <div className="tarjeta">
          <Vacio accion={<Link className="btn" to="/documentos">Ver todos los documentos</Link>}>
            <strong>No tiene documentos pendientes.</strong>
            <p>Cuando le deriven uno, aparecerá aquí.</p>
          </Vacio>
        </div>
      )}
      {data && data.length > 0 && (
        <div className="tabla-caja">
          <table>
            <caption className="solo-lectores">Documentos pendientes de atención</caption>
            <thead>
              <tr>
                <th scope="col">Documento</th>
                <th scope="col">Derivado por</th>
                <th scope="col">Plazo</th>
                <th scope="col">Situación</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.id}>
                  <td data-label="Documento">
                    <Link className="enlace-fila" to={`/documentos/${d.documentoId}`}>
                      {d.documento.numeroDocumento ?? `${d.documento.tipoDocumento.nombre} N° ${d.documento.numeroRegistro}`}
                    </Link>
                    <div className="recorte">{d.documento.asunto}</div>
                    {d.documento.prioridad === 'URGENTE' && <span className="badge badge-error">Urgente</span>}
                    {d.indicaciones && <small>Indicación: {d.indicaciones}</small>}
                  </td>
                  <td data-label="Derivado por">
                    {nombreCompleto(d.deUsuario)}
                    <small>{fecha(d.fecha)}</small>
                  </td>
                  <td data-label="Plazo">
                    {fecha(d.fechaLimite)} <SemaforoBadge semaforo={d.semaforo} />
                  </td>
                  <td data-label="Situación">
                    <DerivacionBadge estado={d.estado} />
                  </td>
                  <td data-label="Acciones">
                    <AccionesDerivacion derivacion={d} compacto />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
