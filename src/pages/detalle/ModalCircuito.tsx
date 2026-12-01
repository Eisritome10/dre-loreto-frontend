import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../api';
import { useAreas, useUsuariosOpciones } from '../../catalogos';
import { useRefrescarTramites } from '../../derivaciones';
import { nombreCompleto, puedeRecibirDerivaciones } from '../../format';
import { useToast } from '../../toast';
import { Alerta, Campo, Form, Modal } from '../../ui';

interface Paso {
  aAreaId: string;
  aUsuarioId: string;
}

/**
 * Circuito de vistos buenos: el documento pasa por varias oficinas una tras otra.
 * Cada oficina lo recibe cuando la anterior termina (ej. Presupuesto → Asesoría Jurídica → Administración).
 */
export default function ModalCircuito({ id, onClose }: { id: string; onClose: () => void }) {
  const toast = useToast();
  const refrescar = useRefrescarTramites();
  const areas = useAreas();
  const usuarios = useUsuariosOpciones();
  const [pasos, setPasos] = useState<Paso[]>([
    { aAreaId: '', aUsuarioId: '' },
    { aAreaId: '', aUsuarioId: '' },
  ]);
  const [plazoDias, setPlazo] = useState(3);
  const [dispuestoPor, setDispuestoPor] = useState('');
  const [error, setError] = useState('');

  const cambiar = (i: number, c: Partial<Paso>) => setPasos((p) => p.map((x, j) => (j === i ? { ...x, ...c } : x)));
  const mover = (i: number, d: -1 | 1) =>
    setPasos((p) => {
      const n = [...p];
      [n[i], n[i + d]] = [n[i + d], n[i]];
      return n;
    });

  const iniciar = useMutation({
    mutationFn: () =>
      api(`/documents/${id}/route`, {
        method: 'POST',
        body: { pasos: pasos.map((p) => ({ aAreaId: p.aAreaId, aUsuarioId: p.aUsuarioId || undefined })), plazoDias, dispuestoPor: dispuestoPor || undefined },
      }),
    onSuccess: () => {
      toast.ok('Circuito iniciado: la primera oficina ya lo tiene en su bandeja');
      refrescar();
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });

  function enviar() {
    setError('');
    if (pasos.some((p) => !p.aAreaId)) return setError('Elija la oficina de cada paso');
    const ids = pasos.map((p) => p.aAreaId);
    if (new Set(ids).size !== ids.length) return setError('Una oficina no puede repetirse en el circuito');
    iniciar.mutate();
  }

  return (
    <Modal titulo="Circuito de vistos buenos" onClose={onClose} ancho={720}>
      <Form onSubmit={enviar} className="apilar">
        <Alerta tipo="info">Cada oficina recibe el documento cuando la anterior da su visto bueno. Si una lo devuelve, el circuito se detiene.</Alerta>
        {error && <Alerta>{error}</Alerta>}
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '0.75rem' }}>
          {pasos.map((p, i) => (
            <li key={i} className="derivacion">
              <div className="derivacion-cab">
                <strong>Paso {i + 1}</strong>
                <span className="fila-botones">
                  <button type="button" className="btn btn-chico" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir el paso ${i + 1}`}>
                    ↑
                  </button>
                  <button type="button" className="btn btn-chico" onClick={() => mover(i, 1)} disabled={i === pasos.length - 1} aria-label={`Bajar el paso ${i + 1}`}>
                    ↓
                  </button>
                  <button type="button" className="btn btn-chico btn-peligro" onClick={() => setPasos((x) => x.filter((_, j) => j !== i))} disabled={pasos.length <= 2} aria-label={`Quitar el paso ${i + 1}`}>
                    Quitar
                  </button>
                </span>
              </div>
              <div className="form-rejilla">
                <Campo etiqueta="Oficina" obligatorio>
                  {(c) => (
                    <select {...c} autoFocus={i === 0} value={p.aAreaId} onChange={(e) => cambiar(i, { aAreaId: e.target.value, aUsuarioId: usuarios.data?.find((u) => u.id === p.aUsuarioId)?.areaId === e.target.value ? p.aUsuarioId : '' })} required>
                      <option value="">Seleccione…</option>
                      {areas.data?.filter((a) => a.activo && !a.esMesaPartes).map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.codigo} · {a.nombre}
                        </option>
                      ))}
                    </select>
                  )}
                </Campo>
                <Campo etiqueta="Persona (opcional)">
                  {(c) => (
                    <select {...c} value={p.aUsuarioId} onChange={(e) => cambiar(i, { aUsuarioId: e.target.value })}>
                      <option value="">Sin persona: la recibe la secretaría de la oficina</option>
                      {usuarios.data?.filter((u) => puedeRecibirDerivaciones(u.rol) && (!p.aAreaId || u.areaId === p.aAreaId)).map((u) => (
                        <option key={u.id} value={u.id}>
                          {nombreCompleto(u)}
                        </option>
                      ))}
                    </select>
                  )}
                </Campo>
              </div>
            </li>
          ))}
        </ol>
        {pasos.length < 8 && (
          <button type="button" className="btn" onClick={() => setPasos((p) => [...p, { aAreaId: '', aUsuarioId: '' }])}>
            + Agregar otra oficina
          </button>
        )}
        <div className="form-rejilla">
          <Campo etiqueta="Plazo por oficina (días hábiles)" ayuda="Cuenta desde que la oficina recibe el documento.">
            {(c) => <input {...c} type="number" min={0} max={60} value={plazoDias} onChange={(e) => setPlazo(Number(e.target.value))} />}
          </Campo>
          <Campo etiqueta="Dispuesto por (jefatura)" ayuda="Quien dio el proveído.">
            {(c) => <input {...c} value={dispuestoPor} onChange={(e) => setDispuestoPor(e.target.value)} />}
          </Campo>
        </div>
        <div className="form-acciones">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={iniciar.isPending}>
            Iniciar circuito
          </button>
        </div>
      </Form>
    </Modal>
  );
}
