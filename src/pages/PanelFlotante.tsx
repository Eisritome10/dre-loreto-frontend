import { useA11y, type Tamano, type Tema } from '../a11y';

/** Controles de apariencia para pantallas sin sesión (acceso y consulta pública). */
export function PanelAccesibilidadFlotante() {
  const { tema, setTema, tamano, setTamano } = useA11y();
  return (
    <div style={{ position: 'fixed', top: '0.75rem', right: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', zIndex: 20 }}>
      <label className="solo-lectores" htmlFor="sel-tema">
        Apariencia
      </label>
      <select id="sel-tema" style={{ width: 'auto' }} value={tema} onChange={(e) => setTema(e.target.value as Tema)}>
        <option value="claro">Claro</option>
        <option value="oscuro">Oscuro</option>
        <option value="contraste">Alto contraste</option>
      </select>
      <label className="solo-lectores" htmlFor="sel-tamano">
        Tamaño de letra
      </label>
      <select id="sel-tamano" style={{ width: 'auto' }} value={tamano} onChange={(e) => setTamano(e.target.value as Tamano)}>
        <option value="normal">Letra normal</option>
        <option value="grande">Letra grande</option>
        <option value="muygrande">Letra muy grande</option>
      </select>
    </div>
  );
}
