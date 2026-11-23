import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { useAreas } from '../../catalogos';
import { useToast } from '../../toast';
import type { Area } from '../../types';
import { Alerta, Campo, Cargando, Encabezado, Form, Modal } from '../../ui';

function FormArea({ area, onClose }: { area: Area | null; onClose: () => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const [f, setF] = useState({ codigo: area?.codigo ?? '', nombre: area?.nombre ?? '', sigla: area?.sigla ?? 'GRL-GGR-GREL-', activo: area?.activo ?? true });
  const [error, setError] = useState('');
  const guardar = useMutation({
    mutationFn: () => (area ? api(`/areas/${area.id}`, { method: 'PATCH', body: { nombre: f.nombre, sigla: f.sigla, activo: f.activo } }) : api('/areas', { method: 'POST', body: { codigo: f.codigo, nombre: f.nombre, sigla: f.sigla } })),
    onSuccess: () => {
      toast.ok(area ? 'Área actualizada' : 'Área creada');
      qc.invalidateQueries({ queryKey: ['areas'] });
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });
  return (
    <Modal titulo={area ? 'Editar área' : 'Nueva área'} onClose={onClose}>
      <Form onSubmit={() => guardar.mutate()} className="apilar">
        {error && <Alerta>{error}</Alerta>}
        <Campo etiqueta="Código" obligatorio ayuda="Corto y en mayúsculas. Ej.: DGP, OGAIE-EI">
          {(p) => <input {...p} autoFocus value={f.codigo} onChange={(e) => setF({ ...f, codigo: e.target.value.toUpperCase() })} required disabled={!!area} />}
        </Campo>
        <Campo etiqueta="Nombre" obligatorio>{(p) => <input {...p} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} required minLength={3} />}</Campo>
        <Campo etiqueta="Sigla para la numeración oficial" obligatorio ayuda="Va al final del número: OFICIO N° 001-2026-<sigla>">
          {(p) => <input {...p} value={f.sigla} onChange={(e) => setF({ ...f, sigla: e.target.value })} required />}
        </Campo>
        {area && (
          <label className="check">
            <input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /> Área activa
          </label>
        )}
        <div className="form-acciones">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={guardar.isPending}>
            Guardar
          </button>
        </div>
      </Form>
    </Modal>
  );
}

export default function AreasPage() {
  const { data, isPending, error } = useAreas();
  const [editando, setEditando] = useState<Area | null | 'nueva'>(null);
  return (
    <>
      <Encabezado
        titulo="Áreas"
        subtitulo="Oficinas que registran y reciben documentos."
        acciones={
          <button type="button" className="btn btn-primario" onClick={() => setEditando('nueva')}>
            + Nueva área
          </button>
        }
      />
      {isPending && <Cargando />}
      {error && <Alerta>{error.message}</Alerta>}
      {data && (
        <div className="tabla-caja">
          <table>
            <caption className="solo-lectores">Áreas</caption>
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Nombre</th>
                <th scope="col">Sigla de numeración</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {data.map((a) => (
                <tr key={a.id}>
                  <td className="principal-texto">{a.codigo}</td>
                  <td>{a.nombre}</td>
                  <td>{a.sigla}</td>
                  <td>{a.activo ? <span className="badge badge-ok">✓ Activa</span> : <span className="badge badge-neutro">Inactiva</span>}</td>
                  <td>
                    <button type="button" className="btn btn-chico" onClick={() => setEditando(a)}>
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editando && <FormArea area={editando === 'nueva' ? null : editando} onClose={() => setEditando(null)} />}
    </>
  );
}
