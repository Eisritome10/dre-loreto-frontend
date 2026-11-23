import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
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

function ModalTexto({
  titulo,
  etiqueta,
  ayuda,
  boton,
  onClose,
  onEnviar,
}: {
  titulo: string;
  etiqueta: string;
  ayuda: string;
  boton: string;
  onClose: () => void;
  onEnviar: (texto: string) => Promise<void>;
}) {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    setError('');
    setEnviando(true);
    try {
      await onEnviar(texto.trim());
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
        {error && <Alerta>{error}</Alerta>}
        <Campo etiqueta={etiqueta} ayuda={ayuda} obligatorio>
          {(p) => <textarea {...p} autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} required minLength={3} />}
        </Campo>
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

/** Botones Recibir / Atender / Devolver de una derivación abierta. */
export function AccionesDerivacion({ derivacion, compacto }: { derivacion: Pick<Derivacion, 'id' | 'estado'>; compacto?: boolean }) {
  const toast = useToast();
  const refrescar = useRefrescarTramites();
  const [modal, setModal] = useState<'atender' | 'devolver' | null>(null);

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

  return (
    <>
      <div className="fila-botones">
        {derivacion.estado === 'PENDIENTE' && (
          <button type="button" className={`${clase} btn-primario`} onClick={() => recibir.mutate()} disabled={recibir.isPending}>
            Recibir
          </button>
        )}
        <button type="button" className={clase} onClick={() => setModal('atender')}>
          Atender
        </button>
        <button type="button" className={`${clase} btn-peligro`} onClick={() => setModal('devolver')}>
          Devolver
        </button>
      </div>
      {modal === 'atender' && (
        <ModalTexto
          titulo="Marcar como atendido"
          etiqueta="¿Cómo se atendió?"
          ayuda="Ejemplo: se respondió con el Oficio N° 123-2026."
          boton="Marcar atendido"
          onClose={() => setModal(null)}
          onEnviar={async (respuesta) => {
            await api(`/derivations/${derivacion.id}/attend`, { method: 'POST', body: { respuesta } });
            toast.ok('Documento marcado como atendido');
            refrescar();
          }}
        />
      )}
      {modal === 'devolver' && (
        <ModalTexto
          titulo="Devolver el documento"
          etiqueta="Motivo de la devolución"
          ayuda="Volverá a la secretaría para que lo derive de nuevo."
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
