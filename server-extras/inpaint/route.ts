import { NextResponse } from 'next/server';

/** Plug-in point for AI inpainting. Configure REPLICATE_API_TOKEN + REPLICATE_INPAINT_MODEL ("owner/name").
 *  Adjust the `input` keys below to whatever your chosen model expects (usually image + mask). */
export async function POST(req: Request) {
  const { image, mask } = await req.json();
  const token = process.env.REPLICATE_API_TOKEN, model = process.env.REPLICATE_INPAINT_MODEL;
  if (!token || !model) return NextResponse.json({ error: 'AI inpainting is not configured' }, { status: 501 });
  const r = await fetch(`https://api.replicate.com/v1/models/${model}/predictions`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'wait=60' },
    body: JSON.stringify({ input: { image, mask } }),
  });
  const j = await r.json(), out = Array.isArray(j.output) ? j.output[0] : j.output;
  if (!r.ok || !out) return NextResponse.json({ error: j.detail ?? 'Inpainting failed' }, { status: 502 });
  const buf = Buffer.from(await (await fetch(out)).arrayBuffer()); // return data URL so the canvas stays CORS-clean
  return NextResponse.json({ image: 'data:image/png;base64,' + buf.toString('base64') });
}
