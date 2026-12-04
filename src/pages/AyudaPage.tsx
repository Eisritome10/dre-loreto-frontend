import { useAuth } from '../auth';
import { ROL_TEXTO } from '../format';
import type { Rol } from '../types';
import { Encabezado } from '../ui';

// El perfil de especialista se retiró: ya no aparece en la ayuda
type RolActivo = Exclude<Rol, 'ESPECIALISTA'>;
const PERFILES: Record<RolActivo, string[]> = {
  ADMIN: [
    'Administra usuarios, áreas, tipos de documento, numeración, feriados y remitentes.',
    'Ve todos los documentos de la institución y puede registrar en cualquier oficina.',
    'Puede anular documentos, archivar, reabrir y registrar la entrega.',
  ],
  DIRECTOR: [
    'Ve todos los documentos y los reportes.',
    'Recibe derivaciones y puede derivar a cualquier persona u oficina.',
    'Puede archivar, reabrir, registrar entregas y anular documentos.',
  ],
  SECRETARIA: [
    'Registra documentos de su oficina y los deriva a otras oficinas o a la jefatura.',
    'Recibe y atiende lo dirigido a su oficina: da por atendido, devuelve o deriva.',
    'Ve los documentos de su oficina y los que le derivaron.',
    'Marca los documentos como listos para recoger y registra su entrega.',
    'Puede archivar y reabrir documentos. No administra usuarios ni catálogos.',
  ],
  MESA_PARTES: [
    'Registra documentos externos y les asigna el N° de expediente.',
    'Debe indicar a qué oficina se deriva cada documento.',
    'Marca los documentos listos para recoger y registra su entrega.',
  ],
  CONSULTA: [
    'Solo puede ver los documentos de su oficina. No registra, deriva ni modifica nada.',
  ],
};

const PANTALLAS: { titulo: string; texto: string }[] = [
  { titulo: 'Mi bandeja', texto: 'Documentos que le derivaron y siguen pendientes. Recibir confirma que los tiene; Dar por atendido cierra la derivación.' },
  { titulo: 'Documentos', texto: 'Busque por asunto, remitente, N° de documento, expediente o N° de registro. La búsqueda no distingue tildes.' },
  { titulo: 'Registrar documento', texto: 'Elija el origen. Para un remitente, escriba su nombre: si está en el catálogo, aparece como sugerencia.' },
  { titulo: 'Ficha del documento', texto: 'Muestra los datos, la siguiente acción sugerida, la línea de tiempo y las derivaciones. Las acciones disponibles dependen de su perfil.' },
  { titulo: 'Reportes', texto: 'Cifras por año, por rango de fechas y por oficina. Los plazos vencidos se cuentan en días hábiles.' },
  { titulo: 'Atajos de teclado', texto: '/ busca; Alt+N registra un documento; Alt+B abre la bandeja; Alt+D abre los documentos; Ctrl+Enter guarda un formulario. En la lista de documentos puede marcar varios recién registrados y derivarlos a la vez.' },
  { titulo: 'Plazos', texto: 'Se cuentan en días hábiles: no cuentan sábados, domingos ni los feriados registrados.' },
];

export default function AyudaPage() {
  const { user } = useAuth();
  const rol: RolActivo | undefined = user && user.rol !== 'ESPECIALISTA' ? user.rol : undefined;

  return (
    <>
      <Encabezado titulo="Ayuda" subtitulo="Qué puede hacer en el sistema y cómo usar cada pantalla." />

      {rol && (
        <section className="tarjeta" aria-labelledby="t-perfil" style={{ marginBottom: '1rem' }}>
          <h2 id="t-perfil">Su perfil: {ROL_TEXTO[rol]}</h2>
          <ul>
            {PERFILES[rol].map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="tarjeta" aria-labelledby="t-pantallas" style={{ marginBottom: '1rem' }}>
        <h2 id="t-pantallas">Cada pantalla</h2>
        <dl className="ayuda-lista">
          {PANTALLAS.map((p) => (
            <div key={p.titulo}>
              <dt>
                <strong>{p.titulo}</strong>
              </dt>
              <dd>{p.texto}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="tarjeta" aria-labelledby="t-otros">
        <h2 id="t-otros">Otros perfiles</h2>
        {(Object.keys(PERFILES) as RolActivo[])
          .filter((r) => r !== rol)
          .map((r) => (
            <details key={r} style={{ marginBottom: '0.5rem' }}>
              <summary>{ROL_TEXTO[r]}</summary>
              <ul>
                {PERFILES[r].map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </details>
          ))}
      </section>
    </>
  );
}
