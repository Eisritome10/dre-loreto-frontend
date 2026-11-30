import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../api';
import { useAuth } from '../auth';
import { useAreas, useTipos } from '../catalogos';
import { fecha, hoyLima, ORIGEN_TEXTO } from '../format';
import { useToast } from '../toast';
import type { Documento, DocumentoDetalle, Institucion, Origen, Prioridad } from '../types';
import { Alerta, Campo, Encabezado, Form, Modal } from '../ui';

const ORIGENES: { valor: Origen; ayuda: string }[] = [
  { valor: 'EXTERNO', ayuda: 'Llega de otra entidad, institución educativa o persona.' },
  { valor: 'INTERNO', ayuda: 'Circula entre oficinas de la Gerencia.' },
  { valor: 'EMITIDO', ayuda: 'Lo elabora esta oficina (oficio, memorando, resolución…). El sistema da el número.' },
];

interface Duplicado {
  message: string;
  existente: { id: string; numeroRegistro: number; fechaIngreso: string; asunto: string };
}

export default function NuevoDocumentoPage() {
  const { user, tieneRol } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const tipos = useTipos();
  const areas = useAreas();

  const [params] = useSearchParams();
  // Oficio de respuesta: viene de "Crear oficio de respuesta" en el expediente original
  const respondeA = params.get('respondeA') ?? '';
  const original = useQuery({ queryKey: ['documento', respondeA], queryFn: () => api<DocumentoDetalle>(`/documents/${respondeA}`), enabled: !!respondeA });
  const prellenado = useRef(false);

  const soloEmitidos = tieneRol('ESPECIALISTA');
  const esMesa = tieneRol('MESA_PARTES');
  const [origen, setOrigen] = useState<Origen>(soloEmitidos || respondeA ? 'EMITIDO' : 'EXTERNO');
  const [f, setF] = useState({
    tipoDocumentoId: '',
    areaId: '',
    fechaIngreso: hoyLima(),
    numeroDocumento: '',
    remitente: '',
    institucionId: '',
    destinatario: '',
    asunto: '',
    referencia: '',
    registroExterno: '',
    numeroExpediente: '',
    correoContacto: '',
    telefonoContacto: '',
    observacion: '',
    firmadoPor: '',
    fechaMesaPartes: '',
    derivarAAreaId: '',
    indicaciones: '',
    dispuestoPor: '',
    oficioReferencia: '',
    plazoDias: 3,
    prioridad: 'NORMAL' as Prioridad,
  });
  const [error, setError] = useState('');
  const [duplicado, setDuplicado] = useState<Duplicado | null>(null);

  // Al cargar el original, se propone a quién se responde y la referencia; se hace una sola vez para no pisar lo que escriba
  useEffect(() => {
    const o = original.data;
    if (!o || prellenado.current) return;
    prellenado.current = true;
    setF((x) => ({
      ...x,
      destinatario: o.remitente ?? o.destinatario ?? '',
      referencia: o.numeroDocumento ?? `${o.tipoDocumento.nombre} N° ${o.numeroRegistro}/${o.anio}`,
      asunto: x.asunto || `Respuesta: ${o.asunto}`.slice(0, 500),
    }));
  }, [original.data]);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  // Catálogo de remitentes: se busca mientras escribe; si el nombre coincide con uno del catálogo, se usa ese registro
  const buscarRemitente = f.remitente.trim();
  const remitentes = useQuery({
    queryKey: ['instituciones', buscarRemitente],
    queryFn: () => api<Institucion[]>('/instituciones', { query: { q: buscarRemitente } }),
    enabled: buscarRemitente.length >= 2 && origen !== 'EMITIDO',
    placeholderData: keepPreviousData,
  });
  const elegido = remitentes.data?.find((i) => i.id === f.institucionId);
  function escribirRemitente(texto: string) {
    const coincide = remitentes.data?.find((i) => i.nombre.toLowerCase() === texto.trim().toLowerCase());
    setF((x) => ({ ...x, remitente: texto, institucionId: coincide?.id ?? '' }));
  }
  const tipo = tipos.data?.find((t) => t.id === f.tipoDocumentoId);
  const generaNumero = origen === 'EMITIDO' && !!tipo?.generaNumeracion;
  const tiposActivos = tipos.data?.filter((t) => t.activo) ?? [];

  const guardar = useMutation({
    mutationFn: (forzar: boolean) =>
      api<Documento>('/documents', {
        method: 'POST',
        body: {
          origen,
          forzar,
          ...(respondeA ? { respondeAId: respondeA } : {}),
          ...Object.fromEntries(
            Object.entries(f).filter(
              ([k, v]) =>
                v !== '' &&
                !(k === 'areaId' && !tieneRol('ADMIN', 'DIRECTOR')) &&
                !(['correoContacto', 'telefonoContacto', 'fechaMesaPartes'].includes(k) && origen !== 'EXTERNO') &&
                !(['indicaciones', 'dispuestoPor', 'oficioReferencia', 'plazoDias'].includes(k) && !f.derivarAAreaId),
            ),
          ),
        },
      }),
    onSuccess: (doc) => {
      toast.ok(`Registrado con el N° ${doc.numeroRegistro}${doc.numeroDocumento && origen === 'EMITIDO' ? ` · ${doc.numeroDocumento}` : ''}`);
      for (const k of ['documentos', 'dashboard']) qc.invalidateQueries({ queryKey: [k] });
      // Un documento externo termina en el cargo de recepción, que lleva el código de seguimiento
      navigate(origen === 'EXTERNO' ? `/documentos/${doc.id}/cargo` : `/documentos/${doc.id}`);
    },
    onError: (e: Error) => {
      if (e instanceof ApiError && e.status === 409 && e.data?.code === 'POSIBLE_DUPLICADO') {
        setDuplicado(e.data as unknown as Duplicado);
        return;
      }
      setError(e.message);
      toast.error(e.message);
    },
  });

  function enviar() {
    setError('');
    if (!f.tipoDocumentoId) return setError('Elija el tipo de documento');
    guardar.mutate(false);
  }

  const puedeElegirArea = tieneRol('ADMIN', 'DIRECTOR');
  const areaElegida = puedeElegirArea && f.areaId ? areas.data?.find((a) => a.id === f.areaId) : undefined;
  // Mesa de Partes asigna el N° de expediente; en otras oficinas se escribe el que dio Mesa de Partes
  const generaExpediente = origen === 'EXTERNO' && (esMesa || !!areaElegida?.esMesaPartes);

  return (
    <>
      <Encabezado titulo="Registrar documento" subtitulo={matchMedia('(pointer: fine)').matches ? 'Los campos con * son obligatorios. Use Enter para pasar al siguiente campo y Ctrl + Enter para guardar.' : 'Los campos con * son obligatorios.'} />

      <Form onSubmit={enviar} className="apilar" aria-label="Registro de documento">
        {original.data && (
          <Alerta tipo="info">
            Este oficio responde a {original.data.numeroDocumento ?? `${original.data.tipoDocumento.nombre} N° ${original.data.numeroRegistro}/${original.data.anio}`}. Quedará vinculado a ese expediente.
          </Alerta>
        )}
        {error && <Alerta>{error}</Alerta>}

        <fieldset className="tarjeta" style={{ margin: 0 }}>
          <legend style={{ fontWeight: 700, padding: '0 0.4rem' }}>¿Qué tipo de registro es?</legend>
          <div className="opciones">
            {ORIGENES.filter((o) => (!soloEmitidos || o.valor !== 'EXTERNO') && (!esMesa || o.valor === 'EXTERNO')).map((o) => (
              <label key={o.valor} className="opcion">
                <input type="radio" name="origen" value={o.valor} checked={origen === o.valor} onChange={() => setOrigen(o.valor)} />
                <span className="opcion-caja">
                  <strong>{ORIGEN_TEXTO[o.valor]}</strong>
                  <span>{o.ayuda}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <section className="tarjeta" aria-label="Datos del documento">
          <div className="form-rejilla">
            <Campo etiqueta="Tipo de documento" obligatorio>
              {(p) => (
                <select {...p} value={f.tipoDocumentoId} onChange={(e) => set('tipoDocumentoId', e.target.value)} required>
                  <option value="">Seleccione…</option>
                  {tiposActivos.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombre}
                    </option>
                  ))}
                </select>
              )}
            </Campo>
            <Campo etiqueta="Fecha de ingreso" obligatorio>
              {(p) => <input {...p} type="date" value={f.fechaIngreso} max={hoyLima()} onChange={(e) => set('fechaIngreso', e.target.value)} required />}
            </Campo>
            {puedeElegirArea && (
              <Campo etiqueta="Área" ayuda={`Si lo deja vacío se usa ${user?.area?.codigo ?? 'su área'}.`}>
                {(p) => (
                  <select {...p} value={f.areaId} onChange={(e) => set('areaId', e.target.value)}>
                    <option value="">Mi área</option>
                    {areas.data?.filter((a) => a.activo).map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.codigo} · {a.nombre}
                      </option>
                    ))}
                  </select>
                )}
              </Campo>
            )}
            <Campo
              etiqueta="N° del documento"
              ayuda={generaNumero ? 'Déjelo vacío: el sistema asigna el siguiente número de la serie.' : 'Tal como figura en el documento. Ej.: OFICIO N° 002-2026-IEP 60778'}
            >
              {(p) => <input {...p} value={f.numeroDocumento} onChange={(e) => set('numeroDocumento', e.target.value)} placeholder={generaNumero ? 'Se genera automáticamente' : ''} />}
            </Campo>

            {origen !== 'EMITIDO' && (
              <>
              <Campo
                etiqueta="Remitente"
                obligatorio={origen === 'EXTERNO'}
                ayuda={elegido ? `Del catálogo${elegido.codigoModular ? ` · código modular ${elegido.codigoModular}` : ''}${elegido.ruc ? ` · RUC ${elegido.ruc}` : ''}${elegido.dni ? ` · DNI ${elegido.dni}` : ''}` : 'Escriba para buscar en el catálogo. Si no existe, escriba el nombre completo.'}
                className="completo"
              >
                {(p) => (
                  <input
                    {...p}
                    value={f.remitente}
                    onChange={(e) => escribirRemitente(e.target.value)}
                    required={origen === 'EXTERNO'}
                    list="remitentes-catalogo"
                    autoComplete="off"
                  />
                )}
              </Campo>
              <datalist id="remitentes-catalogo">
                {remitentes.data?.map((i) => (
                  <option key={i.id} value={i.nombre} label={[i.tipo === 'PERSONA' ? 'Persona' : 'Institución', i.codigoModular, i.ruc, i.dni].filter(Boolean).join(' · ')} />
                ))}
              </datalist>
              </>
            )}
            <Campo etiqueta="Destinatario" obligatorio={origen === 'EMITIDO'} className="completo">
              {(p) => <input {...p} value={f.destinatario} onChange={(e) => set('destinatario', e.target.value)} required={origen === 'EMITIDO'} />}
            </Campo>
            <Campo etiqueta="Asunto" obligatorio className="completo">
              {(p) => <textarea {...p} value={f.asunto} onChange={(e) => set('asunto', e.target.value)} required minLength={3} />}
            </Campo>
            <Campo etiqueta="Referencia" ayuda="Documento al que responde, si lo hay">
              {(p) => <input {...p} value={f.referencia} onChange={(e) => set('referencia', e.target.value)} />}
            </Campo>
            {origen === 'EXTERNO' && (
              <>
                {generaExpediente ? (
                  <div className="campo">
                    <strong>N° de expediente</strong>
                    <span>Se asigna al guardar</span>
                    <small className="ayuda">Correlativo del año, que se reinicia cada enero.</small>
                  </div>
                ) : (
                  <Campo etiqueta="N° de expediente (EXP.)" ayuda="El que asignó Mesa de Partes. Solo el número, ej. 1234">
                    {(p) => <input {...p} inputMode="numeric" value={f.numeroExpediente} onChange={(e) => set('numeroExpediente', e.target.value)} />}
                  </Campo>
                )}
                {!esMesa && (
                  <Campo etiqueta="Fecha en que lo recibió Mesa de Partes" ayuda="Opcional. La fecha de ingreso es la de llegada a esta oficina.">
                    {(p) => <input {...p} type="date" value={f.fechaMesaPartes} max={hoyLima()} onChange={(e) => set('fechaMesaPartes', e.target.value)} />}
                  </Campo>
                )}
                <Campo etiqueta="N° de registro (REG.)" ayuda="Si otra oficina le asignó uno">
                  {(p) => <input {...p} value={f.registroExterno} onChange={(e) => set('registroExterno', e.target.value)} />}
                </Campo>
              </>
            )}
            {origen === 'EXTERNO' && (
              <>
                <Campo etiqueta="Correo para avisos" ayuda="Opcional. Se le avisará cuando su trámite se derive, se atienda o esté listo para recoger.">
                  {(p) => <input {...p} type="email" autoComplete="off" value={f.correoContacto} onChange={(e) => set('correoContacto', e.target.value)} />}
                </Campo>
                <Campo etiqueta="Celular de contacto" ayuda="Opcional. Solo para que la oficina pueda llamarle o escribirle.">
                  {(p) => <input {...p} type="tel" inputMode="tel" autoComplete="off" value={f.telefonoContacto} onChange={(e) => set('telefonoContacto', e.target.value)} />}
                </Campo>
              </>
            )}
            {esMesa && (
              <fieldset className="completo" style={{ border: '1.5px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', margin: 0 }}>
                <legend style={{ fontWeight: 700, padding: '0 0.4rem' }}>Derivación a la oficina</legend>
                <div className="form-rejilla">
                  <Campo etiqueta="Oficina de destino" obligatorio ayuda="Según el asunto y la competencia de cada oficina.">
                    {(p) => (
                      <select {...p} value={f.derivarAAreaId} onChange={(e) => set('derivarAAreaId', e.target.value)} required>
                        <option value="">Seleccione…</option>
                        {areas.data?.filter((a) => a.activo && !a.esMesaPartes).map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.codigo} · {a.nombre}
                          </option>
                        ))}
                      </select>
                    )}
                  </Campo>
                  <Campo etiqueta="Plazo para atender (días hábiles)">
                    {(p) => <input {...p} type="number" min={0} max={60} value={f.plazoDias} onChange={(e) => set('plazoDias', Number(e.target.value))} />}
                  </Campo>
                  <Campo etiqueta="Dispuesto por (jefatura)" ayuda="Quien dio el proveído, si corresponde.">
                    {(p) => <input {...p} value={f.dispuestoPor} onChange={(e) => set('dispuestoPor', e.target.value)} />}
                  </Campo>
                  <Campo etiqueta="Oficio de derivación" ayuda="Opcional. Ej.: OFICIO N° 12-2026-MP">
                    {(p) => <input {...p} value={f.oficioReferencia} onChange={(e) => set('oficioReferencia', e.target.value)} />}
                  </Campo>
                  <Campo etiqueta="Indicaciones" className="completo">
                    {(p) => <input {...p} value={f.indicaciones} onChange={(e) => set('indicaciones', e.target.value)} placeholder="Ej.: Atender y responder" />}
                  </Campo>
                </div>
              </fieldset>
            )}
            <Campo etiqueta="Prioridad">
              {(p) => (
                <select {...p} value={f.prioridad} onChange={(e) => set('prioridad', e.target.value as Prioridad)}>
                  <option value="NORMAL">Normal</option>
                  <option value="URGENTE">Urgente</option>
                </select>
              )}
            </Campo>
            {origen === 'EMITIDO' && (
              <Campo etiqueta="Persona que firma" ayuda="Quien firma el documento, si corresponde.">
                {(p) => <input {...p} value={f.firmadoPor} onChange={(e) => set('firmadoPor', e.target.value)} />}
              </Campo>
            )}
            <Campo etiqueta="Observación" className="completo">
              {(p) => <textarea {...p} value={f.observacion} onChange={(e) => set('observacion', e.target.value)} />}
            </Campo>
          </div>
          <div className="form-acciones">
            <button type="button" className="btn" onClick={() => navigate(-1)}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primario" disabled={guardar.isPending}>
              {guardar.isPending ? 'Guardando…' : 'Registrar'}
            </button>
          </div>
        </section>
      </Form>

      {duplicado && (
        <Modal titulo="¿Es un documento repetido?" onClose={() => setDuplicado(null)}>
          <div className="apilar">
            <Alerta tipo="aviso">{duplicado.message}</Alerta>
            <dl className="datos">
              <div>
                <dt>Registro existente</dt>
                <dd>N° {duplicado.existente.numeroRegistro}</dd>
              </div>
              <div>
                <dt>Ingresó el</dt>
                <dd>{fecha(duplicado.existente.fechaIngreso)}</dd>
              </div>
              <div className="completo">
                <dt>Asunto</dt>
                <dd>{duplicado.existente.asunto}</dd>
              </div>
            </dl>
            <div className="form-acciones">
              <button type="button" className="btn" onClick={() => navigate(`/documentos/${duplicado.existente.id}`)}>
                Ver el existente
              </button>
              <button
                type="button"
                className="btn btn-primario"
                onClick={() => {
                  setDuplicado(null);
                  guardar.mutate(true);
                }}
              >
                Es otro trámite, registrar
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
