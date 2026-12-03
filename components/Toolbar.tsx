'use client';
import { useEditor, API_ENABLED } from '@/lib/store';
import { exportAs, Fmt } from '@/lib/loaders';

export default function Toolbar() {
  const s = useEditor();
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2">
      <b className="mr-2 bg-gradient-to-r from-indigo-500 to-fuchsia-500 bg-clip-text text-lg text-transparent">PhoText Studio</b>
      <button className="btn" onClick={() => s.setImage(null)}>📁 New</button>
      <button className="btn" disabled={!s.past.length} onClick={s.undo} title="Ctrl+Z">↩ Undo</button>
      <button className="btn" disabled={!s.future.length} onClick={s.redo} title="Ctrl+Y">↪ Redo</button>
      <button className="btn" onClick={() => s.setZoom(s.zoom / 1.2)}>−</button>
      <span className="w-12 text-center text-sm tabular-nums">{Math.round(s.zoom * 100)}%</span>
      <button className="btn" onClick={() => s.setZoom(s.zoom * 1.2)}>+</button>
      <button className="btn" onClick={s.refit}>Fit</button>
      <button className="btn" onClick={s.resetAll}>⟲ Reset</button>
      {API_ENABLED && <button className={`btn ${s.aiInpaint ? 'btn-on' : ''}`} onClick={() => s.set({ aiInpaint: !s.aiInpaint })} title="Uses /api/inpaint; falls back to local fill">✨ AI inpaint</button>}
      <button className="btn" onClick={() => s.add()}>＋ Text</button>
      <select className="btn btn-pri ml-auto cursor-pointer" value="" onChange={(e) => e.target.value && exportAs(e.target.value as Fmt)}>
        <option value="">⬇ Download…</option>
        {(['png', 'jpg', 'webp', 'pdf'] as Fmt[]).map((f) => <option key={f} value={f} className="text-slate-900">{f.toUpperCase()}</option>)}
      </select>
    </div>
  );
}
