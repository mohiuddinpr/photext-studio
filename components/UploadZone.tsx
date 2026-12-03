'use client';
import { useRef, useState } from 'react';

type Props = { onFile: (f: File, lang: string) => void; onSample: (k: 0 | 1, lang: string) => void; busy: string; progress: number };

export default function UploadZone({ onFile, onSample, busy, progress }: Props) {
  const ref = useRef<HTMLInputElement>(null); const [over, setOver] = useState(false); const [lang, setLang] = useState('eng');
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_20%_0,#e0e7ff,transparent_45%),radial-gradient(circle_at_90%_10%,#fae8ff,transparent_40%)]">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4"><b className="text-lg">✨ PhoText Studio</b><span className="text-sm text-slate-500">Image &amp; PDF text editor</span></nav>
      <section className="mx-auto max-w-3xl px-5 pb-16 pt-10 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">Edit Text in Any Image <span className="bg-gradient-to-r from-indigo-500 to-fuchsia-500 bg-clip-text text-transparent">with AI</span></h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">Click any detected word, rewrite it, restyle it — the background is rebuilt automatically. Works on JPG, PNG, WEBP and PDF.</p>
        <div onClick={() => ref.current?.click()} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); e.dataTransfer.files[0] && onFile(e.dataTransfer.files[0], lang); }}
          className={`mt-10 cursor-pointer rounded-3xl border-2 border-dashed bg-white/70 p-12 shadow-xl shadow-indigo-500/10 transition ${over ? 'scale-[1.02] border-indigo-500' : 'border-indigo-300'}`}>
          <div className="text-5xl">🖼️</div>
          <p className="mt-2 text-lg font-bold">Drag &amp; drop an image or PDF here, or click to browse</p>
          <p className="text-sm text-slate-500">JPG · PNG · WEBP · PDF</p>
          <input ref={ref} type="file" hidden accept="image/png,image/jpeg,image/webp,application/pdf" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0], lang)} />
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <label className="text-sm text-slate-600">Text language:</label>
          <select className="inp w-auto" value={lang} onChange={(e) => setLang(e.target.value)}>
            <option value="eng">English</option><option value="ben">Bengali (বাংলা)</option><option value="eng+ben">English + Bengali</option>
            <option value="hin">Hindi</option><option value="ara">Arabic</option><option value="spa">Spanish</option><option value="fra">French</option><option value="deu">German</option>
          </select>
          <button className="btn btn-pri" onClick={() => onSample(0, lang)}>⚡ Sample: Sale poster</button>
          <button className="btn" onClick={() => onSample(1, lang)}>Sample: Store banner</button>
        </div>
        {busy && <div className="mx-auto mt-6 max-w-md rounded-xl bg-white p-3 text-left text-sm shadow"><span>{busy}</span>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 transition-all" style={{ width: `${Math.max(4, progress * 100)}%` }} /></div></div>}
      </section>
    </main>
  );
}
