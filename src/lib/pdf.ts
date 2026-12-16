/** A one-page text PDF with the built-in Helvetica font. Enough for a sample résumé; not a layout engine. */
export function textPdf(lines: string[]): Buffer {
  const wrapped = lines.flatMap((l) => l.match(/.{1,88}(\s|$)/g)?.map((s) => s.trim()) ?? [''])
  // WinAnsi covers é and ’ through Latin-1 and a few swaps; anything else becomes a question mark.
  const clean = (s: string) =>
    s
      .replace(/[‘’]/g, "'")
      .replace(/[–—]/g, '-')
      .replace(/[^\x20-\xff]/g, '?')
      .replace(/[\\()]/g, '\\$&')
  const text = wrapped.map((l, i) => `${i ? 'T* ' : ''}(${clean(l)}) Tj`).join('\n')
  const stream = `BT /F1 11 Tf 16 TL 56 780 Td\n${text}\nET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  ]
  let out = '%PDF-1.4\n'
  const at = objects.map((o, i) => {
    const pos = out.length
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
    return pos
  })
  const xref = out.length
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}`
  out += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return Buffer.from(out, 'latin1')
}
