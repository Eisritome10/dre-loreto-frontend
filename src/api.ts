const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api/v1';
const TOKEN_KEY = 'drel.token';

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (t: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, t);
    } catch {
      /* sin almacenamiento: la sesión dura lo que dure la pestaña */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* noop */
    }
  },
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: Record<string, unknown>,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

function url(path: string, query?: Query) {
  const q = new URLSearchParams();
  Object.entries(query ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
  });
  const s = q.toString();
  return `${BASE}${path}${s ? `?${s}` : ''}`;
}

async function leerError(res: Response): Promise<ApiError> {
  let data: Record<string, unknown> | undefined;
  try {
    data = await res.json();
  } catch {
    /* sin cuerpo JSON */
  }
  const m = data?.message;
  const mensaje = Array.isArray(m) ? m.join('. ') : typeof m === 'string' ? m : 'Ocurrió un error inesperado. Intente de nuevo.';
  return new ApiError(res.status, mensaje, data);
}

export async function api<T>(path: string, opts: { method?: string; body?: unknown; query?: Query } = {}): Promise<T> {
  const token = tokenStore.get();
  let res: Response;
  try {
    res = await fetch(url(path, opts.query), {
      method: opts.method ?? 'GET',
      headers: { ...(opts.body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. Revise su conexión e intente de nuevo.');
  }
  if (res.status === 401 && token && !path.startsWith('/auth/login')) {
    tokenStore.clear();
    window.dispatchEvent(new Event('drel:sesion-expirada'));
  }
  if (!res.ok) throw await leerError(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

/** Sube un archivo (multipart, campo "archivo"). */
export async function subirArchivo<T>(path: string, archivo: File): Promise<T> {
  const token = tokenStore.get();
  const fd = new FormData();
  fd.append('archivo', archivo);
  let res: Response;
  try {
    res = await fetch(url(path), { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. Revise su conexión e intente de nuevo.');
  }
  if (!res.ok) throw await leerError(res);
  return (await res.json()) as T;
}

/** Abre un archivo protegido en otra pestaña (el navegador no puede enviar el token en un enlace directo). */
export async function abrirArchivo(path: string) {
  const token = tokenStore.get();
  const res = await fetch(url(path), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw await leerError(res);
  const blobUrl = URL.createObjectURL(await res.blob());
  window.open(blobUrl, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}

/** Descarga un archivo autenticado (p. ej. el Excel) y lo guarda con el nombre indicado. */
export async function descargar(path: string, query: Query, nombre: string) {
  const token = tokenStore.get();
  const res = await fetch(url(path, query), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw await leerError(res);
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(a.href);
}
