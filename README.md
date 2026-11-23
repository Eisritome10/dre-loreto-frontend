# dre-loreto-frontend

Interfaz web del **Sistema de Trámite Documentario de la DRE Loreto** (proyecto RSO *"Transformación digital inclusiva"*). Consume la API [dre-loreto-api](https://github.com/Eisritome10/dre-loreto-api).

Stack: React 19 · TypeScript · Vite · React Router · TanStack Query. Sin librerías de componentes: los estilos son propios (`src/styles.css`) con los colores del escudo de la DRE Loreto.

## Pantallas

| Ruta | Para qué sirve | Quién la ve |
|---|---|---|
| `/login` | Ingreso del personal | Todos |
| `/consulta` | Consulta pública del estado de un expediente, sin sesión ni datos personales | Ciudadanía |
| `/` | Inicio con contadores: por recibir, en atención, por vencer, vencidos | Todos |
| `/bandeja` | Mis pendientes: recibir, atender o devolver | Todos |
| `/documentos` | Listado con búsqueda, filtros y exportación a Excel | Todos |
| `/documentos/nuevo` | Registro de documentos externos, internos y emitidos (numeración automática) | Todos menos Consulta |
| `/documentos/:id` | Detalle, derivación, historial, modificar, archivar y anular | Según perfil |
| `/reportes` | Indicadores del año | Admin, Director, Secretaría |
| `/admin/*` | Usuarios, áreas, tipos de documento y auditoría | Admin (auditoría también Director) |

## Accesibilidad e inclusión

Surgen del levantamiento de requerimientos (fatiga visual, carga mental, navegación sin mouse):

- **Apariencia** claro, oscuro y **alto contraste**, y **tres tamaños de letra** (panel *Accesibilidad*, se recuerdan en el navegador).
- **Teclado**: `Enter` pasa al siguiente campo, `Ctrl`+`Enter` guarda, `/` va a la búsqueda, `Alt`+`N` registra un documento. Enlace *Saltar al contenido* y foco siempre visible.
- **Estados con icono y texto**, no solo color (semáforo de plazos: en plazo, por vencer, vencido).
- **Avisos** anunciados a lectores de pantalla (`aria-live`), con tono opcional al guardar o ante un error.
- **Panel personal** con contadores simples en lugar de listas largas.
- Respeta `prefers-reduced-motion` y `prefers-color-scheme`.
- Diálogos con el elemento nativo `<dialog>` (atrapa el foco y se cierra con `Esc`).

## Requisitos

- Node.js 22 o superior
- La API en `http://localhost:3000` (ver su README)

## Puesta en marcha (solo local)

```bash
npm install
npm run dev          # http://localhost:5174 (el puerto 5173 suele estar ocupado)
```

En desarrollo, Vite reenvía `/api` a `http://localhost:3000`, así que no hace falta configurar CORS.

Con Docker (sirve la compilación con nginx en <http://localhost:8080>):

```bash
docker compose up -d --build
```

Los usuarios de prueba se crean con el seed de la API; sus correos y contraseñas locales están en `.env.example` de ese repositorio.

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Verificación de tipos y compilación |
| `npm run lint` | Verificación de tipos |
| `npm run preview` | Sirve la compilación |

## Configuración

`VITE_API_URL` (ver `.env.example`): URL base de la API. Por defecto `/api/v1`. Se incrusta al compilar.
