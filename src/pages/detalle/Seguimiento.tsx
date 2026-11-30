import { fecha, fechaHora, nombreCompleto } from '../../format';
import type { DocumentoDetalle, Derivacion } from '../../types';
import { Alerta } from '../../ui';

/** Nombre de a quién está asignada una derivación: la persona, o la oficina si no hay persona. */
function destinoDe(d: Derivacion): string {
  if (d.aUsuario) return nombreCompleto(d.aUsuario);
  return d.aArea ? `la oficina ${d.aArea.codigo}` : 'el destinatario';
}

/**
 * Qué conviene hacer ahora con el documento. Se calcula con los datos del propio documento:
 * es una sugerencia, no reemplaza las acciones de la pantalla.
 */
export function siguientePaso(doc: DocumentoDetalle): string | null {
  if (doc.estado === 'ANULADO') return null;
  if (doc.pendienteNumeracion) return 'Está firmado: asigne el número antes de seguir con el trámite.';
  if (doc.estado === 'ARCHIVADO') return doc.entregadoEn ? 'Trámite cerrado y entregado. No requiere más acciones.' : 'Trámite archivado. Puede reabrirlo si vuelve a necesitarse.';
  if (doc.entregadoEn) return 'Entregado al ciudadano. Archive el documento si ya no requiere seguimiento.';
  if (doc.listoParaRecoger) return 'Listo para recoger. Registre la entrega cuando lo recoja la persona autorizada.';

  const abiertas = doc.derivaciones.filter((d) => ['PENDIENTE', 'RECIBIDA', 'EN_ESPERA'].includes(d.estado));
  const pendiente = abiertas.find((d) => d.estado === 'PENDIENTE');
  if (pendiente) return `Esperando que ${destinoDe(pendiente)} reciba el documento${pendiente.fechaLimite ? ` (plazo ${fecha(pendiente.fechaLimite)})` : ''}.`;
  const enAtencion = abiertas.find((d) => d.estado === 'RECIBIDA');
  if (enAtencion) return `En atención en ${destinoDe(enAtencion)}${enAtencion.fechaLimite ? `. Plazo: ${fecha(enAtencion.fechaLimite)}` : ''}.`;
  const esperando = abiertas.find((d) => d.estado === 'EN_ESPERA');
  if (esperando) return `Pendiente del visto bueno de ${destinoDe(esperando)} antes de continuar.`;

  if (doc.estado === 'ATENDIDO') return 'Atendido. Marque el documento como listo para recoger o archívelo si no hace falta entregarlo.';
  if (doc.derivaciones.length === 0) return 'Aún no tiene destino. Derívelo a una persona o a una oficina.';
  return null;
}

export function SiguientePaso({ doc }: { doc: DocumentoDetalle }) {
  const texto = siguientePaso(doc);
  if (!texto) return null;
  return (
    <section className="tarjeta siguiente-paso" aria-labelledby="t-siguiente">
      <h2 id="t-siguiente">Siguiente paso sugerido</h2>
      <p>{texto}</p>
    </section>
  );
}

interface Hito {
  cuando: string;
  texto: string;
  detalle?: string;
  soloFecha?: boolean;
}

/** Hitos del trámite en orden cronológico, tomados de sus fechas y derivaciones. */
export function hitosDe(doc: DocumentoDetalle): Hito[] {
  // La fecha de ingreso es solo día: se muestra sin hora para no desplazarla al día anterior
  const hitos: Hito[] = [{ cuando: doc.fechaIngreso, texto: 'Ingresó a la oficina', soloFecha: true }];
  for (const d of doc.derivaciones) {
    hitos.push({ cuando: d.fecha, texto: `Derivado a ${destinoDe(d)}`, detalle: d.indicaciones ?? undefined });
    if (d.fechaRecepcion) hitos.push({ cuando: d.fechaRecepcion, texto: `Recibido por ${destinoDe(d)}` });
    if (d.fechaAtencion) hitos.push({ cuando: d.fechaAtencion, texto: 'Dado por atendido', detalle: d.respuesta ?? undefined });
    if (d.estado === 'DEVUELTA') hitos.push({ cuando: d.fecha, texto: `Devuelto por ${destinoDe(d)}`, detalle: d.respuesta ?? undefined });
  }
  if (doc.numeradoEn) hitos.push({ cuando: doc.numeradoEn, texto: 'Firmado y numerado' });
  if (doc.listoEn) hitos.push({ cuando: doc.listoEn, texto: 'Listo para recoger' });
  if (doc.entregadoEn) hitos.push({ cuando: doc.entregadoEn, texto: `Entregado${doc.entregadoA ? ` a ${doc.entregadoA}` : ''}` });
  if (doc.estado === 'ARCHIVADO') hitos.push({ cuando: doc.actualizadoEn ?? doc.creadoEn, texto: 'Archivado' });
  if (doc.estado === 'ANULADO') hitos.push({ cuando: doc.actualizadoEn ?? doc.creadoEn, texto: 'Anulado', detalle: doc.anuladoMotivo ?? undefined });
  return hitos.sort((a, b) => new Date(a.cuando).getTime() - new Date(b.cuando).getTime());
}

export function LineaDeTiempo({ doc }: { doc: DocumentoDetalle }) {
  const hitos = hitosDe(doc);
  return (
    <section className="tarjeta" aria-labelledby="t-linea">
      <h2 id="t-linea">Línea de tiempo</h2>
      {hitos.length <= 1 && <Alerta tipo="info">Todavía no hay movimientos además del ingreso.</Alerta>}
      <ol className="linea-tiempo">
        {hitos.map((h, i) => (
          <li key={`${h.cuando}-${i}`}>
            <time dateTime={h.cuando}>{h.soloFecha ? fecha(h.cuando) : fechaHora(h.cuando)}</time>
            <strong>{h.texto}</strong>
            {h.detalle && <small>{h.detalle}</small>}
          </li>
        ))}
      </ol>
    </section>
  );
}
