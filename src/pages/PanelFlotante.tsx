import { useA11y, type Tamano, type Tema } from '../a11y';

/** Icono de contraste: medio círculo lleno, para el tema. */
function IconoTema() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
    </svg>
  );
}

/** Icono de texto: una "A" grande y una pequeña, para el tamaño de letra. */
function IconoLetra() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M3 19 8 6l5 13M4.9 14.2h6.2" />
      <path d="M16 19l2.2-6.5L20.5 19M17.2 16.6h2.6" />
    </svg>
  );
}

/** Controles de apariencia para pantallas sin sesión (acceso y consulta pública). */
export function PanelAccesibilidadFlotante() {
  const { tema, setTema, tamano, setTamano } = useA11y();
  return (
    <div className="panel-apariencia">
      <label className="control-icono">
        <IconoTema />
        <span className="solo-lectores">Apariencia</span>
        <select value={tema} onChange={(e) => setTema(e.target.value as Tema)}>
          <option value="claro">Claro</option>
          <option value="oscuro">Oscuro</option>
          <option value="contraste">Alto contraste</option>
        </select>
      </label>
      <label className="control-icono">
        <IconoLetra />
        <span className="solo-lectores">Tamaño de letra</span>
        <select value={tamano} onChange={(e) => setTamano(e.target.value as Tamano)}>
          <option value="normal">Letra normal</option>
          <option value="grande">Letra grande</option>
          <option value="muygrande">Letra muy grande</option>
        </select>
      </label>
    </div>
  );
}
