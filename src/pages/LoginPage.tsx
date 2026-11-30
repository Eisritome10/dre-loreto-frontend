import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { Alerta, Campo, Form } from '../ui';
import { PanelAccesibilidadFlotante } from './PanelFlotante';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function entrar() {
    setError('');
    setEnviando(true);
    try {
      await login(email, password);
      navigate('/', { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo iniciar sesión');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="acceso">
      <PanelAccesibilidadFlotante />
      <main className="acceso-caja">
        <figure className="acceso-sede">
          <img src="/sede-drel.webp" alt="Fachada de la Dirección Regional de Educación de Loreto, en Iquitos" />
          <figcaption>Sede de la Dirección Regional de Educación de Loreto</figcaption>
        </figure>
        <div className="acceso-logo">
          <img src="/logo-drel.jpeg" alt="Escudo de la Dirección Regional de Educación de Loreto" />
          <h1>Trámite Documentario</h1>
          <p className="subtitulo">Dirección Regional de Educación de Loreto</p>
        </div>
        <div className="tarjeta">
          <Form onSubmit={entrar} aria-label="Iniciar sesión" className="apilar">
            {error && <Alerta>{error}</Alerta>}
            <Campo etiqueta="Correo institucional" obligatorio>
              {(p) => <input {...p} type="email" autoComplete="username" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} required />}
            </Campo>
            <Campo etiqueta="Contraseña" obligatorio>
              {(p) => <input {...p} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />}
            </Campo>
            <button type="submit" className="btn btn-primario" disabled={enviando}>
              {enviando ? 'Ingresando…' : 'Ingresar'}
            </button>
          </Form>
        </div>
        <p className="sugerencia" style={{ textAlign: 'center', marginTop: '1rem' }}>
          ¿Presentó un trámite? <Link to="/consulta">Consulte su expediente</Link> sin iniciar sesión.
        </p>
      </main>
    </div>
  );
}
