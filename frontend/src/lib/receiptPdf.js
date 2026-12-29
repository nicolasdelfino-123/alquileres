import pdfLogo from './pdfLogo';
// Generate a small, self-contained PDF from the same editable receipt data.
const safe = value => String(value ?? '').replace(/[^\x20-\xff]/g, '?').replace(/([\\()])/g, '\\$1');
export function receiptPdf({values, lines, amounts, total, currency, settlement, number, dateLabel, money, totalLabel}) {
  const content=[];
  const text=(x,y,size,value,bold=false,color='0.09 0.17 0.16')=>content.push(`BT /${bold?'F2':'F1'} ${size} Tf ${color} rg ${x} ${y} Td (${safe(value)}) Tj ET`);
  const rule=y=>content.push(`0.84 0.88 0.87 RG 48 ${y} m 547 ${y} l S`);
  content.push('q 120 0 0 54 48 777 cm /Logo Do Q');
  text(48,758,23,values.title,true);
  text(48,738,10,`${values.date ? `Fecha: ${dateLabel(values.date)}` : ''}${number ? `  |  Registro #${number}` : ''}`);
  text(48,700,11,`${settlement?'Propietario':'Inquilino'}: ${values.person}`,true);
  text(48,680,11,`Inmueble: ${values.property}`);
  text(48,660,11,`Período: ${values.period}`);
  rule(640);text(48,620,10,'CONCEPTO',true);text(405,620,10,`IMPORTE (${currency})`,true);rule(610);
  let y=590;
  lines.forEach((line,index)=>{text(48,y,11,line.label.slice(0,60));text(405,y,11,`${line.deduction?'- ':''}${money(amounts[index],currency)}`);y-=25;});
  rule(y+7);y-=18;text(48,y,14,totalLabel || (settlement?'Neto liquidado':'Total recibido'),true);text(405,y,14,money(total,currency),true);y-=35;
  if(values.notes){for(const line of values.notes.match(/.{1,80}(?:\s|$)/g)||[]) {text(48,y,10,line.trim());y-=15;}}
  y=Math.min(y-40,180);rule(y);text(48,y-18,10,values.signature);text(48,y-48,9,'Constancia administrativa. No reemplaza la factura fiscal que corresponda.');
  const stream=content.join('\n');
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> /XObject << /Logo 7 0 R >> >> /Contents 6 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, `<< /Type /XObject /Subtype /Image /Width 600 /Height 271 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${atob(pdfLogo).length} >>\nstream\n${atob(pdfLogo)}\nendstream`];
  let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((object,index)=>{offsets.push(pdf.length);pdf+=`${index+1} 0 obj\n${object}\nendobj\n`;});const xref=pdf.length;pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;offsets.slice(1).forEach(offset=>{pdf+=`${String(offset).padStart(10,'0')} 00000 n \n`;});pdf+=`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([Uint8Array.from(pdf,c=>c.charCodeAt(0))],{type:'application/pdf'});
}
