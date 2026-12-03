import { createWorker } from 'tesseract.js';
import { Layer, uid } from './store';

type RGB = [number, number, number];
const dist = (a: RGB, b: RGB) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
const hex = (c: RGB) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/** estimate background (ring around the box) and ink colour (pixels furthest from the background) */
function sampleStyle(d: ImageData, bb: { x0: number; y0: number; x1: number; y1: number }): string {
  const px = (x: number, y: number): RGB => {
    x = Math.max(0, Math.min(d.width - 1, x | 0)); y = Math.max(0, Math.min(d.height - 1, y | 0));
    const i = (y * d.width + x) * 4; return [d.data[i], d.data[i + 1], d.data[i + 2]];
  };
  const ring: RGB[] = [];
  for (let x = bb.x0 - 3; x <= bb.x1 + 3; x += 2) { ring.push(px(x, bb.y0 - 3), px(x, bb.y1 + 3)); }
  for (let y = bb.y0; y <= bb.y1; y += 2) { ring.push(px(bb.x0 - 3, y), px(bb.x1 + 3, y)); }
  const bg = [0, 1, 2].map((k) => ring.map((c) => c[k]).sort((a, b) => a - b)[ring.length >> 1]) as RGB;
  let max = 0; const pts: [RGB, number][] = [];
  for (let y = bb.y0 | 0; y <= bb.y1; y++) for (let x = bb.x0 | 0; x <= bb.x1; x++) { const p = px(x, y), dd = dist(p, bg); pts.push([p, dd]); if (dd > max) max = dd; }
  if (max < 40) return bg[0] * 0.3 + bg[1] * 0.59 + bg[2] * 0.11 > 128 ? '#000000' : '#ffffff';
  const s = [0, 0, 0]; let n = 0;
  for (const [p, dd] of pts) if (dd > max * 0.7) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; n++; }
  return hex([s[0] / n, s[1] / n, s[2] / n]);
}

/** Client-side OCR → one editable layer per detected word (bbox, size and colour already estimated). */
export async function detectText(src: HTMLCanvasElement, lang = 'eng', onProgress?: (p: number, label: string) => void): Promise<Layer[]> {
  const worker = await createWorker(lang, 1, { logger: (m: any) => onProgress?.(m.progress ?? 0, m.status ?? '') });
  const { data } = await worker.recognize(src);
  await worker.terminate();
  const img = src.getContext('2d')!.getImageData(0, 0, src.width, src.height);
  return (data.words ?? [])
    .filter((w) => w.text.trim() && w.confidence > 35 && w.bbox.x1 - w.bbox.x0 > 3 && w.bbox.y1 - w.bbox.y0 > 4)
    .map((w) => {
      const bb = w.bbox, size = Math.max(8, Math.round((bb.y1 - bb.y0) * 0.82));
      const l: Layer = {
        id: uid(), text: w.text, x: bb.x0, y: (bb.y0 + bb.y1) / 2 - size / 2, width: bb.x1 - bb.x0, rotation: 0,
        fontFamily: 'Roboto', fontSize: size, bold: false, italic: false, fill: sampleStyle(img, bb), align: 'left',
        letterSpacing: 0, opacity: 1, active: false, orig: { x0: bb.x0, y0: bb.y0, x1: bb.x1, y1: bb.y1, text: w.text },
      };
      l.init = { ...l, init: undefined };
      return l;
    });
}
