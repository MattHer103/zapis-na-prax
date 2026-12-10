/**
 * Malý generátor PDF priamo v prehliadači (bez knižníc). Písmo Helvetica, kódovanie WinAnsi –
 * znaky, ktoré WinAnsi nemá (č, ť, ľ, ň, ď, ĺ, ŕ…), sa nahradia bez mäkčeňa.
 */

export type PdfLine = { text: string; size?: number; bold?: boolean; gap?: number; color?: "muted" | "accent" };

const WIN: Record<string, number> = { "š": 0x9a, "Š": 0x8a, "ž": 0x9e, "Ž": 0x8e, "–": 0x96, "—": 0x97, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "…": 0x85 };
const FALLBACK: Record<string, string> = { "č": "c", "Č": "C", "ť": "t", "Ť": "T", "ľ": "l", "Ľ": "L", "ň": "n", "Ň": "N", "ď": "d", "Ď": "D", "ĺ": "l", "Ĺ": "L", "ŕ": "r", "Ŕ": "R", "ě": "e", "ř": "r", "ů": "u", "·": "·" };

function enc(s: string): number[] {
  const out: number[] = [];
  for (const ch of s) {
    const c = FALLBACK[ch] ?? ch;
    if (WIN[c] !== undefined) out.push(WIN[c]);
    else {
      const code = c.codePointAt(0)!;
      out.push(code < 256 ? code : 63);
    }
  }
  return out;
}

function pdfStr(s: string): number[] {
  const bytes: number[] = [0x28];
  for (const b of enc(s)) {
    if (b === 0x28 || b === 0x29 || b === 0x5c) bytes.push(0x5c);
    bytes.push(b);
  }
  bytes.push(0x29);
  return bytes;
}

/** Zalomenie riadku podľa približnej šírky Helvetice. */
function wrap(text: string, size: number, maxW: number): string[] {
  const avg = size * 0.5;
  const max = Math.floor(maxW / avg);
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max) {
      if (cur) lines.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

export function makePdf(lines: PdfLine[]): Blob {
  const W = 595, H = 842, M = 56;
  const pages: number[][] = [];
  let ops: number[] = [];
  let y = H - M;
  const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

  // horný pruh v štýle appky
  const header = () => ascii(`0.082 0.137 0.353 rg 0 ${H - 8} ${W} 8 re f 1 0.847 0.239 rg ${M} ${H - 30} 26 4 re f\n`);
  ops.push(...header());
  y -= 10;

  for (const l of lines) {
    const size = l.size ?? 11;
    for (const part of wrap(l.text, size, W - 2 * M)) {
      if (y < M + size) {
        pages.push(ops);
        ops = [...header()];
        y = H - M - 10;
      }
      const col = l.color === "muted" ? "0.36 0.39 0.51" : l.color === "accent" ? "0.85 0.66 0" : "0.082 0.137 0.353";
      ops.push(...ascii(`BT ${col} rg /${l.bold ? "F2" : "F1"} ${size} Tf ${M} ${y.toFixed(1)} Td `), ...pdfStr(part), ...ascii(" Tj ET\n"));
      y -= size * 1.45;
    }
    y -= l.gap ?? 4;
  }
  pages.push(ops);

  // objekty
  const objs: number[][] = [];
  const add = (b: number[]) => (objs.push(b), objs.length);
  const catalogId = add([]);
  const pagesId = add([]);
  const f1 = add(ascii("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"));
  const f2 = add(ascii("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"));
  const kids: number[] = [];
  for (const p of pages) {
    const c = add([...ascii(`<< /Length ${p.length} >>\nstream\n`), ...p, ...ascii("\nendstream")]);
    kids.push(add(ascii(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`)));
  }
  objs[catalogId - 1] = ascii(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  objs[pagesId - 1] = ascii(`<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`);

  const out: number[] = ascii("%PDF-1.4\n%âãÏÓ\n".replace(/[^\x00-\x7f]/g, "x"));
  const offs: number[] = [];
  objs.forEach((o, i) => {
    offs.push(out.length);
    out.push(...ascii(`${i + 1} 0 obj\n`), ...o, ...ascii("\nendobj\n"));
  });
  const xref = out.length;
  out.push(...ascii(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`));
  for (const o of offs) out.push(...ascii(`${String(o).padStart(10, "0")} 00000 n \n`));
  out.push(...ascii(`trailer\n<< /Size ${objs.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF\n`));
  return new Blob([new Uint8Array(out)], { type: "application/pdf" });
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
