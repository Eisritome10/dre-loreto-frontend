import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { useAreas } from '../../catalogos';
import { fechaHora, ROL_TEXTO, ROLES_ASIGNABLES } from '../../format';
import { useToast } from '../../toast';
import type { Rol, Usuario } from '../../types';
import { Alerta, Campo, Cargando, Encabezado, Form, Modal, ModalConfirmar } from '../../ui';

function FormUsuario({ usuario, onClose }: { usuario: Usuario | null; onClose: () => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const areas = useAreas();
  const [f, setF] = useState({
    email: usuario?.email ?? '',
    nombres: usuario?.nombres ?? '',
    apellidos: usuario?.apellidos ?? '',
    rol: (usuario?.rol ?? 'SECRETARIA') as Rol,
    areaId: usuario?.areaId ?? '',
    password: '',
    activo: usuario?.activo ?? true,
  });
  const [error, setError] = useState('');
  // Quien tuvo el perfil de especialista (retirado) queda inactivo: solo se le pueden corregir el nombre y el área
  const retirado = usuario?.rol === 'ESPECIALISTA';
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const guardar = useMutation({
    mutationFn: () =>
      usuario
        ? api(`/users/${usuario.id}`, { method: 'PATCH', body: { nombres: f.nombres, apellidos: f.apellidos, areaId: f.areaId, ...(retirado ? {} : { rol: f.rol, activo: f.activo }) } })
        : api('/users', { method: 'POST', body: { ...f, areaId: f.areaId || undefined } }),
    onSuccess: () => {
      toast.ok(usuario ? 'Usuario actualizado' : 'Usuario creado. Deberá cambiar su contraseña al ingresar.');
      qc.invalidateQueries({ queryKey: ['usuarios'] });
      qc.invalidateQueries({ queryKey: ['usuarios-opciones'] });
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });

  return (
    <Modal titulo={usuario ? 'Editar usuario' : 'Nuevo usuario'} onClose={onClose}>
      <Form onSubmit={() => guardar.mutate()} className="apilar">
        {error && <Alerta>{error}</Alerta>}
        <div className="form-rejilla">
          <Campo etiqueta="Nombres" obligatorio>{(p) => <input {...p} autoFocus value={f.nombres} onChange={(e) => set('nombres', e.target.value)} required minLength={2} />}</Campo>
          <Campo etiqueta="Apellidos" obligatorio>{(p) => <input {...p} value={f.apellidos} onChange={(e) => set('apellidos', e.target.value)} required minLength={2} />}</Campo>
          <Campo etiqueta="Correo" obligatorio className="completo">
            {(p) => <input {...p} type="email" value={f.email} onChange={(e) => set('email', e.target.value)} required disabled={!!usuario} />}
          </Campo>
          <Campo etiqueta="Perfil" obligatorio>
            {(p) => (
              <select {...p} value={f.rol} onChange={(e) => set('rol', e.target.value as Rol)} disabled={retirado}>
                {retirado && <option value="ESPECIALISTA">{ROL_TEXTO.ESPECIALISTA}</option>}
                {ROLES_ASIGNABLES.map((v) => (
                  <option key={v} value={v}>
                    {ROL_TEXTO[v]}
                  </option>
                ))}
              </select>
            )}
          </Campo>
          <Campo etiqueta="Área">
            {(p) => (
              <select {...p} value={f.areaId} onChange={(e) => set('areaId', e.target.value)}>
                <option value="">Sin área</option>
                {areas.data?.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.codigo} · {a.nombre}
                  </option>
                ))}
              </select>
            )}
          </Campo>
          {!usuario && (
            <Campo etiqueta="Contraseña inicial" obligatorio ayuda="Al menos 8 caracteres, con letras y números. Deberá cambiarla al ingresar." className="completo">
              {(p) => <input {...p} type="text" autoComplete="off" value={f.password} onChange={(e) => set('password', e.target.value)} required />}
            </Campo>
          )}
          {usuario && (
            <label className="check completo">
              <input type="checkbox" checked={f.activo} onChange={(e) => set('activo', e.target.checked)} disabled={retirado} /> Usuario activo (puede ingresar al sistema)
              {retirado && <small className="ayuda"> El perfil de especialista ya no existe: este usuario no puede volver a activarse.</small>}
            </label>
          )}
        </div>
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

export default function UsuariosPage() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [editando, setEditando] = useState<Usuario | null | 'nuevo'>(null);
  const [temporal, setTemporal] = useState<{ email: string; password: string } | null>(null);
  const [porRestablecer, setPorRestablecer] = useState<Usuario | null>(null);
  const { data, isPending, error } = useQuery({ queryKey: ['usuarios', q], queryFn: () => api<Usuario[]>('/users', { query: { q } }) });

  const restablecer = (u: Usuario) => setPorRestablecer(u);

  async function hacerRestablecer(u: Usuario) {
    try {
      const r = await api<{ passwordTemporal: string }>(`/users/${u.id}/reset-password`, { method: 'POST' });
      setTemporal({ email: u.email, password: r.passwordTemporal });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo restablecer');
    }
  }

  return (
    <>
      <Encabezado
        titulo="Usuarios"
        subtitulo="Quién puede ingresar y con qué perfil."
        acciones={
          <button type="button" className="btn btn-primario" onClick={() => setEditando('nuevo')}>
            + Nuevo usuario
          </button>
        }
      />
      <div className="tarjeta" style={{ marginBottom: '1rem', maxWidth: '28rem' }}>
        <Campo etiqueta="Buscar usuario">{(p) => <input {...p} data-busqueda type="search" value={q} onChange={(e) => setQ(e.target.value)} />}</Campo>
      </div>
      {isPending && <Cargando />}
      {error && <Alerta>{error.message}</Alerta>}
      {data && (
        <div className="tabla-caja">
          <table>
            <caption className="solo-lectores">Usuarios del sistema</caption>
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Perfil</th>
                <th scope="col">Área</th>
                <th scope="col">Último ingreso</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id}>
                  <td>
                    <span className="principal-texto">
                      {u.nombres} {u.apellidos}
                    </span>
                    <small>{u.email}</small>
                  </td>
                  <td>{ROL_TEXTO[u.rol]}</td>
                  <td>{u.area?.codigo ?? '—'}</td>
                  <td>{u.ultimoAcceso ? fechaHora(u.ultimoAcceso) : 'Nunca'}</td>
                  <td>{u.activo ? <span className="badge badge-ok">✓ Activo</span> : <span className="badge badge-neutro">Inactivo</span>}</td>
                  <td>
                    <div className="fila-botones">
                      <button type="button" className="btn btn-chico" onClick={() => setEditando(u)}>
                        Editar
                      </button>
                      <button type="button" className="btn btn-chico" onClick={() => restablecer(u)}>
                        Restablecer contraseña
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editando && <FormUsuario usuario={editando === 'nuevo' ? null : editando} onClose={() => setEditando(null)} />}
      {porRestablecer && (
        <ModalConfirmar
          titulo="Restablecer contraseña"
          mensaje={`¿Restablecer la contraseña de ${porRestablecer.nombres} ${porRestablecer.apellidos}? Se generará una contraseña temporal y la actual dejará de servir.`}
          boton="Sí, restablecer"
          peligro={false}
          onConfirmar={() => {
            hacerRestablecer(porRestablecer);
            setPorRestablecer(null);
          }}
          onClose={() => setPorRestablecer(null)}
        />
      )}
      {temporal && (
        <Modal titulo="Contraseña temporal" onClose={() => setTemporal(null)}>
          <div className="apilar">
            <Alerta tipo="aviso">Entregue esta contraseña a la persona; no volverá a mostrarse. Deberá cambiarla al ingresar.</Alerta>
            <p>
              Usuario: <strong>{temporal.email}</strong>
            </p>
            <p style={{ fontSize: '1.4rem', fontFamily: 'monospace', userSelect: 'all' }}>{temporal.password}</p>
            <div className="form-acciones">
              <button type="button" className="btn btn-primario" onClick={() => setTemporal(null)}>
                Listo
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
