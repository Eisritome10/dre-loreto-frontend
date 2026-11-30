import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth';
import type { Rol } from './types';
import { Cargando } from './ui';
import Layout from './Layout';
import LoginPage from './pages/LoginPage';
import ConsultaPublicaPage from './pages/ConsultaPublicaPage';
import CambiarPasswordPage from './pages/CambiarPasswordPage';
import InicioPage from './pages/InicioPage';
import BandejaPage from './pages/BandejaPage';
import DocumentosPage from './pages/DocumentosPage';
import NuevoDocumentoPage from './pages/NuevoDocumentoPage';
import DetalleDocumentoPage from './pages/DetalleDocumentoPage';
import CargoPage from './pages/CargoPage';
import ReportesPage from './pages/ReportesPage';
import UsuariosPage from './pages/admin/UsuariosPage';
import AreasPage from './pages/admin/AreasPage';
import TiposPage from './pages/admin/TiposPage';
import NumeracionPage from './pages/admin/NumeracionPage';
import FeriadosPage from './pages/admin/FeriadosPage';
import AuditoriaPage from './pages/admin/AuditoriaPage';
import InstitucionesPage from './pages/InstitucionesPage';
import AyudaPage from './pages/AyudaPage';

function RequireAuth() {
  const { user, cargando } = useAuth();
  if (cargando) return <Cargando texto="Verificando sesión…" />;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function RequireRole({ roles }: { roles: Rol[] }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.rol)) return <Navigate to="/" replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/consulta" element={<ConsultaPublicaPage />} />
      <Route element={<RequireAuth />}>
        <Route path="/cambiar-password" element={<CambiarPasswordPage />} />
        <Route element={<Layout />}>
          <Route index element={<InicioPage />} />
          <Route path="bandeja" element={<BandejaPage />} />
          <Route path="ayuda" element={<AyudaPage />} />
          <Route path="documentos" element={<DocumentosPage />} />
          <Route element={<RequireRole roles={['ADMIN', 'SECRETARIA', 'DIRECTOR', 'ESPECIALISTA', 'MESA_PARTES']} />}>
            <Route path="documentos/nuevo" element={<NuevoDocumentoPage />} />
          </Route>
          <Route path="documentos/:id" element={<DetalleDocumentoPage />} />
          <Route path="documentos/:id/cargo" element={<CargoPage />} />
          <Route element={<RequireRole roles={['ADMIN', 'SECRETARIA', 'DIRECTOR', 'MESA_PARTES']} />}>
            <Route path="instituciones" element={<InstitucionesPage />} />
          </Route>
          <Route element={<RequireRole roles={['ADMIN', 'SECRETARIA', 'DIRECTOR']} />}>
            <Route path="reportes" element={<ReportesPage />} />
          </Route>
          <Route element={<RequireRole roles={['ADMIN']} />}>
            <Route path="admin/usuarios" element={<UsuariosPage />} />
            <Route path="admin/areas" element={<AreasPage />} />
            <Route path="admin/tipos" element={<TiposPage />} />
            <Route path="admin/numeracion" element={<NumeracionPage />} />
            <Route path="admin/feriados" element={<FeriadosPage />} />
          </Route>
          <Route element={<RequireRole roles={['ADMIN', 'DIRECTOR']} />}>
            <Route path="admin/auditoria" element={<AuditoriaPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
