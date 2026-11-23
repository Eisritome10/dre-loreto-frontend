import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api';
import { fecha } from '../format';
import type { ConsultaPublica } from '../types';
import { Alerta, Campo, Cargando, Form } from '../ui';
import { PanelAccesibilidadFlotante } from './PanelFlotante';

export default function ConsultaPublicaPage() {
  const [expediente, setExpediente] = useState('');
  const [anio, setAnio] = useState(String(new Date().getFullYear()));
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [resultados, setResultados] = useState<ConsultaPublica[] | null>(null);

  async function buscar() {
    setError('');
    setCargando(true);
    setResultados(null);
    try {
      setResultados(await api<ConsultaPublica[]>('/public/consulta', { query: { expediente: expediente.trim(), anio } }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo realizar la consulta');
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="publico">
      <PanelAccesibilidadFlotante />
      <header className="acceso-logo" style={{ marginTop: '2.5rem' }}>
        <img src="/logo-drel.jpeg" alt="Escudo de la Dirección Regional de Educación de Loreto" />
        <h1>Consulte el estado de su trámite</h1>
        <p className="subtitulo">Ingrese el número de expediente que figura en su cargo de recepción.</p>
      </header>

      <main className="apilar">
        <div className="tarjeta">
          <Form onSubmit={buscar} aria-label="Consulta de expediente" className="form-rejilla">
            <Campo etiqueta="N° de expediente" obligatorio ayuda="Solo el número, por ejemplo 79693.">
              {(p) => <input {...p} inputMode="numeric" autoFocus value={expediente} onChange={(e) => setExpediente(e.target.value)} required />}
            </Campo>
            <Campo etiqueta="Año" obligatorio>
              {(p) => <input {...p} inputMode="numeric" pattern="\d{4}" maxLength={4} value={anio} onChange={(e) => setAnio(e.target.value)} required />}
            </Campo>
            <div className="completo form-acciones" style={{ marginTop: 0 }}>
              <button type="submit" className="btn btn-primario" disabled={cargando}>
                Consultar
              </button>
            </div>
          </Form>
        </div>

        {cargando && <Cargando texto="Buscando su expediente…" />}
        {error && <Alerta>{error}</Alerta>}
        {resultados && resultados.length === 0 && (
          <Alerta tipo="aviso">
            No encontramos un expediente con ese número y año. Revise el número o acérquese a la mesa de partes con su cargo de recepción.
          </Alerta>
        )}
        {resultados?.map((r, i) => (
          <article key={i} className="tarjeta apilar" aria-label={`Expediente ${r.numeroExpediente}`}>
            <div>
              <h2>Expediente {r.numeroExpediente}</h2>
              <p className="subtitulo">
                {r.tipo} · Ingresó el {fecha(r.fechaIngreso)} · {r.areaReceptora}
              </p>
            </div>
            <Alerta tipo={r.estado === 'ATENDIDO' || r.estado === 'ARCHIVADO' ? 'info' : 'aviso'}>Situación actual: {r.estadoTexto}</Alerta>
            <dl className="datos">
              <div className="completo">
                <dt>Asunto</dt>
                <dd>{r.asunto}</dd>
              </div>
            </dl>
            {r.movimientos.length > 0 && (
              <div>
                <h3>Recorrido</h3>
                <ol className="linea" style={{ marginTop: '0.75rem' }}>
                  {r.movimientos.map((m, j) => (
                    <li key={j}>
                      <strong>{m.descripcion}</strong> — {m.situacion}
                      <div className="cuando">{fecha(m.fecha)}</div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </article>
        ))}
        <p className="sugerencia" style={{ textAlign: 'center' }}>
          Por su seguridad, esta consulta no muestra datos personales. <Link to="/login">Ingreso del personal</Link>
        </p>
      </main>
    </div>
  );
}
