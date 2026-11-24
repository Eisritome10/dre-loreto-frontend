import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { useAuth } from '../auth';
import { useAreas, useUsuariosOpciones } from '../catalogos';
import { AccionesDerivacion, useRefrescarTramites } from '../derivaciones';
import { ACCION_TEXTO, fecha, fechaHora, nombreCompleto, ORIGEN_TEXTO } from '../format';
import { useToast } from '../toast';
import type { DocumentoDetalle, Prioridad } from '../types';
import Adjuntos from './detalle/Adjuntos';
import ModalCircuito from './detalle/ModalCircuito';
import { Alerta, Campo, Cargando, DerivacionBadge, Encabezado, EstadoBadge, Form, Modal, SemaforoBadge } from '../ui';

function Dato({ titulo, valor, completo }: { titulo: string; valor?: string | null; completo?: boolean }) {
  return (
    <div className={completo ? 'completo' : undefined}>
      <dt>{titulo}</dt>
      <dd>{valor || '—'}</dd>
    </div>
  );
}

function ModalDerivar({ id, onClose }: { id: string; onClose: () => void }) {
  const toast = useToast();
  const refrescar = useRefrescarTramites();
  const usuarios = useUsuariosOpciones();
  const areas = useAreas();
  const [aUsuarioId, setUsuario] = useState('');
  const [aAreaId, setArea] = useState('');
  const [indicaciones, setIndicaciones] = useState('');
  const [dispuestoPor, setDispuestoPor] = useState('');
  const [oficioReferencia, setOficio] = useState('');
  const [plazoDias, setPlazo] = useState(3);
  const [error, setError] = useState('');

  const derivar = useMutation({
    mutationFn: () => api(`/documents/${id}/derive`, { method: 'POST', body: { aUsuarioId: aUsuarioId || undefined, aAreaId: aAreaId || undefined, indicaciones: indicaciones || undefined, dispuestoPor: dispuestoPor || undefined, oficioReferencia: oficioReferencia || undefined, plazoDias } }),
    onSuccess: () => {
      toast.ok('Documento derivado');
      refrescar();
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });

  return (
    <Modal titulo="Derivar documento" onClose={onClose}>
      <Form onSubmit={() => (aUsuarioId || aAreaId ? derivar.mutate() : setError('Elija a quién se deriva'))} className="apilar">
        {error && <Alerta>{error}</Alerta>}
        <Campo etiqueta="Especialista o responsable" ayuda="Elija una persona, un área, o ambas.">
          {(p) => (
            <select {...p} autoFocus value={aUsuarioId} onChange={(e) => setUsuario(e.target.value)}>
              <option value="">Sin persona específica</option>
              {usuarios.data?.filter((u) => u.rol !== 'CONSULTA').map((u) => (
                <option key={u.id} value={u.id}>
                  {nombreCompleto(u)}
                </option>
              ))}
            </select>
          )}
        </Campo>
        <Campo etiqueta="Área">
          {(p) => (
            <select {...p} value={aAreaId} onChange={(e) => setArea(e.target.value)}>
              <option value="">Área de la persona elegida</option>
              {areas.data?.filter((a) => a.activo).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.codigo} · {a.nombre}
                </option>
              ))}
            </select>
          )}
        </Campo>
        <Campo etiqueta="Plazo para atender (días)" ayuda="Define el semáforo: vence en esa fecha.">
          {(p) => <input {...p} type="number" min={0} max={60} value={plazoDias} onChange={(e) => setPlazo(Number(e.target.value))} />}
        </Campo>
        <div className="form-rejilla">
          <Campo etiqueta="Dispuesto por (jefatura)" ayuda="Quien dio el proveído, si corresponde.">
            {(p) => <input {...p} value={dispuestoPor} onChange={(e) => setDispuestoPor(e.target.value)} />}
          </Campo>
          <Campo etiqueta="Oficio de derivación" ayuda="Opcional. Si la derivación se formaliza con un oficio.">
            {(p) => <input {...p} value={oficioReferencia} onChange={(e) => setOficio(e.target.value)} />}
          </Campo>
        </div>
        <Campo etiqueta="Indicaciones (proveído)">
          {(p) => <textarea {...p} value={indicaciones} onChange={(e) => setIndicaciones(e.target.value)} placeholder="Ej.: Atender y proyectar respuesta" />}
        </Campo>
        <div className="form-acciones">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={derivar.isPending}>
            Derivar
          </button>
        </div>
      </Form>
    </Modal>
  );
}

