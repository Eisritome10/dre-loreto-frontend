import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { useToast } from '../toast';
import { Alerta, Campo, Form } from '../ui';
import { PanelAccesibilidadFlotante } from './PanelFlotante';

export default function CambiarPasswordPage() {
  const { user, refrescar, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [error, setError] = useState('');

  const obligado = !!user?.debeCambiarPassword;

  async function guardar() {
    setError('');
    if (nueva !== repetir) return setError('Las contraseñas nuevas no coinciden');
    try {
      await api('/auth/change-password', { method: 'POST', body: { actual, nueva } });
      await refrescar();
      toast.ok('Contraseña actualizada');
      navigate('/', { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cambiar la contraseña');
    }
  }

  return (
    <div className="acceso">
      <PanelAccesibilidadFlotante />
      <main className="acceso-caja">
        <div className="tarjeta">
          <Form onSubmit={guardar} aria-label="Cambiar contraseña" className="apilar">
            <h1>Cambie su contraseña</h1>
            {obligado && <Alerta tipo="info">Por seguridad, debe elegir una contraseña propia antes de continuar.</Alerta>}
            {error && <Alerta>{error}</Alerta>}
            <Campo etiqueta="Contraseña actual" obligatorio>
              {(p) => <input {...p} type="password" autoComplete="current-password" autoFocus value={actual} onChange={(e) => setActual(e.target.value)} required />}
            </Campo>
            <Campo etiqueta="Contraseña nueva" obligatorio ayuda="Al menos 8 caracteres, con letras y números.">
              {(p) => <input {...p} type="password" autoComplete="new-password" value={nueva} onChange={(e) => setNueva(e.target.value)} required />}
            </Campo>
            <Campo etiqueta="Repita la contraseña nueva" obligatorio>
              {(p) => <input {...p} type="password" autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} required />}
            </Campo>
            <div className="form-acciones">
              {obligado ? (
                <button type="button" className="btn" onClick={logout}>
                  Salir
                </button>
              ) : (
                <button type="button" className="btn" onClick={() => navigate(-1)}>
                  Cancelar
                </button>
              )}
              <button type="submit" className="btn btn-primario">
                Guardar contraseña
              </button>
            </div>
          </Form>
        </div>
      </main>
    </div>
  );
}
