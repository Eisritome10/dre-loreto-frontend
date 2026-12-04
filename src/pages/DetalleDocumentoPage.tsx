import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { useAuth } from '../auth';
import { AccionesDerivacion, BotonRetirar, ModalDerivar, ModalTexto, useRefrescarTramites } from '../derivaciones';
import { ACCION_TEXTO, fecha, fechaHora, nombreCompleto, ORIGEN_TEXTO } from '../format';
import { useToast } from '../toast';
import type { DocumentoDetalle, Prioridad } from '../types';
import Adjuntos from './detalle/Adjuntos';
import ModalCircuito from './detalle/ModalCircuito';
import { LineaDeTiempo, SiguientePaso } from './detalle/Seguimiento';
import { Icono } from '../iconos';
import { Alerta, Campo, Cargando, DerivacionBadge, Encabezado, EstadoBadge, Form, Modal, ModalConfirmar, SemaforoBadge } from '../ui';

function Dato({ titulo, valor, completo }: { titulo: string; valor?: string | null; completo?: boolean }) {
  return (
    <div className={completo ? 'completo' : undefined}>
      <dt>{titulo}</dt>
      <dd>{valor || '—'}</dd>
    </div>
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
  const numeroFijo = !!(doc.correlativo || doc.numeradoEn);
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
    firmadoPor: doc.firmadoPor ?? '',
    correoContacto: doc.correoContacto ?? '',
    telefonoContacto: doc.telefonoContacto ?? '',
    prioridad: doc.prioridad as Prioridad,
  });
  const [error, setError] = useState('');
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const guardar = useMutation({
    mutationFn: () => {
      const { correoContacto, telefonoContacto, ...resto } = f;
      return api(`/documents/${doc.id}`, { method: 'PATCH', body: doc.origen === 'EXTERNO' ? { ...resto, correoContacto, telefonoContacto } : resto });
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
          <Campo etiqueta="N° del documento" ayuda={numeroFijo ? 'Ya tiene número asignado: no se modifica. Para corregirlo, anule el documento y registre otro.' : undefined}>
            {(p) => <input {...p} disabled={numeroFijo} value={f.numeroDocumento} onChange={(e) => set('numeroDocumento', e.target.value)} />}
          </Campo>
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
          <Campo etiqueta="Persona que firma">{(p) => <input {...p} value={f.firmadoPor} onChange={(e) => set('firmadoPor', e.target.value)} />}</Campo>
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
  const { tieneRol, puedeGestionar, puedeCerrar, puedeDerivar: puedeDerivarDoc, user } = useAuth();
  const toast = useToast();
  const refrescar = useRefrescarTramites();
  const [modal, setModal] = useState<'derivar' | 'anular' | 'editar' | 'circuito' | 'reabrir' | 'entregar' | 'archivar' | null>(null);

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
  const puedeDerivar = !cerrado && puedeDerivarDoc(doc);
  const puedeEditar = doc.estado !== 'ANULADO' && !tieneRol('CONSULTA');
  const puedeArchivar = puedeCerrar && (doc.estado === 'ATENDIDO' || doc.estado === 'REGISTRADO');
  const puedeAnular = puedeGestionar && doc.estado !== 'ANULADO';
  const puedeReabrir = puedeCerrar && !doc.entregadoEn && (doc.estado === 'ATENDIDO' || doc.estado === 'ARCHIVADO');
  const puedeEntregar = puedeGestionar && doc.listoParaRecoger && !doc.entregadoEn && (doc.estado === 'ATENDIDO' || doc.estado === 'ARCHIVADO');
  // Solo un documento atendido se avisa como listo; una vez entregado la marca ya no se toca
  const puedeMarcarListo = puedeGestionar && !doc.entregadoEn && (doc.listoParaRecoger || doc.estado === 'ATENDIDO' || doc.estado === 'ARCHIVADO');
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
                <Icono nombre="derivar" tamano={16} />
                Derivar
              </button>
            )}
            {puedeNumerar && (
              <button type="button" className="btn btn-primario" onClick={() => numerar.mutate()} disabled={numerar.isPending}>
                Firmada: asignar número
              </button>
            )}
            {puedeMarcarListo && (
              <button type="button" className="btn" onClick={() => listo.mutate(!doc.listoParaRecoger)} disabled={listo.isPending}>
                <Icono nombre="listo" tamano={16} />
                {doc.listoParaRecoger ? 'Quitar "listo para recoger"' : 'Marcar listo para recoger'}
              </button>
            )}
            {puedeEntregar && (
              <button type="button" className="btn btn-primario" onClick={() => setModal('entregar')}>
                <Icono nombre="entrega" tamano={16} />
                Registrar entrega
              </button>
            )}
            {puedeArchivar && (
              <button type="button" className="btn" onClick={() => setModal('archivar')} disabled={archivar.isPending}>
                <Icono nombre="archivar" tamano={16} />
                Archivar
              </button>
            )}
            <details className="menu-acciones">
              <summary className="btn">
                <Icono nombre="mas" tamano={16} />
                Más acciones
              </summary>
              <div className="menu-acciones-lista" onClick={(e) => ((e.currentTarget.parentElement as HTMLDetailsElement).open = false)}>
                {puedeCircuito && (
                  <button type="button" className="btn" onClick={() => setModal('circuito')}>
                    Circuito de vistos buenos
                  </button>
                )}
                {doc.codigoSeguimiento && (
                  <Link className="btn" to={`/documentos/${doc.id}/cargo`}>
                    Cargo de recepción
                  </Link>
                )}
                {!cerrado && tieneRol('ADMIN', 'SECRETARIA', 'DIRECTOR') && (
                  <Link className="btn" to={`/documentos/nuevo?respondeA=${doc.id}`}>
                    Crear oficio de respuesta
                  </Link>
                )}
                {puedeEditar && (
                  <button type="button" className="btn" onClick={() => setModal('editar')}>
                    Modificar
                  </button>
                )}
                {puedeReabrir && (
                  <button type="button" className="btn" onClick={() => setModal('reabrir')}>
                    Reabrir
                  </button>
                )}
                {puedeAnular && (
                  <button type="button" className="btn btn-peligro" onClick={() => setModal('anular')}>
                    Anular
                  </button>
                )}
              </div>
            </details>
          </>
        }
      />

      <div className="apilar">
        {doc.estado === 'ANULADO' && <Alerta>Documento anulado. Motivo: {doc.anuladoMotivo}</Alerta>}
        <SiguientePaso doc={doc} /><LineaDeTiempo doc={doc} />

        <section className="tarjeta" aria-labelledby="t-datos">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            <h2 id="t-datos">Datos del documento</h2>
            <div className="fila-botones">
              <EstadoBadge estado={doc.estado} />
              {doc.entregadoEn ? (
                <span className="badge badge-ok">✓ Entregado</span>
              ) : (
                doc.listoParaRecoger && <span className="badge badge-ok">✓ Listo para recoger</span>
              )}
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
            <Dato titulo="Persona que firma" valor={doc.firmadoPor} />
            <Dato titulo="Observación" valor={doc.observacion} completo />
            {doc.entregadoEn && <Dato titulo="Entregado al ciudadano" valor={`${fechaHora(doc.entregadoEn)} · recoge: ${doc.entregadoA ?? '—'}`} completo />}
            {doc.origenImportacion && <Dato titulo="Importado desde Excel" valor={doc.origenImportacion.replaceAll('|', ' · fila ').replace(' · fila ', ' · hoja ')} completo />}
          </dl>
        </section>

        <Adjuntos doc={doc} />

        {(doc.respondeA || doc.respuestas.length > 0) && (
          <section className="tarjeta" aria-labelledby="t-vinc">
            <h2 id="t-vinc">Oficios vinculados</h2>
            <ul className="linea">
              {doc.respondeA && (
                <li>
                  <strong>Responde a:</strong>{' '}
                  <Link to={`/documentos/${doc.respondeA.id}`}>{doc.respondeA.numeroDocumento ?? `N° ${doc.respondeA.numeroRegistro}/${doc.respondeA.anio}`}</Link>
                  <div className="cuando">{doc.respondeA.asunto}</div>
                </li>
              )}
              {doc.respuestas.map((r) => (
                <li key={r.id}>
                  <strong>Respuesta:</strong>{' '}
                  <Link to={`/documentos/${r.id}`}>{r.numeroDocumento ?? `N° ${r.numeroRegistro}/${r.anio}`}</Link> <EstadoBadge estado={r.estado} />
                  <div className="cuando">{r.asunto}</div>
                </li>
              ))}
            </ul>
          </section>
        )}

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
                  {(d.deUsuario.id === user?.id || tieneRol('ADMIN', 'DIRECTOR') || (tieneRol('SECRETARIA') && d.deArea?.id === user?.areaId)) && <BotonRetirar derivacion={d} className="btn btn-chico" />}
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
      {modal === 'archivar' && (
        <ModalConfirmar titulo="Archivar documento" mensaje="El trámite se cierra y pasa al archivo. Podrá reabrirlo después si vuelve a necesitarse. ¿Desea archivarlo?" boton="Sí, archivar" peligro={false} onConfirmar={() => { archivar.mutate(); setModal(null); }} onClose={() => setModal(null)} />
      )}
      {modal === 'anular' && <ModalAnular id={doc.id} onClose={() => setModal(null)} />}
      {modal === 'entregar' && (
        <ModalTexto
          titulo="Registrar entrega"
          etiqueta="Nombre de quien recoge el documento"
          ayuda="Quedará con la fecha y hora de la entrega, en el historial y en el cargo."
          boton="Registrar entrega"
          onClose={() => setModal(null)}
          onEnviar={async (recogidoPor) => {
            await api(`/documents/${doc.id}/deliver`, { method: 'POST', body: { recogidoPor } });
            toast.ok('Entrega registrada');
            refrescar();
          }}
        />
      )}
      {modal === 'reabrir' && (
        <ModalTexto
          titulo="Reabrir documento"
          etiqueta="Motivo para reabrir"
          ayuda="El documento vuelve a Registrado para que se derive de nuevo. Queda en el historial."
          boton="Reabrir"
          onClose={() => setModal(null)}
          onEnviar={async (motivo) => {
            await api(`/documents/${doc.id}/reopen`, { method: 'POST', body: { motivo } });
            toast.ok('Documento reabierto');
            refrescar();
          }}
        />
      )}
      {modal === 'editar' && <ModalEditar doc={doc} onClose={() => setModal(null)} />}
      {modal === 'circuito' && <ModalCircuito id={doc.id} onClose={() => setModal(null)} />}
    </>
  );
}
