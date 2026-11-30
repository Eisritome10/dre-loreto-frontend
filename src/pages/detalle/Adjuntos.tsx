import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { abrirArchivo, subirArchivo, api } from '../../api';
import { useAuth } from '../../auth';
import { useRefrescarTramites } from '../../derivaciones';
import { fechaHora, nombreCompleto, tamanoLegible } from '../../format';
import { useToast } from '../../toast';
import type { DocumentoDetalle } from '../../types';
import { ModalConfirmar } from '../../ui';

const MAX_MB = 10;

/** Documento escaneado y otros respaldos del trámite (PDF, JPG o PNG, hasta 10 MB). */
export default function Adjuntos({ doc }: { doc: DocumentoDetalle }) {
  const { tieneRol, user } = useAuth();
  const toast = useToast();
  const refrescar = useRefrescarTramites();
  const input = useRef<HTMLInputElement>(null);
  const puedeSubir = !tieneRol('CONSULTA') && doc.estado !== 'ANULADO';
  const [aEliminar, setAEliminar] = useState<{ id: string; nombre: string } | null>(null);

  const subir = useMutation({
    mutationFn: (archivo: File) => subirArchivo(`/documents/${doc.id}/attachments`, archivo),
    onSuccess: () => {
      toast.ok('Archivo adjuntado');
      refrescar();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const eliminar = useMutation({
    mutationFn: (id: string) => api(`/attachments/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.ok('Archivo eliminado');
      refrescar();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function elegido(f?: File) {
    if (!f) return;
    if (f.size > MAX_MB * 1024 * 1024) return toast.error(`El archivo pesa ${tamanoLegible(f.size)}. El máximo es ${MAX_MB} MB.`);
    subir.mutate(f);
    if (input.current) input.current.value = '';
  }

  return (
    <section className="tarjeta" aria-labelledby="t-adj">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
        <h2 id="t-adj">Documentos escaneados</h2>
        {puedeSubir && (
          <>
            <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className="solo-lectores" id="subir-adjunto" onChange={(e) => elegido(e.target.files?.[0])} />
            <label htmlFor="subir-adjunto" className="btn" aria-disabled={subir.isPending} style={{ cursor: 'pointer' }}>
              {subir.isPending ? 'Subiendo…' : '+ Adjuntar archivo'}
            </label>
          </>
        )}
      </div>
      {doc.adjuntos.length === 0 ? (
        <p className="subtitulo">Aún no hay archivos adjuntos. Puede subir el documento escaneado en PDF, JPG o PNG (hasta {MAX_MB} MB).</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.6rem' }}>
          {doc.adjuntos.map((a) => (
            <li key={a.id} className="derivacion" style={{ gridTemplateColumns: '1fr auto', alignItems: 'center' }}>
              <div style={{ minWidth: 0 }}>
                <strong style={{ overflowWrap: 'anywhere' }}>{a.nombre}</strong>
                <small className="ayuda" style={{ display: 'block' }}>
                  {tamanoLegible(a.tamano)} · {nombreCompleto(a.subidoPor)} · {fechaHora(a.creadoEn)}
                </small>
              </div>
              <div className="fila-botones">
                <button type="button" className="btn btn-chico" onClick={() => abrirArchivo(`/attachments/${a.id}/download`).catch((e: Error) => toast.error(e.message))}>
                  Abrir
                </button>
                {(tieneRol('ADMIN', 'SECRETARIA', 'DIRECTOR', 'MESA_PARTES') || user?.id === doc.creadoPor.id) && puedeSubir && (
                  <button
                    type="button"
                    className="btn btn-chico btn-peligro"
                    onClick={() => setAEliminar({ id: a.id, nombre: a.nombre })}
                    aria-label={`Eliminar ${a.nombre}`}
                  >
                    Eliminar
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {aEliminar && (
        <ModalConfirmar
          titulo="Eliminar archivo"
          mensaje={`¿Eliminar "${aEliminar.nombre}"? No se puede deshacer.`}
          boton="Sí, eliminar"
          onConfirmar={() => {
            eliminar.mutate(aEliminar.id);
            setAEliminar(null);
          }}
          onClose={() => setAEliminar(null)}
        />
      )}
    </section>
  );
}
