export type Rol = 'ADMIN' | 'SECRETARIA' | 'DIRECTOR' | 'ESPECIALISTA' | 'CONSULTA' | 'MESA_PARTES';
export type Origen = 'EXTERNO' | 'INTERNO' | 'EMITIDO';
export type Estado = 'REGISTRADO' | 'DERIVADO' | 'EN_ATENCION' | 'ATENDIDO' | 'ARCHIVADO' | 'ANULADO';
export type EstadoDerivacion = 'EN_ESPERA' | 'PENDIENTE' | 'RECIBIDA' | 'ATENDIDA' | 'DEVUELTA';
export type Semaforo = 'SIN_PLAZO' | 'EN_PLAZO' | 'POR_VENCER' | 'VENCIDO';
export type Prioridad = 'NORMAL' | 'URGENTE';

export interface AreaRef { id: string; codigo: string; nombre: string }
export interface Area extends AreaRef { sigla: string; activo: boolean; esMesaPartes: boolean }

/** Dónde está el documento ahora. */
export interface Ubicacion { area: string; areaNombre: string; persona: string | null; situacion: string }
export interface PersonaRef { id: string; nombres: string; apellidos: string }

export interface Usuario {
  id: string;
  email: string;
  nombres: string;
  apellidos: string;
  rol: Rol;
  areaId: string | null;
  area?: AreaRef | null;
  activo?: boolean;
  debeCambiarPassword?: boolean;
  ultimoAcceso?: string | null;
}

export interface UsuarioOpcion extends PersonaRef { rol: Rol; areaId: string | null }

export interface TipoDocumento {
  id: string;
  codigo: string;
  nombre: string;
  prefijo: string;
  generaNumeracion: boolean;
  numeraAlFirmar: boolean;
  activo: boolean;
}

export interface Documento {
  id: string;
  origen: Origen;
  anio: number;
  numeroRegistro: number;
  numeroDocumento: string | null;
  fechaIngreso: string;
  fechaDocumento: string | null;
  fechaMesaPartes: string | null;
  numeradoEn: string | null;
  entregadoEn: string | null;
  respondeAId: string | null;
  entregadoA: string | null;
  correlativo: number | null;
  ubicacionActual?: Ubicacion;
  remitente: string | null;
  destinatario: string | null;
  asunto: string;
  referencia: string | null;
  registroExterno: string | null;
  numeroExpediente: string | null;
  proveido: string | null;
  observacion: string | null;
  firmadoPor: string | null;
  estado: Estado;
  prioridad: Prioridad;
  anuladoMotivo: string | null;
  origenImportacion: string | null;
  codigoSeguimiento: string | null;
  correoContacto: string | null;
  telefonoContacto: string | null;
  listoParaRecoger: boolean;
  listoEn: string | null;
  tipoDocumento: Pick<TipoDocumento, 'id' | 'codigo' | 'nombre' | 'prefijo'>;
  area: AreaRef;
  responsable: PersonaRef | null;
  creadoEn: string;
  actualizadoEn: string;
}

export interface Derivacion {
  id: string;
  documentoId: string;
  estado: EstadoDerivacion;
  fecha: string;
  fechaLimite: string | null;
  fechaRecepcion: string | null;
  fechaAtencion: string | null;
  indicaciones: string | null;
  respuesta: string | null;
  semaforo: Semaforo;
  dispuestoPor: string | null;
  oficioReferencia: string | null;
  orden: number | null;
  esVistoBueno: boolean;
  deUsuario: PersonaRef;
  aUsuario: PersonaRef | null;
  deArea: AreaRef | null;
  aArea: AreaRef | null;
}

export interface EventoHistorial {
  id: string;
  accion: string;
  fecha: string;
  detalle: Record<string, unknown> | null;
  usuario: { nombres: string; apellidos: string } | null;
}

export interface Adjunto {
  id: string;
  nombre: string;
  mime: string;
  tamano: number;
  creadoEn: string;
  subidoPor: { nombres: string; apellidos: string };
}

/** Oficio vinculado (origen o respuesta), solo con los datos que el usuario puede ver. */
export interface Vinculo {
  id: string;
  anio: number;
  numeroRegistro: number;
  numeroDocumento: string | null;
  asunto: string;
  origen: Origen;
  estado: Estado;
}

export interface DocumentoDetalle extends Documento {
  creadoPor: PersonaRef;
  /** Documento al que responde este oficio, si lo hay. */
  respondeA: Vinculo | null;
  /** Oficios que respondieron a este. */
  respuestas: Vinculo[];
  adjuntos: Adjunto[];
  ubicacionActual: Ubicacion;
  /** Etiqueta de la carpeta física: oficina y año. */
  carpetaFisica: string;
  /** Se numera cuando esté firmado (resoluciones). */
  pendienteNumeracion: boolean;
  expedienteTexto: string | null;
  derivaciones: Derivacion[];
  historial: EventoHistorial[];
}

export interface Pagina<T> { total: number; page: number; limit: number; items: T[] }

export interface ItemBandeja extends Derivacion {
  documento: Documento & { tipoDocumento: { nombre: string; prefijo: string } };
}

export interface ResumenMio {
  porRecibir: number;
  enAtencion: number;
  porVencer: number;
  vencidas: number;
  urgentes: number;
}

export interface Resumen {
  anio: number;
  total: number;
  pendientes: number;
  porEstado: Record<string, number>;
  porOrigen: Record<string, number>;
  porTipo: { tipo: string; total: number }[];
  porArea: { area: string; total: number }[];
  porMes: { mes: number; total: number }[];
  pendientesPorResponsable: { responsable: string; total: number }[];
  /** Derivaciones abiertas con el plazo vencido. */
  vencidasTotal: number;
  vencidasPorArea: { nombre: string; total: number }[];
  vencidasPorPersona: { nombre: string; total: number }[];
  tiempoPromedioAtencionDias: number | null;
}

export type TipoRemitente = 'INSTITUCION' | 'PERSONA';

export interface Institucion {
  id: string;
  tipo: TipoRemitente;
  nombre: string;
  codigoModular: string | null;
  ruc: string | null;
  dni: string | null;
  activo: boolean;
}

export interface Feriado {
  id: string;
  fecha: string;
  descripcion: string;
}

export interface AuditItem {
  id: string;
  accion: string;
  entidad: string;
  entidadId: string;
  detalle: Record<string, unknown> | null;
  fecha: string;
  usuario: { nombres: string; apellidos: string; email: string } | null;
}

export interface ConsultaPublica {
  codigoSeguimiento: string;
  listoParaRecoger: boolean;
  listoEn: string | null;
  ubicacionActual: string;
  numeroExpediente: string | null;
  anio: number;
  fechaIngreso: string;
  tipo: string;
  asunto: string;
  areaReceptora: string;
  estado: Estado;
  estadoTexto: string;
  movimientos: { fecha: string; descripcion: string; situacion: string }[];
}
