import type { Estado, EstadoDerivacion, Origen, Rol, Semaforo } from './types';

/** Fechas de columnas "date" llegan como ISO; se toman los 10 primeros caracteres para evitar desfases de zona horaria. */
export function fecha(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export function fechaHora(iso: string | null | undefined): string {
  if (!iso) return '—';
  // Mismo formato de fecha que `fecha()` (año completo), con la hora de Lima
  return new Date(iso).toLocaleString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Lima' });
}

/** Fecha de hoy en Lima, formato AAAA-MM-DD (valor por defecto de los campos de fecha). */
export function hoyLima(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
}

/** El expediente se muestra como correlativo/año (ej. 1234/2026). */
export function expediente(numero: string | null | undefined, anio: number): string | null {
  if (!numero) return null;
  return /^\d+$/.test(numero) ? `${numero}/${anio}` : numero;
}

export function tamanoLegible(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export const nombreCompleto = (p?: { nombres: string; apellidos: string } | null) => (p ? `${p.nombres} ${p.apellidos}` : '—');

export const ESTADO_TEXTO: Record<Estado, string> = {
  REGISTRADO: 'Registrado',
  DERIVADO: 'Derivado',
  EN_ATENCION: 'En atención',
  ATENDIDO: 'Atendido',
  ARCHIVADO: 'Archivado',
  ANULADO: 'Anulado',
};

export const ESTADO_DERIVACION_TEXTO: Record<EstadoDerivacion, string> = {
  EN_ESPERA: 'En espera',
  PENDIENTE: 'Por recibir',
  RECIBIDA: 'Recibido',
  ATENDIDA: 'Atendido',
  DEVUELTA: 'Devuelto',
};

export const ORIGEN_TEXTO: Record<Origen, string> = { EXTERNO: 'Externo', INTERNO: 'Interno', EMITIDO: 'Emitido' };

export const ROL_TEXTO: Record<Rol, string> = {
  ADMIN: 'Administrador',
  SECRETARIA: 'Secretaría',
  DIRECTOR: 'Director',
  ESPECIALISTA: 'Especialista',
  CONSULTA: 'Solo consulta',
  MESA_PARTES: 'Mesa de Partes',
};

export const SEMAFORO_TEXTO: Record<Semaforo, string> = {
  SIN_PLAZO: 'Sin plazo',
  EN_PLAZO: 'En plazo',
  POR_VENCER: 'Por vencer',
  VENCIDO: 'Vencido',
};

export const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export const ACCION_TEXTO: Record<string, string> = {
  REGISTRAR: 'Registró el documento',
  MODIFICAR: 'Modificó datos',
  DERIVAR: 'Derivó el documento',
  RECIBIR: 'Recibió el documento',
  ATENDER: 'Marcó como atendido',
  DEVOLVER: 'Devolvió el documento',
  ARCHIVAR: 'Archivó el documento',
  CIRCUITO: 'Inició un circuito de vistos buenos',
  PASO_ACTIVADO: 'Pasó a la siguiente oficina del circuito',
  NUMERAR: 'Asignó el número al documento firmado',
  ADJUNTAR: 'Adjuntó un archivo',
  ELIMINAR_ADJUNTO: 'Eliminó un archivo adjunto',
  LISTO: 'Marcó el documento como listo para recoger',
  LISTO_QUITADO: 'Quitó la marca de listo para recoger',
  ANULAR: 'Anuló el documento',
  LOGIN: 'Inició sesión',
  CREAR: 'Creó un registro',
  ACTUALIZAR: 'Actualizó un registro',
  CAMBIO_PASSWORD: 'Cambió su contraseña',
  RESTABLECER_PASSWORD: 'Restableció una contraseña',
};
