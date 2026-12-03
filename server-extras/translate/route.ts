import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  const { texts, target } = (await req.json()) as { texts: string[]; target: string };
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json({ error: 'Set ANTHROPIC_API_KEY to enable translation' }, { status: 501 });
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5', max_tokens: 4000,
      messages: [{ role: 'user', content: `These are consecutive OCR words from one image, in reading order. Translate the whole text into ${target}, then return a JSON array of exactly ${texts.length} strings where item i is the part of the translation that replaces word i (use "" if a word is absorbed by a neighbour). Keep numbers, symbols and brand names. Reply with only the JSON array.\n${JSON.stringify(texts)}` }] }),
  });
  const j = await r.json();
  try {
    const out = JSON.parse(String(j.content?.[0]?.text ?? '').replace(/```json|```/g, '').trim());
    if (!Array.isArray(out) || out.length !== texts.length) throw new Error('length');
    return NextResponse.json({ texts: out });
  } catch { return NextResponse.json({ error: 'Translation failed, try again' }, { status: 502 }); }
}
