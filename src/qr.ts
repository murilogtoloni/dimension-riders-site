import { encode } from 'uqr';

/** Margem branca em módulos exigida pela norma do QR (ISO/IEC 18004): sem ela, câmeras falham em fundo escuro. */
export const QR_QUIET_ZONE = 4;

export interface QrSvg {
  /** Lado do desenho em módulos, já com a margem. */
  size: number;
  /** Caminho SVG com um retângulo por sequência horizontal de módulos escuros. */
  path: string;
}

/**
 * Gera o QR code no build (sem script no cliente nem serviço externo). Correção M (15%): aguenta reflexo e moiré da
 * câmera apontada para a tela. O desenho sai como um `<path>` só, em coordenadas de módulo.
 */
export function qrSvg(text: string): QrSvg {
  const { data, size } = encode(text, { ecc: 'M', border: 0 });
  const parts: string[] = [];
  data.forEach((row, y) => {
    let x = 0;
    while (x < size) {
      if (!row[x]) { x++; continue; }
      const start = x;
      while (x < size && row[x]) x++;
      parts.push(`M${start + QR_QUIET_ZONE} ${y + QR_QUIET_ZONE}h${x - start}v1h${start - x}z`);
    }
  });
  return { size: size + QR_QUIET_ZONE * 2, path: parts.join('') };
}
