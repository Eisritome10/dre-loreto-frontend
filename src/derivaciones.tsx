import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { useAuth } from './auth';
import { useAreas, useUsuariosOpciones } from './catalogos';
import { nombreCompleto, puedeRecibirDerivaciones } from './format';
import { useToast } from './toast';
import { Alerta, Campo, Form, Modal } from './ui';
import type { Derivacion } from './types';

/** Refresca todo lo que depende de una derivación: bandeja, contadores, listado y detalle. */
export function useRefrescarTramites() {
  const qc = useQueryClient();
  return () => {
    for (const k of ['inbox', 'dashboard', 'documentos', 'documento']) qc.invalidateQueries({ queryKey: [k] });
  };
}

/** Quien derivó retira la derivación mientras el destinatario no la haya recibido. */
export function BotonRetirar({ derivacion, className }: { derivacion: Pick<Derivacion, 'id' | 'estado' | 'esVistoBueno'>; className?: string }) {
  const toast = useToast();
  const refrescar = useRefrescarTramites();
  const [abierto, setAbierto] = useState(false);
  // Un visto bueno no se retira: lo devuelve la oficina que lo tiene, o se anula el documento
  if (derivacion.estado !== 'PENDIENTE' || derivacion.esVistoBueno) return null;
  return (
    <>
      <button type="button" className={className ?? 'btn'} onClick={() => setAbierto(true)}>
        Retirar derivación
      </button>
      {abierto && (
        <ModalTexto
          titulo="Retirar derivación"
          etiqueta="Motivo"
          ayuda="Se quita de la bandeja de quien la recibiría. Si era lo último pendiente, el documento vuelve a Registrado."
          boton="Retirar"
          onClose={() => setAbierto(false)}
          onEnviar={async (motivo) => {
            await api(`/derivations/${derivacion.id}/withdraw`, { method: 'POST', body: { motivo } });
            toast.ok('Derivación retirada');
            refrescar();
          }}
        />
      )}
    </>
  );
}

export function ModalTexto({
  titulo,
  etiqueta,
  ayuda,
  boton,
  aviso,
  casilla,
  onClose,
  onEnviar,
}: {
  titulo: string;
  etiqueta: string;
  ayuda: string;
  boton: string;
  aviso?: string;
  /** Casilla opcional (por ejemplo, dejarlo listo para recoger); su valor llega a onEnviar. */
  casilla?: string;
  onClose: () => void;
  onEnviar: (texto: string, marcada: boolean) => Promise<void>;
}) {
  const [texto, setTexto] = useState('');
  const [marcada, setMarcada] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    setError('');
    setEnviando(true);
    try {
      await onEnviar(texto.trim(), marcada);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo completar la acción');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={titulo} onClose={onClose}>
      <Form onSubmit={enviar} className="apilar">
        {aviso && <Alerta tipo="aviso">{aviso}</Alerta>}
        {error && <Alerta>{error}</Alerta>}
        <Campo etiqueta={etiqueta} ayuda={ayuda} obligatorio>
          {(p) => <textarea {...p} autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} required minLength={3} />}
        </Campo>
        {casilla && (
          <label className="check">
            <input type="checkbox" checked={marcada} onChange={(e) => setMarcada(e.target.checked)} /> {casilla}
          </label>
        )}
        <div className="form-acciones">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {boton}
          </button>
        </div>
      </Form>
    </Modal>
  );
}

/**
 * Derivar a una persona, a una oficina o a ambas. Al elegir oficina solo se listan las personas de esa oficina;
 * si no se elige oficina, cada persona muestra la oficina a la que pertenece.
 */
