import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../api';
import { accionAuditoria, detalleAuditoria, ENTIDAD_TEXTO, fechaHora, nombreCompleto } from '../../format';
import type { AuditItem, Pagina } from '../../types';
import { Alerta, Campo, Cargando, Encabezado, Paginador } from '../../ui';

export default function AuditoriaPage() {
  const [entidad, setEntidad] = useState('');
  const [page, setPage] = useState(1);
  const { data, isPending, error } = useQuery({
    queryKey: ['auditoria', entidad, page],
    queryFn: () => api<Pagina<AuditItem>>('/audit', { query: { entidad, page, limit: 30 } }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <Encabezado titulo="Auditoría" subtitulo="Quién hizo qué y cuándo. Los registros no se pueden modificar." />
      <div className="tarjeta" style={{ marginBottom: '1rem', maxWidth: '18rem' }}>
        <Campo etiqueta="Qué se registró">
          {(p) => (
            <select {...p} value={entidad} onChange={(e) => { setEntidad(e.target.value); setPage(1); }}>
              <option value="">Todo</option>
              <option value="Documento">Documentos</option>
              <option value="Usuario">Usuarios</option>
              <option value="Area">Áreas</option>
              <option value="TipoDocumento">Tipos de documento</option>
              <option value="Feriado">Feriados</option>
              <option value="Institucion">Remitentes</option>
              <option value="Correlativo">Numeración</option>
            </select>
          )}
        </Campo>
      </div>
      {isPending && <Cargando />}
      {error && <Alerta>{error.message}</Alerta>}
      {data && (
        <>
          <div className="tabla-caja">
            <table>
              <caption className="solo-lectores">Registro de auditoría</caption>
              <thead>
                <tr>
                  <th scope="col">Fecha</th>
                  <th scope="col">Persona</th>
                  <th scope="col">Acción</th>
                  <th scope="col">Sobre</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((a) => (
                  <tr key={a.id}>
                    <td data-label="Fecha">{fechaHora(a.fecha)}</td>
                    <td data-label="Persona">
                      {a.usuario ? nombreCompleto(a.usuario) : 'Sistema'}
                      {a.usuario && <small>{a.usuario.email}</small>}
                    </td>
                    <td data-label="Acción">
                      {accionAuditoria(a.accion, a.entidad)}
                      {detalleAuditoria(a.detalle) && <small>{detalleAuditoria(a.detalle)}</small>}
                    </td>
                    <td>
                      {ENTIDAD_TEXTO[a.entidad] ?? a.entidad}
                      {a.entidad === 'Documento' ? (
                        <small>
                          <Link to={`/documentos/${a.entidadId}`}>Ver documento</Link>
                        </small>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Paginador page={data.page} limit={data.limit} total={data.total} onPage={setPage} />
        </>
      )}
    </>
  );
}
