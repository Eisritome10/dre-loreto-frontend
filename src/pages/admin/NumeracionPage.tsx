import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../../api';
import { useToast } from '../../toast';
import { Alerta, Cargando, Encabezado, ModalConfirmar } from '../../ui';

interface Serie {
  clave: string;
  ultimo: number;
  nombre: string;
}

function FilaSerie({ serie }: { serie: Serie }) {
  const toast = useToast();
  const qc = useQueryClient();
  const [valor, setValor] = useState(String(serie.ultimo));
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [pedir, setPedir] = useState('');

  async function guardar(confirmarBajada: boolean) {
    setError('');
    setGuardando(true);
    try {
      const r = await api<{ ultimo: number }>('/numeracion', { method: 'PATCH', body: { clave: serie.clave, ultimo: Number(valor), confirmarBajada } });
      toast.ok(`Serie actualizada. El siguiente número será ${r.ultimo + 1}.`);
      qc.invalidateQueries({ queryKey: ['numeracion'] });
    } catch (e) {
      // Bajar el número pide confirmación explícita (puede repetir números ya asignados)
      if (e instanceof ApiError && e.status === 400 && !confirmarBajada && /confirme/i.test(e.message)) {
        setPedir(e.message);
      } else {
        setError(e instanceof Error ? e.message : 'No se pudo guardar');
      }
    } finally {
      setGuardando(false);
    }
  }

  const cambio = Number(valor) !== serie.ultimo;
  return (
    <tr>
      <td>{serie.nombre}</td>
      <td>
        <label className="solo-lectores" htmlFor={`n-${serie.clave}`}>
          Último número usado de {serie.nombre}
        </label>
        <input
          id={`n-${serie.clave}`}
          type="number"
          min={0}
          inputMode="numeric"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          style={{ width: '8rem' }}
        />
      </td>
      <td>
        <button type="button" className="btn btn-primario btn-chico" disabled={!cambio || guardando} onClick={() => guardar(false)}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        {error && <Alerta>{error}</Alerta>}
        {pedir && (
          <ModalConfirmar
            titulo="Bajar el número de la serie"
            mensaje={`${pedir} ¿Desea continuar?`}
            boton="Sí, cambiar el número"
            onConfirmar={() => {
              setPedir('');
              guardar(true);
            }}
            onClose={() => setPedir('')}
          />
        )}
      </td>
    </tr>
  );
}

/** Solo el administrador ajusta el último número usado de cada serie, para continuar desde el número correcto. */
export default function NumeracionPage() {
  const { data, isPending, error } = useQuery({ queryKey: ['numeracion'], queryFn: () => api<Serie[]>('/numeracion') });

  return (
    <>
      <Encabezado
        titulo="Numeración"
        subtitulo="Último número usado de cada serie. El siguiente documento recibe el número que sigue. Cambie un valor solo si el Excel y el sistema no coinciden."
      />
      {isPending && <Cargando />}
      {error && <Alerta>{error.message}</Alerta>}
      {data && data.length === 0 && <Alerta tipo="info">Todavía no hay series: se crean al registrar el primer documento numerado.</Alerta>}
      {data && data.length > 0 && (
        <div className="tabla-caja">
          <table>
            <caption className="solo-lectores">Series de numeración</caption>
            <thead>
              <tr>
                <th scope="col">Serie</th>
                <th scope="col">Último número usado</th>
                <th scope="col">Acción</th>
              </tr>
            </thead>
            <tbody>
              {data.map((s) => (
                <FilaSerie key={s.clave} serie={s} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