function ModalAnular({ id, onClose }: { id: string; onClose: () => void }) {
  const toast = useToast();
  const refrescar = useRefrescarTramites();
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const anular = useMutation({
    mutationFn: () => api(`/documents/${id}/annul`, { method: 'POST', body: { motivo } }),
    onSuccess: () => {
      toast.ok('Documento anulado. Su número queda registrado y no se reutiliza.');
      refrescar();
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });
  return (
    <Modal titulo="Anular documento" onClose={onClose}>
      <Form onSubmit={() => anular.mutate()} className="apilar">
        <Alerta tipo="aviso">El número del documento no se reutiliza: queda registrado como anulado para mantener la serie sin huecos sin explicación.</Alerta>
        {error && <Alerta>{error}</Alerta>}
        <Campo etiqueta="Motivo de la anulación" obligatorio>
          {(p) => <textarea {...p} autoFocus value={motivo} onChange={(e) => setMotivo(e.target.value)} required minLength={5} />}
        </Campo>
        <div className="form-acciones">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-peligro" disabled={anular.isPending}>
            Anular documento
          </button>
        </div>
      </Form>
    </Modal>
  );
}

function ModalEditar({ doc, onClose }: { doc: DocumentoDetalle; onClose: () => void }) {
  const toast = useToast();
  const refrescar = useRefrescarTramites();
  const [f, setF] = useState({
    numeroDocumento: doc.numeroDocumento ?? '',
    remitente: doc.remitente ?? '',
    destinatario: doc.destinatario ?? '',
    asunto: doc.asunto,
    referencia: doc.referencia ?? '',
    registroExterno: doc.registroExterno ?? '',
    numeroExpediente: doc.numeroExpediente ?? '',
    proveido: doc.proveido ?? '',
    observacion: doc.observacion ?? '',
    correoContacto: doc.correoContacto ?? '',
    telefonoContacto: doc.telefonoContacto ?? '',
    prioridad: doc.prioridad as Prioridad,
  });
  const [error, setError] = useState('');
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const guardar = useMutation({
    mutationFn: () => {
      const { correoContacto, telefonoContacto, ...resto } = f;
      return api(`/documents/${doc.id}`, { method: 'PATCH', body: doc.origen === 'EXTERNO' ? { ...resto, correoContacto: correoContacto || undefined, telefonoContacto: telefonoContacto || undefined } : resto });
    },
    onSuccess: () => {
      toast.ok('Cambios guardados');
      refrescar();
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });
  return (
    <Modal titulo="Modificar datos" onClose={onClose} ancho={720}>
      <Form onSubmit={() => guardar.mutate()} className="apilar">
        {error && <Alerta>{error}</Alerta>}
        <div className="form-rejilla">
          <Campo etiqueta="N° del documento">{(p) => <input {...p} value={f.numeroDocumento} onChange={(e) => set('numeroDocumento', e.target.value)} />}</Campo>
          <Campo etiqueta="Prioridad">
            {(p) => (
              <select {...p} value={f.prioridad} onChange={(e) => set('prioridad', e.target.value)}>
                <option value="NORMAL">Normal</option>
                <option value="URGENTE">Urgente</option>
              </select>
            )}
          </Campo>
          <Campo etiqueta="Remitente" className="completo">{(p) => <input {...p} value={f.remitente} onChange={(e) => set('remitente', e.target.value)} />}</Campo>
          <Campo etiqueta="Destinatario" className="completo">{(p) => <input {...p} value={f.destinatario} onChange={(e) => set('destinatario', e.target.value)} />}</Campo>
          <Campo etiqueta="Asunto" className="completo">{(p) => <textarea {...p} value={f.asunto} onChange={(e) => set('asunto', e.target.value)} required minLength={3} />}</Campo>
          <Campo etiqueta="Referencia">{(p) => <input {...p} value={f.referencia} onChange={(e) => set('referencia', e.target.value)} />}</Campo>
          <Campo etiqueta="N° de expediente (EXP.)">{(p) => <input {...p} value={f.numeroExpediente} onChange={(e) => set('numeroExpediente', e.target.value)} />}</Campo>
          <Campo etiqueta="N° de registro (REG.)">{(p) => <input {...p} value={f.registroExterno} onChange={(e) => set('registroExterno', e.target.value)} />}</Campo>
          {doc.origen === 'EXTERNO' && (
            <>
              <Campo etiqueta="Correo de contacto">{(p) => <input {...p} type="email" value={f.correoContacto} onChange={(e) => set('correoContacto', e.target.value)} />}</Campo>
              <Campo etiqueta="Celular de contacto">{(p) => <input {...p} type="tel" value={f.telefonoContacto} onChange={(e) => set('telefonoContacto', e.target.value)} />}</Campo>
            </>
          )}
          <Campo etiqueta="Proveído" className="completo">{(p) => <input {...p} value={f.proveido} onChange={(e) => set('proveido', e.target.value)} />}</Campo>
          <Campo etiqueta="Observación" className="completo">{(p) => <textarea {...p} value={f.observacion} onChange={(e) => set('observacion', e.target.value)} />}</Campo>
        </div>
        <p className="sugerencia">Cada cambio queda en el historial con el valor anterior.</p>
        <div className="form-acciones">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={guardar.isPending}>
            Guardar cambios
          </button>
        </div>
      </Form>
    </Modal>
  );
}

export default function DetalleDocumentoPage() {
  const { id = '' } = useParams();
  const { tieneRol, puedeGestionar, puedeCerrar, user } = useAuth();
  const toast = useToast();
  const refrescar = useRefrescarTramites();
  const [modal, setModal] = useState<'derivar' | 'anular' | 'editar' | 'circuito' | null>(null);

  const { data: doc, isPending, error } = useQuery({ queryKey: ['documento', id], queryFn: () => api<DocumentoDetalle>(`/documents/${id}`) });

  const listo = useMutation({
    mutationFn: (valor: boolean) => api(`/documents/${id}/ready`, { method: 'POST', body: { listo: valor } }),
    onSuccess: (_r, valor) => {
      toast.ok(valor ? (doc?.correoContacto ? 'Marcado como listo. Se avisó al usuario por correo.' : 'Marcado como listo para recoger.') : 'Se quitó la marca de listo para recoger');
      refrescar();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const numerar = useMutation({
    mutationFn: () => api<DocumentoDetalle>(`/documents/${id}/number`, { method: 'POST' }),
    onSuccess: (d) => {
      toast.ok(`Número asignado: ${d.numeroDocumento}`);
      refrescar();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const archivar = useMutation({
    mutationFn: () => api(`/documents/${id}/archive`, { method: 'POST' }),
    onSuccess: () => {
      toast.ok('Documento archivado');
      refrescar();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isPending) return <Cargando />;
  if (error) return <Alerta>{error.message}</Alerta>;
  if (!doc) return null;

  const cerrado = doc.estado === 'ANULADO' || doc.estado === 'ARCHIVADO';
  const puedeDerivar = !cerrado && (puedeGestionar || (tieneRol('ESPECIALISTA') && doc.responsable?.id === user?.id));
  const puedeEditar = doc.estado !== 'ANULADO' && !tieneRol('CONSULTA');
  const puedeArchivar = puedeCerrar && (doc.estado === 'ATENDIDO' || doc.estado === 'REGISTRADO');
  const puedeAnular = puedeGestionar && doc.estado !== 'ANULADO';
  const puedeMarcarListo = puedeGestionar && doc.estado !== 'ANULADO';
  const enTramite = doc.derivaciones.some((d) => ['PENDIENTE', 'RECIBIDA', 'EN_ESPERA'].includes(d.estado));
  const puedeCircuito = puedeCerrar && !cerrado && !enTramite;
  const puedeNumerar = puedeCerrar && doc.pendienteNumeracion && !enTramite;

  return (
    <>
      <p style={{ marginBottom: '0.5rem' }}>
        <Link to="/documentos">‹ Volver a documentos</Link>
      </p>
      <Encabezado
        titulo={doc.numeroDocumento ?? `${doc.tipoDocumento.nombre} N° ${doc.numeroRegistro}`}
        subtitulo={`Registro N° ${doc.numeroRegistro} de ${doc.anio} · ${doc.area.codigo} · ${ORIGEN_TEXTO[doc.origen]}`}
        acciones={
          <>
            {puedeDerivar && (
              <button type="button" className="btn btn-primario" onClick={() => setModal('derivar')}>
                Derivar
              </button>
            )}
            {puedeNumerar && (
              <button type="button" className="btn btn-primario" onClick={() => numerar.mutate()} disabled={numerar.isPending}>
                Firmada: asignar número
              </button>
            )}
            {puedeCircuito && (
              <button type="button" className="btn" onClick={() => setModal('circuito')}>
                Circuito de vistos buenos
              </button>
            )}
            {puedeMarcarListo && (
              <button type="button" className="btn" onClick={() => listo.mutate(!doc.listoParaRecoger)} disabled={listo.isPending}>
                {doc.listoParaRecoger ? 'Quitar "listo para recoger"' : 'Marcar listo para recoger'}
              </button>
            )}
            {doc.codigoSeguimiento && (
              <Link className="btn" to={`/documentos/${doc.id}/cargo`}>
                Cargo de recepción
              </Link>
            )}
            {puedeEditar && (
              <button type="button" className="btn" onClick={() => setModal('editar')}>
                Modificar
              </button>
            )}
            {puedeArchivar && (
              <button type="button" className="btn" onClick={() => archivar.mutate()} disabled={archivar.isPending}>
                Archivar
              </button>
            )}
            {puedeAnular && (
              <button type="button" className="btn btn-peligro" onClick={() => setModal('anular')}>
                Anular
              </button>
            )}
          </>
        }
      />

      <div className="apilar">
        {doc.estado === 'ANULADO' && <Alerta>Documento anulado. Motivo: {doc.anuladoMotivo}</Alerta>}

        <section className="tarjeta" aria-labelledby="t-datos">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            <h2 id="t-datos">Datos del documento</h2>
            <div className="fila-botones">
              <EstadoBadge estado={doc.estado} />
              {doc.listoParaRecoger && <span className="badge badge-ok">✓ Listo para recoger</span>}
              {doc.prioridad === 'URGENTE' && <span className="badge badge-error">Urgente</span>}
            </div>
          </div>
          <dl className="datos">
            <Dato titulo="Tipo" valor={doc.tipoDocumento.nombre} />
            <Dato titulo="N° del documento" valor={doc.numeroDocumento ?? (doc.pendienteNumeracion ? 'Pendiente: se asigna cuando esté firmado' : null)} />
            <Dato titulo="Fecha de ingreso" valor={fecha(doc.fechaIngreso)} />
            {doc.fechaMesaPartes && <Dato titulo="Recibido en Mesa de Partes" valor={fecha(doc.fechaMesaPartes)} />}
            <Dato titulo="Dónde está ahora" valor={`${doc.ubicacionActual.area}${doc.ubicacionActual.persona ? ` · ${doc.ubicacionActual.persona}` : ''} (${doc.ubicacionActual.situacion})`} />
            <Dato titulo="Carpeta física" valor={doc.carpetaFisica} />
            <Dato titulo="Remitente" valor={doc.remitente} />
            <Dato titulo="Destinatario" valor={doc.destinatario} />
            <Dato titulo="Responsable actual" valor={doc.responsable ? nombreCompleto(doc.responsable) : null} />
            <Dato titulo="Asunto" valor={doc.asunto} completo />
            <Dato titulo="Referencia" valor={doc.referencia} />
            <Dato titulo="N° de expediente (EXP.)" valor={doc.expedienteTexto} />
            <Dato titulo="N° de registro (REG.)" valor={doc.registroExterno} />
            <Dato titulo="Proveído" valor={doc.proveido} />
            <Dato titulo="Registrado por" valor={nombreCompleto(doc.creadoPor)} />
            <Dato titulo="Código de seguimiento" valor={doc.codigoSeguimiento} />
            <Dato titulo="Correo de contacto" valor={doc.correoContacto} />
            <Dato titulo="Celular de contacto" valor={doc.telefonoContacto} />
            <Dato titulo="Observación" valor={doc.observacion} completo />
            {doc.origenImportacion && <Dato titulo="Importado desde Excel" valor={doc.origenImportacion.replaceAll('|', ' · fila ').replace(' · fila ', ' · hoja ')} completo />}
          </dl>
        </section>

        <Adjuntos doc={doc} />

        <section className="tarjeta" aria-labelledby="t-deriv">
          <h2 id="t-deriv">Derivaciones</h2>
          {doc.derivaciones.length === 0 ? (
            <p className="subtitulo">Este documento aún no se derivó.</p>
          ) : (
            <div className="apilar" style={{ gap: '0.75rem' }}>
              {doc.derivaciones.map((d) => (
                <article key={d.id} className="derivacion">
                  <div className="derivacion-cab">
                    <strong>
                      {nombreCompleto(d.deUsuario)} → {d.aUsuario ? nombreCompleto(d.aUsuario) : (d.aArea?.nombre ?? 'Área')}
                      {d.aArea && d.aUsuario ? ` (${d.aArea.codigo})` : ''}
                    </strong>
                    <span className="fila-botones">
                      {d.esVistoBueno && <span className="badge badge-info">Visto bueno {d.orden}</span>}
                      <DerivacionBadge estado={d.estado} />
                      <SemaforoBadge semaforo={d.semaforo} />
                    </span>
                  </div>
                  <small className="ayuda">
                    Derivado el {fechaHora(d.fecha)} · Plazo: {fecha(d.fechaLimite)}
                    {d.fechaRecepcion ? ` · Recibido el ${fechaHora(d.fechaRecepcion)}` : ''}
                    {d.fechaAtencion ? ` · Cerrado el ${fechaHora(d.fechaAtencion)}` : ''}
                  </small>
                  {d.indicaciones && <div>Indicaciones: {d.indicaciones}</div>}
                  {d.dispuestoPor && <div>Dispuesto por: {d.dispuestoPor}</div>}
                  {d.oficioReferencia && <div>Oficio de derivación: {d.oficioReferencia}</div>}
                  {d.respuesta && <div>Respuesta: {d.respuesta}</div>}
                  {(d.aUsuario?.id === user?.id || (!d.aUsuario && d.aArea?.id === user?.areaId) || tieneRol('ADMIN', 'DIRECTOR')) && <AccionesDerivacion derivacion={d} compacto />}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="tarjeta" aria-labelledby="t-hist">
          <h2 id="t-hist">Historial</h2>
          <ol className="linea">
            {doc.historial.map((h) => (
              <li key={h.id}>
                <strong>{ACCION_TEXTO[h.accion] ?? h.accion}</strong> · {h.usuario ? nombreCompleto(h.usuario) : 'Sistema'}
                <div className="cuando">{fechaHora(h.fecha)}</div>
                {h.accion === 'MODIFICAR' && h.detalle && (
                  <ul className="sugerencia" style={{ margin: '0.25rem 0 0', paddingLeft: '1.1rem' }}>
                    {Object.entries(h.detalle as Record<string, { antes: unknown; despues: unknown }>).map(([campo, v]) => (
                      <li key={campo}>
                        {campo}: «{String(v.antes ?? '—')}» → «{String(v.despues ?? '—')}»
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
            {doc.historial.length === 0 && <li className="subtitulo">Sin movimientos registrados en el sistema (documento importado del Excel).</li>}
          </ol>
        </section>
      </div>

      {modal === 'derivar' && <ModalDerivar id={doc.id} onClose={() => setModal(null)} />}
      {modal === 'anular' && <ModalAnular id={doc.id} onClose={() => setModal(null)} />}
      {modal === 'editar' && <ModalEditar doc={doc} onClose={() => setModal(null)} />}
      {modal === 'circuito' && <ModalCircuito id={doc.id} onClose={() => setModal(null)} />}
    </>
  );
}
