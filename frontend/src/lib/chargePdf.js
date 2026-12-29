import pdfLogo from './pdfLogo';

const safe = value => String(value ?? '').replace(/[^\x20-\xff]/g, '?').replace(/([\\()])/g, '\\$1');

// A monthly statement can have many services, so keep rows on separate pages.
export function chargePdf({ charge, contract, property, tenant, period, issued, dateLabel, money }) {
  const lines = [{ label: 'Alquiler', amount: charge.rent_amount }, ...(charge.utility_lines || []).map(line => ({ label: line.description, amount: line.amount }))];
  const extra = Math.round((Number(charge.other_charges) - (charge.utility_lines || []).reduce((sum, line) => sum + Number(line.amount), 0)) * 100) / 100;
  if (extra) lines.push({ label: 'Otros cargos', amount: extra });
  if (Number(charge.discounts)) lines.push({ label: 'Descuentos', amount: charge.discounts, deduction: true });
  const pages = [];
  const perPage = 12;
  const chunks = Array.from({ length: Math.ceil(lines.length / perPage) }, (_, i) => lines.slice(i * perPage, (i + 1) * perPage));
  const logo = atob(pdfLogo);
  for (const [pageIndex, chunk] of chunks.entries()) {
    const c = [];
    const text = (x, y, size, value, bold = false, color = '0.12 0.17 0.23') => c.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${color} rg ${x} ${y} Td (${safe(value)}) Tj ET`);
    const rect = (x, y, w, h, color) => c.push(`${color} rg ${x} ${y} ${w} ${h} re f`);
    const rule = y => c.push(`0.86 0.89 0.92 RG 48 ${y} m 547 ${y} l S`);
    c.push('q 120 0 0 54 48 771 cm /Logo Do Q');
    text(370, 803, 9, 'DETALLE DE MENSUALIDAD', true, '0.10 0.31 0.52');
    text(370, 785, 9, `Emitido: ${dateLabel(issued)}`);
    text(370, 770, 9, `Referencia #${charge.id}`);
    rule(758);
    text(48, 727, 22, 'Detalle de alquiler', true);
    text(48, 707, 11, period, true, '0.10 0.31 0.52');
    rect(48, 619, 499, 69, '0.96 0.97 0.98');
    text(60, 668, 9, 'INQUILINO', true, '0.36 0.42 0.48');
    text(60, 650, 11, String(tenant).slice(0, 38), true);
    text(60, 633, 10, `Inmueble: ${String(property).slice(0, 40)}`);
    text(330, 668, 9, 'VENCIMIENTO', true, '0.36 0.42 0.48');
    text(330, 650, 11, dateLabel(charge.due_date), true);
    if (charge.billing_start && charge.billing_end) text(330, 633, 9, `${dateLabel(charge.billing_start)} al ${dateLabel(charge.billing_end)}`);
    text(48, 596, 10, pageIndex ? 'CONCEPTOS (continuación)' : 'CONCEPTOS', true, '0.10 0.31 0.52');
    text(415, 596, 10, `IMPORTE (${contract.currency})`, true, '0.10 0.31 0.52');
    rule(586);
    let y = 565;
    for (const line of chunk) {
      text(48, y, 10, String(line.label).slice(0, 55));
      text(415, y, 10, `${line.deduction ? '- ' : ''}${money(line.amount, contract.currency)}`, true);
      y -= 24; rule(y + 11);
    }
    if (pageIndex === chunks.length - 1) {
      y -= 8;
      rect(48, y - 56, 499, 58, '0.94 0.96 0.98');
      text(60, y - 19, 11, 'Total del mes', true);
      text(415, y - 19, 12, money(charge.total_amount, contract.currency), true);
      text(60, y - 40, 11, 'Importe pendiente', true, '0.10 0.31 0.52');
      text(415, y - 40, 12, money(charge.outstanding_balance, contract.currency), true, '0.10 0.31 0.52');
      y -= 80;
      if (contract.collection_alias) { text(48, y, 10, `Alias: ${contract.collection_alias}`); y -= 16; }
      if (contract.collection_cbu) { text(48, y, 10, `CBU: ${contract.collection_cbu}`); }
    }
    rule(65);
    text(48, 48, 9, 'Bricks Bienes Raíces · Detalle administrativo');
    text(472, 48, 9, `Página ${pageIndex + 1} de ${chunks.length}`);
    pages.push(c.join('\n'));
  }
  const objects = [null, null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>', `<< /Type /XObject /Subtype /Image /Width 600 /Height 271 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.length} >>\nstream\n${logo}\nendstream`];
  const pageRefs = [];
  for (const stream of pages) {
    const pageId = objects.length + 1, streamId = pageId + 1;
    pageRefs.push(`${pageId} 0 R`);
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Logo 5 0 R >> >> /Contents ${streamId} 0 R >>`, `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  }
  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Kids [${pageRefs.join(' ')}] /Count ${pages.length} >>`;
  let pdf = '%PDF-1.4\n', offsets = [0];
  objects.forEach((object, index) => { offsets.push(pdf.length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach(offset => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([Uint8Array.from(pdf, char => char.charCodeAt(0))], { type: 'application/pdf' });
}
