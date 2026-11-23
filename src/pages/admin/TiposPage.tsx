import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { useTipos } from '../../catalogos';
import { useToast } from '../../toast';
import type { TipoDocumento } from '../../types';
import { Alerta, Campo, Cargando, Encabezado, Form, Modal } from '../../ui';

function FormTipo({ tipo, onClose }: { tipo: TipoDocumento | null; onClose: () => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const [f, setF] = useState({ codigo: tipo?.codigo ?? '', nombre: tipo?.nombre ?? '', prefijo: tipo?.prefijo ?? '', generaNumeracion: tipo?.generaNumeracion ?? false, activo: tipo?.activo ?? true });
  const [error, setError] = useState('');
  const guardar = useMutation({
    mutationFn: () =>
      tipo
        ? api(`/document-types/${tipo.id}`, { method: 'PATCH', body: { nombre: f.nombre, prefijo: f.prefijo, generaNumeracion: f.generaNumeracion, activo: f.activo } })
        : api('/document-types', { method: 'POST', body: { codigo: f.codigo, nombre: f.nombre, prefijo: f.prefijo, generaNumeracion: f.generaNumeracion } }),
    onSuccess: () => {
      toast.ok(tipo ? 'Tipo actualizado' : 'Tipo creado');
      qc.invalidateQueries({ queryKey: ['tipos'] });
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });
  return (
    <Modal titulo={tipo ? 'Editar tipo de documento' : 'Nuevo tipo de documento'} onClose={onClose}>
      <Form onSubmit={() => guardar.mutate()} className="apilar">
        {error && <Alerta>{error}</Alerta>}
        <Campo etiqueta="Código" obligatorio ayuda="Mayúsculas y guion bajo. Ej.: OFICIO_MULTIPLE">
          {(p) => <input {...p} autoFocus value={f.codigo} onChange={(e) => setF({ ...f, codigo: e.target.value.toUpperCase().replaceAll(' ', '_') })} required disabled={!!tipo} />}
        </Campo>
        <Campo etiqueta="Nombre" obligatorio>{(p) => <input {...p} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} required minLength={3} />}</Campo>
        <Campo etiqueta="Texto antes del número" obligatorio ayuda="Ej.: OFICIO (M) → OFICIO (M) N° 001-2026-…">
          {(p) => <input {...p} value={f.prefijo} onChange={(e) => setF({ ...f, prefijo: e.target.value })} required />}
        </Campo>
        <label className="check">
          <input type="checkbox" checked={f.generaNumeracion} onChange={(e) => setF({ ...f, generaNumeracion: e.target.checked })} /> El sistema genera el número correlativo (documentos emitidos)
        </label>
        {tipo && (
          <label className="check">
            <input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /> Tipo activo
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

export default function TiposPage() {
  const { data, isPending, error } = useTipos();
  const [editando, setEditando] = useState<TipoDocumento | null | 'nuevo'>(null);
  return (
    <>
      <Encabezado
        titulo="Tipos de documento"
        subtitulo="Catálogo de documentos que se reciben y se emiten."
        acciones={
          <button type="button" className="btn btn-primario" onClick={() => setEditando('nuevo')}>
            + Nuevo tipo
          </button>
        }
      />
      {isPending && <Cargando />}
      {error && <Alerta>{error.message}</Alerta>}
      {data && (
        <div className="tabla-caja">
          <table>
            <caption className="solo-lectores">Tipos de documento</caption>
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Texto del número</th>
                <th scope="col">Numeración automática</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {data.map((t) => (
                <tr key={t.id}>
                  <td className="principal-texto">{t.nombre}</td>
                  <td>{t.prefijo}</td>
                  <td>{t.generaNumeracion ? 'Sí' : 'No'}</td>
                  <td>{t.activo ? <span className="badge badge-ok">✓ Activo</span> : <span className="badge badge-neutro">Inactivo</span>}</td>
                  <td>
                    <button type="button" className="btn btn-chico" onClick={() => setEditando(t)}>
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editando && <FormTipo tipo={editando === 'nuevo' ? null : editando} onClose={() => setEditando(null)} />}
    </>
  );
}
