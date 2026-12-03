import { useEditor, stageRef } from './store';

const MAX = 3000; // longest side kept for smooth editing of high-res images

function toCanvas(src: CanvasImageSource, w: number, h: number) {
  const s = Math.min(1, MAX / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * s); c.height = Math.round(h * s);
  c.getContext('2d', { willReadFrequently: true })!.drawImage(src, 0, 0, c.width, c.height); return c;
}

async function pdfToCanvas(f: File) {
  // @ts-ignore – legacy build has no bundled types path
  const pdfjs: any = await import('pdfjs-dist/build/pdf');
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;
  const doc = await pdfjs.getDocument({ data: await f.arrayBuffer() }).promise, pg = await doc.getPage(1);
  const vp = pg.getViewport({ scale: Math.min(3, 2000 / pg.getViewport({ scale: 1 }).width) });
  const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  const x = c.getContext('2d', { willReadFrequently: true })!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  await pg.render({ canvasContext: x, viewport: vp }).promise; return c;
}

export async function fileToCanvas(f: File): Promise<HTMLCanvasElement> {
  if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) return pdfToCanvas(f);
  const url = URL.createObjectURL(f), im = new Image(); im.src = url; await im.decode(); URL.revokeObjectURL(url);
  return toCanvas(im, im.width, im.height);
}

export function sampleCanvas(kind: 0 | 1): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 1000; c.height = 600; const x = c.getContext('2d', { willReadFrequently: true })!;
  const g = x.createLinearGradient(0, 0, 1000, 600);
  if (kind === 0) { g.addColorStop(0, '#ff7a59'); g.addColorStop(1, '#7b2ff7'); } else { g.addColorStop(0, '#0f172a'); g.addColorStop(1, '#1e3a8a'); }
  x.fillStyle = g; x.fillRect(0, 0, 1000, 600); x.textBaseline = 'middle'; x.fillStyle = '#fff';
  x.font = 'bold 120px Arial'; x.fillText(kind ? 'GRAND OPENING' : 'SUMMER SALE', 70, 170);
  x.font = '60px Arial'; x.fillText(kind ? 'Manchester United fan store' : 'Up to 50% OFF everything', 70, 320);
  x.fillStyle = '#ffe082'; x.font = 'italic 46px Georgia'; x.fillText('Visit us this weekend only', 70, 450); return c;
}

export type Fmt = 'png' | 'jpg' | 'webp' | 'pdf';
/** Exports at full image resolution; selection handles / hover boxes live on layer #ui and are hidden for the export. */
export async function exportAs(fmt: Fmt) {
  const st = stageRef.current, { zoom, image } = useEditor.getState(); if (!st || !image) return;
  useEditor.getState().select(null);
  const ui = st.findOne('#ui'); ui?.hide();
  const mime = fmt === 'jpg' ? 'image/jpeg' : fmt === 'webp' ? 'image/webp' : 'image/png';
  const url = st.toDataURL({ pixelRatio: 1 / zoom, mimeType: mime, quality: 0.95 }); ui?.show();
  if (fmt === 'pdf') {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ orientation: image.width > image.height ? 'l' : 'p', unit: 'px', format: [image.width, image.height], hotfixes: ['px_scaling'] });
    pdf.addImage(url, 'PNG', 0, 0, image.width, image.height); pdf.save('photext-edited.pdf'); return;
  }
  const a = document.createElement('a'); a.href = url; a.download = `photext-edited.${fmt}`; a.click();
}