export function ModalDerivar({ id, ids, onClose, onListo }: { id?: string; ids?: string[]; onClose: () => void; onListo?: () => void }) {
  const objetivos = ids ?? (id ? [id] : []);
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

  const codigoArea = (areaId: string | null) => areas.data?.find((a) => a.id === areaId)?.codigo;
  const personas = (usuarios.data ?? []).filter((u) => puedeRecibirDerivaciones(u.rol) && (!aAreaId || u.areaId === aAreaId));

  const derivar = useMutation({
    mutationFn: async () => {
      const cuerpo = {
        aUsuarioId: aUsuarioId || undefined,
        aAreaId: aAreaId || undefined,
        indicaciones: indicaciones || undefined,
        dispuestoPor: dispuestoPor || undefined,
        oficioReferencia: oficioReferencia || undefined,
        plazoDias,
      };
      // Uno por uno: si alguno falla, se avisa cuántos alcanzaron a derivarse
      let hechos = 0;
      for (const destino of objetivos) {
        try {
          await api(`/documents/${destino}/derive`, { method: 'POST', body: cuerpo });
          hechos++;
        } catch (e) {
          const motivo = e instanceof Error ? e.message : 'No se pudo derivar';
          throw new Error(objetivos.length > 1 ? `Se derivaron ${hechos} de ${objetivos.length}. ${motivo}` : motivo);
        }
      }
    },
    onSuccess: () => {
      toast.ok(objetivos.length > 1 ? `${objetivos.length} documentos derivados` : 'Documento derivado');
      onListo?.();
      refrescar();
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });

  function elegirArea(valor: string) {
    setArea(valor);
    // Si la persona elegida no es de la oficina nueva, se quita la selección
    const persona = usuarios.data?.find((u) => u.id === aUsuarioId);
    if (valor && persona && persona.areaId !== valor) setUsuario('');
  }

  return (
    <Modal titulo={objetivos.length > 1 ? `Derivar ${objetivos.length} documentos` : 'Derivar documento'} onClose={onClose}>
      <Form onSubmit={() => (aUsuarioId || aAreaId ? derivar.mutate() : setError('Elija a quién se deriva'))} className="apilar">
        {error && <Alerta>{error}</Alerta>}
        <Campo etiqueta="Área" ayuda="Elija primero la oficina para ver solo a sus personas.">
          {(p) => (
            <select {...p} value={aAreaId} onChange={(e) => elegirArea(e.target.value)}>
              <option value="">Área de la persona elegida</option>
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
        <Campo etiqueta="Persona responsable" ayuda="Opcional. Si deja solo la oficina, la recibe su secretaría.">
          {(p) => (
            <select {...p} autoFocus value={aUsuarioId} onChange={(e) => setUsuario(e.target.value)}>
              <option value="">Sin persona: la recibe la secretaría de la oficina</option>
              {personas.map((u) => (
                <option key={u.id} value={u.id}>
                  {nombreCompleto(u)}
                  {!aAreaId && codigoArea(u.areaId) ? ` · ${codigoArea(u.areaId)}` : ''}
                </option>
              ))}
            </select>
          )}
        </Campo>
        <Campo etiqueta="Plazo para atender (días hábiles)" ayuda="Define el semáforo: vence en esa fecha.">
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

/**
 * Acciones de una derivación abierta.
 * - La secretaría recibe y atiende: ya no hay especialistas a quienes derivar. Solo Mesa de Partes,
 *   la jefatura y el admin reparten desde la bandeja.
 * - Al dar por atendido, quien gestiona puede dejarlo de una vez "listo para recoger" (avisa al ciudadano).
 */
export function AccionesDerivacion({ derivacion, compacto }: { derivacion: Pick<Derivacion, 'id' | 'estado' | 'documentoId' | 'esVistoBueno'>; compacto?: boolean }) {
  const toast = useToast();
  const refrescar = useRefrescarTramites();
  const { puedeGestionar, tieneRol } = useAuth();
  const repartir = tieneRol('ADMIN', 'DIRECTOR', 'MESA_PARTES');
  const [modal, setModal] = useState<'derivar' | 'atender' | 'devolver' | null>(null);

  const recibir = useMutation({
    mutationFn: () => api(`/derivations/${derivacion.id}/receive`, { method: 'POST' }),
    onSuccess: () => {
      toast.ok('Recibido. Quedó registrada la fecha y hora de recepción.');
      refrescar();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (derivacion.estado !== 'PENDIENTE' && derivacion.estado !== 'RECIBIDA') return null;
  const clase = compacto ? 'btn btn-chico' : 'btn';
  // En un circuito, "atender" es dar el visto bueno
  const vb = derivacion.esVistoBueno;

  return (
    <>
      <div className="fila-botones">
        {derivacion.estado === 'PENDIENTE' && (
          <button type="button" className={`${clase} btn-primario`} onClick={() => recibir.mutate()} disabled={recibir.isPending}>
            Recibir
          </button>
        )}
        {repartir && (
          <button type="button" className={clase} onClick={() => setModal('derivar')}>
            Derivar
          </button>
        )}
        <button type="button" className={`${clase} ${derivacion.estado === 'RECIBIDA' ? 'btn-primario' : ''}`} onClick={() => setModal('atender')}>
          {vb ? 'Dar visto bueno' : 'Dar por atendido'}
        </button>
        <button type="button" className={`${clase} btn-peligro`} onClick={() => setModal('devolver')}>
          Devolver
        </button>
      </div>
      {modal === 'derivar' && <ModalDerivar id={derivacion.documentoId} onClose={() => setModal(null)} />}
      {modal === 'atender' && (
        <ModalTexto
          titulo={vb ? 'Dar visto bueno' : 'Dar por atendido'}
          etiqueta={vb ? 'Comentario del visto bueno' : '¿Cómo se atendió?'}
          ayuda={vb ? 'Ejemplo: conforme, sin observaciones.' : 'Ejemplo: se respondió con el Oficio N° 123-2026.'}
          aviso={vb ? 'El documento pasa a la siguiente oficina del circuito.' : 'El trámite queda atendido. Si no le corresponde a su oficina, use Devolver en vez de esta opción.'}
          casilla={!vb && puedeGestionar ? 'Ya puede recogerse: marcarlo como listo para recoger y avisar al ciudadano' : undefined}
          boton={vb ? 'Dar visto bueno' : 'Dar por atendido'}
          onClose={() => setModal(null)}
          onEnviar={async (respuesta, listo) => {
            await api(`/derivations/${derivacion.id}/attend`, { method: 'POST', body: { respuesta } });
            if (listo) {
              try {
                await api(`/documents/${derivacion.documentoId}/ready`, { method: 'POST', body: { listo: true } });
                toast.ok('Documento atendido y listo para recoger');
              } catch (e) {
                toast.error(`Quedó atendido, pero no se pudo marcar como listo: ${e instanceof Error ? e.message : 'error'}`);
              }
              refrescar();
              return;
            }
            toast.ok(vb ? 'Visto bueno registrado' : 'Documento marcado como atendido');
            refrescar();
          }}
        />
      )}
      {modal === 'devolver' && (
        <ModalTexto
          titulo="Devolver el documento"
          etiqueta="Motivo de la devolución"
          ayuda="Volverá a quien se lo envió (por ejemplo, Mesa de Partes) para que lo envíe a la oficina que corresponde."
          boton="Devolver"
          onClose={() => setModal(null)}
          onEnviar={async (motivo) => {
            await api(`/derivations/${derivacion.id}/return`, { method: 'POST', body: { motivo } });
            toast.ok('Documento devuelto');
            refrescar();
          }}
        />
      )}
    </>
  );
}
