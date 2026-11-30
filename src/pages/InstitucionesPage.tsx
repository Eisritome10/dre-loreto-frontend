import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../api';
import { useToast } from '../toast';
import type { Institucion, TipoRemitente } from '../types';
import { Alerta, Campo, Cargando, Encabezado, Form, Vacio } from '../ui';

const TIPO_TEXTO: Record<TipoRemitente, string> = { INSTITUCION: 'Institución educativa', PERSONA: 'Persona' };

/**
 * Catálogo de remitentes: instituciones y personas que envían documentos.
 * Al registrar un documento externo se busca aquí en vez de escribir el nombre a mano.
 */
export default function InstitucionesPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [nuevo, setNuevo] = useState({ tipo: 'INSTITUCION' as TipoRemitente, nombre: '', codigoModular: '', ruc: '', dni: '' });
  const [error, setError] = useState('');

  const { data, isPending, error: errorLista } = useQuery({
    queryKey: ['instituciones-admin', q],
    queryFn: () => api<Institucion[]>('/instituciones', { query: { q, incluirInactivas: 'true' } }),
  });

  const refrescar = () => qc.invalidateQueries({ queryKey: ['instituciones'] }).then(() => qc.invalidateQueries({ queryKey: ['instituciones-admin'] }));

  const crear = useMutation({
    mutationFn: () => api<Institucion>('/instituciones', { method: 'POST', body: nuevo }),
    onSuccess: () => {
      toast.ok('Remitente agregado al catálogo');
      setNuevo({ tipo: 'INSTITUCION', nombre: '', codigoModular: '', ruc: '', dni: '' });
      setError('');
      refrescar();
    },
    onError: (e: Error) => setError(e instanceof ApiError ? e.message : 'No se pudo guardar'),
  });

  const activar = useMutation({
    mutationFn: (x: Institucion) => api(`/instituciones/${x.id}`, { method: 'PATCH', body: { activo: !x.activo } }),
    onSuccess: () => refrescar(),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <>
      <Encabezado titulo="Remitentes" subtitulo="Instituciones educativas y personas que envían documentos. Se usan al registrar un documento externo." />

      <section className="tarjeta" aria-labelledby="t-nuevo-remitente" style={{ marginBottom: '1rem' }}>
        <h2 id="t-nuevo-remitente">Agregar remitente</h2>
        <Form onSubmit={() => crear.mutate()} className="form-rejilla" aria-label="Nuevo remitente">
          {error && <Alerta>{error}</Alerta>}
          <Campo etiqueta="Tipo" obligatorio>
            {(p) => (
              <select {...p} value={nuevo.tipo} onChange={(e) => setNuevo({ ...nuevo, tipo: e.target.value as TipoRemitente })}>
                <option value="INSTITUCION">Institución educativa</option>
                <option value="PERSONA">Persona</option>
              </select>
            )}
          </Campo>
          <Campo etiqueta="Nombre" obligatorio>
            {(p) => <input {...p} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} required minLength={3} />}
          </Campo>
          {nuevo.tipo === 'INSTITUCION' ? (
            <>
              <Campo etiqueta="Código modular" ayuda="7 dígitos. Opcional.">
                {(p) => <input {...p} inputMode="numeric" maxLength={7} value={nuevo.codigoModular} onChange={(e) => setNuevo({ ...nuevo, codigoModular: e.target.value.replace(/\D/g, '') })} />}
              </Campo>
              <Campo etiqueta="RUC" ayuda="11 dígitos. Opcional.">
                {(p) => <input {...p} inputMode="numeric" maxLength={11} value={nuevo.ruc} onChange={(e) => setNuevo({ ...nuevo, ruc: e.target.value.replace(/\D/g, '') })} />}
              </Campo>
            </>
          ) : (
            <Campo etiqueta="DNI" ayuda="8 dígitos. Opcional.">
              {(p) => <input {...p} inputMode="numeric" maxLength={8} value={nuevo.dni} onChange={(e) => setNuevo({ ...nuevo, dni: e.target.value.replace(/\D/g, '') })} />}
            </Campo>
          )}
          <div className="completo form-acciones">
            <button type="submit" className="btn btn-primario" disabled={crear.isPending}>
              Agregar al catálogo
            </button>
          </div>
        </Form>
      </section>

      <div className="tarjeta" style={{ marginBottom: '1rem', maxWidth: '26rem' }}>
        <Campo etiqueta="Buscar" ayuda="Por nombre, código modular, RUC o DNI. No distingue tildes.">
          {(p) => <input {...p} type="search" value={q} onChange={(e) => setQ(e.target.value)} />}
        </Campo>
      </div>

      {isPending && <Cargando forma="tabla" />}
      {errorLista && <Alerta>{errorLista.message}</Alerta>}
      {data && data.length === 0 && (
        <div className="tarjeta">
          <Vacio>
            <strong>No hay remitentes con esos datos.</strong>
            <p>Agréguelos arriba para usarlos al registrar documentos.</p>
          </Vacio>
        </div>
      )}
      {data && data.length > 0 && (
        <div className="tabla-caja">
          <table>
            <caption className="solo-lectores">Remitentes del catálogo</caption>
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Tipo</th>
                <th scope="col">Códigos</th>
                <th scope="col">Estado</th>
                <th scope="col">Acción</th>
              </tr>
            </thead>
            <tbody>
              {data.map((x) => (
                <tr key={x.id}>
                  <td data-label="Nombre">{x.nombre}</td>
                  <td data-label="Tipo">{TIPO_TEXTO[x.tipo]}</td>
                  <td data-label="Códigos">
                    {[x.codigoModular && `Cód. modular ${x.codigoModular}`, x.ruc && `RUC ${x.ruc}`, x.dni && `DNI ${x.dni}`].filter(Boolean).join(' · ') || '—'}
                  </td>
                  <td data-label="Estado">{x.activo ? <span className="badge badge-ok">Activo</span> : <span className="badge">Inactivo</span>}</td>
                  <td data-label="Acción">
                    <button type="button" className="btn btn-chico" onClick={() => activar.mutate(x)} disabled={activar.isPending}>
                      {x.activo ? 'Desactivar' : 'Activar'}
                    </button>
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
