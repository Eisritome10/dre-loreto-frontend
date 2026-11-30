import { useEffect, useId, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../api';
import { expediente, fecha } from '../format';
import type { ConsultaPublica } from '../types';
import { Alerta, Cargando, Form } from '../ui';
import { PanelAccesibilidadFlotante } from './PanelFlotante';

export default function ConsultaPublicaPage() {
  const [params] = useSearchParams();
  const [codigo, setCodigo] = useState(params.get('codigo') ?? '');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [resultado, setResultado] = useState<ConsultaPublica | null | undefined>(undefined);
  const aviso = useRef<HTMLDivElement>(null);
  const idCodigo = useId();

  async function buscar(valor = codigo) {
    setError('');
    setCargando(true);
    setResultado(undefined);
    try {
      setResultado(await api<ConsultaPublica | null>('/public/consulta', { query: { codigo: valor.trim() } }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo realizar la consulta');
    } finally {
      setCargando(false);
    }
  }

  // Si el usuario llega desde el QR o desde el enlace del correo, la consulta se hace sola
  useEffect(() => {
    const c = params.get('codigo');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- consulta única al abrir el enlace o el QR
    if (c) buscar(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (resultado !== undefined || error) aviso.current?.focus();
  }, [resultado, error]);

  const r = resultado;

  return (
    <div className="publico">
      <PanelAccesibilidadFlotante />
      <header className="acceso-logo" style={{ marginTop: '2.5rem' }}>
        <img src="/logo-drel.jpeg" alt="Escudo de la Dirección Regional de Educación de Loreto" />
        <h1>Consulte el estado de su trámite</h1>
        <p className="subtitulo">Escriba el código de seguimiento que aparece en su cargo de recepción.</p>
      </header>

      <main className="apilar">
        <div className="tarjeta">
          <Form onSubmit={() => buscar()} aria-label="Consulta de trámite" className="consulta-form">
            <label htmlFor={idCodigo}>
              Código de seguimiento
              <span className="obligatorio" aria-hidden="true">
                {' '}
                *
              </span>
            </label>
            <div className="consulta-fila">
              <input
                id={idCodigo}
                aria-describedby={`${idCodigo}-ayuda`}
                autoFocus
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={12}
                placeholder="K7M2-9PQX"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primario" disabled={cargando}>
                {cargando ? 'Buscando…' : 'Consultar'}
              </button>
            </div>
            <small id={`${idCodigo}-ayuda`} className="ayuda">
              8 letras y números, por ejemplo K7M2-9PQX. Puede escribirlo en minúsculas y sin guion.
            </small>
          </Form>
        </div>

        <div ref={aviso} tabIndex={-1} style={{ outline: 'none' }} className="apilar">
          {cargando && <Cargando texto="Buscando su trámite…" />}
          {error && <Alerta>{error}</Alerta>}
          {r === null && (
            <Alerta tipo="aviso">
              No encontramos un trámite con ese código. Revise que esté bien escrito (la letra O y el cero no se usan) o acérquese a la mesa de partes con su cargo de recepción.
            </Alerta>
          )}
          {r && (
            <article className="tarjeta apilar" aria-label={`Trámite ${r.codigoSeguimiento}`}>
              <div>
                <h2>Trámite {r.codigoSeguimiento}</h2>
                <p className="subtitulo">
                  {r.tipo} · Ingresó el {fecha(r.fechaIngreso)} · {r.areaReceptora}
                  {r.numeroExpediente ? ` · Expediente ${expediente(r.numeroExpediente, r.anio)}` : ''}
                </p>
              </div>
              <Alerta tipo={r.listoParaRecoger ? 'info' : r.estado === 'ATENDIDO' || r.estado === 'ARCHIVADO' ? 'info' : 'aviso'}>
                {r.listoParaRecoger ? '✓ ' : ''}
                Situación actual: {r.estadoTexto}
              </Alerta>
              {r.listoParaRecoger && (
                <p>
                  Su documento está listo desde el {fecha(r.listoEn)}. Recójalo en la mesa de partes de <strong>{r.areaReceptora}</strong>, presentando su cargo de recepción.
                </p>
              )}
              <dl className="datos">
                <div>
                  <dt>Dónde está ahora</dt>
                  <dd>{r.ubicacionActual}</dd>
                </div>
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
          )}
        </div>
        <p className="sugerencia" style={{ textAlign: 'center' }}>
          Por su seguridad, esta consulta no muestra datos personales. <Link to="/login">Ingreso del personal</Link>
        </p>
      </main>
    </div>
  );
}
