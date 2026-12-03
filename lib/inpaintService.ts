export type Rect = { x0: number; y0: number; x1: number; y1: number };

/**
 * Client-side fallback: fills every rect with a Coons patch built from the colours on its four borders
 * (median of 3 px outside each edge). Handles flat colours and smooth gradients; no network needed.
 */
export function localInpaint(img: HTMLCanvasElement, rects: Rect[]): HTMLCanvasElement {
  const out = document.createElement('canvas'); out.width = img.width; out.height = img.height;
  const ctx = out.getContext('2d')!; ctx.drawImage(img, 0, 0);
  const W = img.width, H = img.height, d = img.getContext('2d')!.getImageData(0, 0, W, H).data;
  const px = (x: number, y: number, k: number) => d[(Math.max(0, Math.min(H - 1, y | 0)) * W + Math.max(0, Math.min(W - 1, x | 0))) * 4 + k];
  const edge = (x: number, y: number, dx: number, dy: number) =>
    [0, 1, 2].map((k) => [1, 2, 3].map((s) => px(x + dx * s, y + dy * s, k)).sort((a, b) => a - b)[1]);
  for (const r of rects) {
    const x0 = Math.max(0, Math.floor(r.x0) - 2), y0 = Math.max(0, Math.floor(r.y0) - 2);
    const x1 = Math.min(W, Math.ceil(r.x1) + 2), y1 = Math.min(H, Math.ceil(r.y1) + 2), w = x1 - x0, h = y1 - y0;
    if (w < 1 || h < 1) continue;
    const L = Array.from({ length: h }, (_, y) => edge(x0, y0 + y, -1, 0)), R = Array.from({ length: h }, (_, y) => edge(x1 - 1, y0 + y, 1, 0));
    const T = Array.from({ length: w }, (_, x) => edge(x0 + x, y0, 0, -1)), B = Array.from({ length: w }, (_, x) => edge(x0 + x, y1 - 1, 0, 1));
    const id = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const tx = (x + 0.5) / w, ty = (y + 0.5) / h, o = (y * w + x) * 4;
      for (let k = 0; k < 3; k++) {
        const hc = L[y][k] * (1 - tx) + R[y][k] * tx, vc = T[x][k] * (1 - ty) + B[x][k] * ty;
        const bil = L[0][k] * (1 - tx) * (1 - ty) + R[0][k] * tx * (1 - ty) + L[h - 1][k] * (1 - tx) * ty + R[h - 1][k] * tx * ty;
        id.data[o + k] = Math.max(0, Math.min(255, hc + vc - bil));
      }
      id.data[o + 3] = 255;
    }
    ctx.putImageData(id, x0, y0);
  }
  return out;
}

/** Optional: send image + mask to /api/inpaint (Replicate LaMa / SD-inpaint). */
export async function aiInpaint(img: HTMLCanvasElement, rects: Rect[]): Promise<HTMLCanvasElement> {
  const m = document.createElement('canvas'); m.width = img.width; m.height = img.height;
  const c = m.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, m.width, m.height); c.fillStyle = '#fff';
  rects.forEach((r) => c.fillRect(r.x0 - 3, r.y0 - 3, r.x1 - r.x0 + 6, r.y1 - r.y0 + 6));
  const res = await fetch('/api/inpaint', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: img.toDataURL('image/png'), mask: m.toDataURL('image/png') }) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'inpaint failed');
  const { image } = await res.json();
  const im = new Image(); im.src = image; await im.decode();
  const out = document.createElement('canvas'); out.width = img.width; out.height = img.height;
  out.getContext('2d')!.drawImage(im, 0, 0, out.width, out.height); return out;
}

export async function buildBase(img: HTMLCanvasElement, rects: Rect[], ai: boolean): Promise<HTMLCanvasElement> {
  if (!rects.length) return img;
  if (ai) { try { return await aiInpaint(img, rects); } catch (e) { console.warn('AI inpaint failed, using local fill', e); } }
  return localInpaint(img, rects);
}
