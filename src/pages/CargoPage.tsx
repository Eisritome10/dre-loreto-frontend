import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { api } from '../api';
import { fecha, nombreCompleto, ORIGEN_TEXTO } from '../format';
import type { DocumentoDetalle } from '../types';
import { Alerta, Cargando, Encabezado } from '../ui';

/** Cargo de recepción imprimible: se entrega a quien presenta el trámite, con el código para consultarlo. */
export default function CargoPage() {
  const { id = '' } = useParams();
  const { data: doc, isPending, error } = useQuery({ queryKey: ['documento', id], queryFn: () => api<DocumentoDetalle>(`/documents/${id}`) });
  const [qr, setQr] = useState('');

  const urlConsulta = `${window.location.origin}/consulta`;
  const codigo = doc?.codigoSeguimiento ?? '';

  useEffect(() => {
    if (!codigo) return;
    QRCode.toDataURL(`${urlConsulta}?codigo=${codigo}`, { margin: 1, width: 220 }).then(setQr, () => setQr(''));
  }, [codigo, urlConsulta]);

  if (isPending) return <Cargando />;
  if (error) return <Alerta>{error.message}</Alerta>;
  if (!doc) return null;
  if (!codigo) return <Alerta tipo="aviso">Este documento no tiene código de seguimiento (se importó del Excel).</Alerta>;

  return (
    <>
      <div className="no-imprimir">
        <p style={{ marginBottom: '0.5rem' }}>
          <Link to={`/documentos/${doc.id}`}>‹ Volver al documento</Link>
        </p>
        <Encabezado
          titulo="Cargo de recepción"
          subtitulo="Imprímalo y entréguelo a quien presentó el trámite. Con el código podrá consultar el avance sin venir a la oficina."
          acciones={
            <button type="button" className="btn btn-primario" onClick={() => window.print()}>
              Imprimir cargo
            </button>
          }
        />
        {doc.correoContacto && <Alerta tipo="info">Se enviaron avisos a {doc.correoContacto}. Recibirá un correo cuando el trámite se derive, se atienda o esté listo para recoger.</Alerta>}
      </div>

      <article className="cargo" aria-label="Cargo de recepción">
        <header className="cargo-cab">
          <img src="/logo-drel.jpeg" alt="" width={64} height={64} />
          <div>
            <strong>DIRECCIÓN REGIONAL DE EDUCACIÓN DE LORETO</strong>
            <div>{doc.area.nombre}</div>
          </div>
          <div className="cargo-titulo">CARGO DE RECEPCIÓN</div>
        </header>

        <dl className="datos">
          <div>
            <dt>Registro N°</dt>
            <dd>
              {doc.numeroRegistro} / {doc.anio}
            </dd>
          </div>
          <div>
            <dt>Fecha de ingreso</dt>
            <dd>{fecha(doc.fechaIngreso)}</dd>
          </div>
          <div>
            <dt>Tipo</dt>
            <dd>
              {doc.tipoDocumento.nombre} ({ORIGEN_TEXTO[doc.origen]})
            </dd>
          </div>
          <div>
            <dt>N° del documento</dt>
            <dd>{doc.numeroDocumento ?? '—'}</dd>
          </div>
          {doc.numeroExpediente && (
            <div>
              <dt>N° de expediente</dt>
              <dd>{doc.expedienteTexto}</dd>
            </div>
          )}
          <div>
            <dt>Carpeta física</dt>
            <dd>{doc.carpetaFisica}</dd>
          </div>
          <div>
            <dt>Presentado por</dt>
            <dd>{doc.remitente ?? '—'}</dd>
          </div>
          <div className="completo">
            <dt>Asunto</dt>
            <dd>{doc.asunto}</dd>
          </div>
          <div>
            <dt>Recibido por</dt>
            <dd>{nombreCompleto(doc.creadoPor)}</dd>
          </div>
        </dl>

        <section className="cargo-codigo" aria-label="Código de seguimiento">
          <div>
            <div className="cargo-codigo-etiqueta">Código de seguimiento</div>
            <div className="cargo-codigo-valor" aria-label={codigo.split('').join(' ')}>
              {codigo}
            </div>
            <p>
              Consulte el estado de su trámite en <strong>{urlConsulta.replace(/^https?:\/\//, '')}</strong> con este código, o escaneando el QR. Conserve este cargo: lo necesitará para recoger su documento.
            </p>
          </div>
          {qr && <img src={qr} alt={`Código QR para consultar el trámite ${codigo}`} width={110} height={110} />}
        </section>

        <footer className="cargo-firma">
          <div>Sello y firma de quien recibe</div>
        </footer>
      </article>
    </>
  );
}
