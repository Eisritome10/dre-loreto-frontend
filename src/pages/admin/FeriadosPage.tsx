import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { fecha } from '../../format';
import { useToast } from '../../toast';
import type { Feriado } from '../../types';
import { Alerta, Campo, Cargando, Encabezado, Form, Vacio } from '../../ui';

/** Los plazos se cuentan en días hábiles: sábados y domingos ya no cuentan; aquí se cargan los feriados. */
export default function FeriadosPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const { data, isPending, error } = useQuery({ queryKey: ['feriados'], queryFn: () => api<Feriado[]>('/feriados') });
  const [f, setF] = useState({ fecha: '', descripcion: '' });
  const [error2, setError2] = useState('');

  const refrescar = () => qc.invalidateQueries({ queryKey: ['feriados'] });

  const crear = useMutation({
    mutationFn: () => api('/feriados', { method: 'POST', body: { fecha: f.fecha, descripcion: f.descripcion } }),
    onSuccess: () => {
      toast.ok('Feriado registrado');
      setF({ fecha: '', descripcion: '' });
      setError2('');
      refrescar();
    },
    onError: (e: Error) => setError2(e.message),
  });

  const eliminar = useMutation({
    mutationFn: (id: string) => api(`/feriados/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.ok('Feriado eliminado');
      refrescar();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <>
      <Encabezado
        titulo="Feriados"
        subtitulo="Días que no cuentan en los plazos. Los sábados y domingos ya se excluyen automáticamente."
      />

      <section className="tarjeta" aria-labelledby="t-nuevo-feriado" style={{ marginBottom: '1rem' }}>
        <h2 id="t-nuevo-feriado">Agregar feriado</h2>
        <Form onSubmit={() => crear.mutate()} className="form-rejilla" aria-label="Nuevo feriado">
          {error2 && <Alerta>{error2}</Alerta>}
          <Campo etiqueta="Fecha" obligatorio>
            {(p) => <input {...p} type="date" value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} required />}
          </Campo>
          <Campo etiqueta="Nombre del feriado" obligatorio>
            {(p) => <input {...p} value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} required minLength={3} />}
          </Campo>
          <div className="completo form-acciones">
            <button type="submit" className="btn btn-primario" disabled={crear.isPending}>
              Agregar
            </button>
          </div>
        </Form>
      </section>

      {isPending && <Cargando forma="tabla" />}
      {error && <Alerta>{error.message}</Alerta>}
      {data && data.length === 0 && (
        <div className="tarjeta">
          <Vacio>
            <strong>No hay feriados registrados.</strong>
            <p>Mientras no haya ninguno, solo se excluyen sábados y domingos.</p>
          </Vacio>
        </div>
      )}
      {data && data.length > 0 && (
        <div className="tabla-caja">
          <table>
            <caption className="solo-lectores">Feriados registrados</caption>
            <thead>
              <tr>
                <th scope="col">Fecha</th>
                <th scope="col">Nombre</th>
                <th scope="col">Acción</th>
              </tr>
            </thead>
            <tbody>
              {data.map((x) => (
                <tr key={x.id}>
                  <td>{fecha(x.fecha)}</td>
                  <td>{x.descripcion}</td>
                  <td>
                    <button type="button" className="btn btn-peligro btn-chico" onClick={() => eliminar.mutate(x.id)} disabled={eliminar.isPending}>
                      Quitar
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
