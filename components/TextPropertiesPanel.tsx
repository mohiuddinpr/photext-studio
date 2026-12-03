'use client';
import { useState } from 'react';
import { useEditor, API_ENABLED } from '@/lib/store';
import { FONT_NAMES } from '@/lib/fonts';
import { exportAs, Fmt } from '@/lib/loaders';

const LANGS = ['Bengali', 'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese'];

export default function TextPropertiesPanel() {
  const s = useEditor(); const [tab, setTab] = useState<'edit' | 'tools'>('edit'); const [lang, setLang] = useState('Bengali');
  const l = s.layers.find((x) => x.id === s.selected), up = (p: object) => l && s.update(l.id, p);
  const eye = async () => {
    if ('EyeDropper' in window) { try { up({ fill: (await new (window as any).EyeDropper().open()).sRGBHex }); } catch {} } else s.set({ picking: true });
  };
  const translate = async () => {
    const t = s.layers.filter((x) => x.text.trim()); if (!t.length) return; s.set({ busy: 'Translating…' });
    try {
      const r = await fetch('/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texts: t.map((x) => x.text), target: lang }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error);
      const map = new Map(t.map((x, i) => [x.id, j.texts[i] as string]));
      s.bulk((all) => all.map((x) => (map.has(x.id) ? { ...x, text: map.get(x.id)!, active: true, width: undefined, fontFamily: lang === 'Bengali' ? 'Noto Sans Bengali' : x.fontFamily } : x)));
    } catch (e: any) { alert(e.message ?? 'Translation failed'); } finally { s.set({ busy: '' }); }
  };
  const Range = ({ label, v, min, max, step = 1, k }: { label: string; v: number; min: number; max: number; step?: number; k: string }) => (
    <><label className="lbl">{label}: {Math.round(v * 100) / 100}</label><input type="range" className="w-full accent-indigo-500" min={min} max={max} step={step} value={v} onChange={(e) => up({ [k]: +e.target.value })} /></>
  );
  return (
    <aside className="w-full shrink-0 overflow-y-auto border-l border-slate-200 bg-slate-50 p-4 md:w-80">
      <div className="mb-2 flex gap-2">
        {(['edit', 'tools'] as const).map((t) => <button key={t} className={`btn flex-1 ${tab === t ? 'btn-on' : ''}`} onClick={() => setTab(t)}>{t === 'edit' ? '✏️ Text' : '🧰 Tools'}</button>)}
      </div>
      {tab === 'edit' && (!l ? <p className="text-sm text-slate-500">Click a highlighted text box on the image to edit it. Double-click a text to type directly on the canvas.</p> : (<>
        <label className="lbl">Text</label>
        <textarea className="inp" rows={2} value={l.text} onChange={(e) => up({ text: e.target.value })} />
        <label className="lbl">Font</label>
        <select className="inp" value={l.fontFamily} onChange={(e) => up({ fontFamily: e.target.value })}>{FONT_NAMES.map((f) => <option key={f}>{f}</option>)}</select>
        <Range label="Size (px)" v={l.fontSize} min={6} max={400} k="fontSize" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className={`btn ${l.bold ? 'btn-on' : ''}`} onClick={() => up({ bold: !l.bold })}><b>B</b></button>
          <button className={`btn ${l.italic ? 'btn-on' : ''}`} onClick={() => up({ italic: !l.italic })}><i>I</i></button>
          {(['left', 'center', 'right'] as const).map((a) => <button key={a} className={`btn ${l.align === a ? 'btn-on' : ''}`} onClick={() => up({ align: a })}>{a === 'left' ? '⇤' : a === 'center' ? '↔' : '⇥'}</button>)}
          <input type="color" value={l.fill} onChange={(e) => up({ fill: e.target.value })} className="h-9 w-10 cursor-pointer rounded-lg border border-slate-200" />
          <button className={`btn ${s.picking ? 'btn-on' : ''}`} onClick={eye}>💧</button>
        </div>
        <Range label="Letter spacing" v={l.letterSpacing} min={-5} max={40} step={0.5} k="letterSpacing" />
        <Range label="Opacity" v={l.opacity} min={0} max={1} step={0.05} k="opacity" />
        <Range label="Rotation °" v={l.rotation} min={-180} max={180} k="rotation" />
        <div className="mt-4 flex gap-2">
          <button className="btn flex-1" onClick={() => s.remove(l.id)}>🗑 {l.orig ? 'Erase' : 'Delete'}</button>
          {l.orig && <button className="btn flex-1" onClick={() => s.restore(l.id)}>↺ Restore</button>}
        </div>
      </>))}
      {tab === 'tools' && (<>
        <label className="lbl">Add new text</label>
        <button className="btn btn-pri w-full" onClick={() => { s.add(); setTab('edit'); }}>＋ Insert text layer</button>
        {API_ENABLED && <><label className="lbl">AI translate (all detected text)</label>
        <select className="inp" value={lang} onChange={(e) => setLang(e.target.value)}>{LANGS.map((x) => <option key={x}>{x}</option>)}</select>
        <button className="btn mt-2 w-full" onClick={translate}>🌐 Translate</button></>}
        <label className="lbl">Export / convert</label>
        <div className="grid grid-cols-2 gap-2">{(['png', 'jpg', 'webp', 'pdf'] as Fmt[]).map((f) => <button key={f} className="btn" onClick={() => exportAs(f)}>⬇ {f.toUpperCase()}</button>)}</div>
        <label className="lbl">Detected text ({s.layers.filter((x) => x.orig).length})</label>
        <div className="flex max-h-56 flex-col gap-1 overflow-auto">
          {s.layers.map((x) => <button key={x.id} className={`btn justify-start truncate ${x.id === s.selected ? 'btn-on' : ''}`} onClick={() => { s.select(x.id); setTab('edit'); }}>{x.active ? '✓ ' : ''}{x.text || '(erased)'}</button>)}
        </div>
      </>)}
    </aside>
  );
}
