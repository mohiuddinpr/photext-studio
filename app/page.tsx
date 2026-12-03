'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { useEditor } from '@/lib/store';
import { detectText } from '@/lib/ocrService';
import { fileToCanvas, sampleCanvas } from '@/lib/loaders';
import UploadZone from '@/components/UploadZone';
import Toolbar from '@/components/Toolbar';
import TextPropertiesPanel from '@/components/TextPropertiesPanel';

const CanvasEditor = dynamic(() => import('@/components/CanvasEditor'), { ssr: false }); // Konva needs the browser

export default function Home() {
  const image = useEditor((s) => s.image); const [busy, setBusy] = useState(''); const [p, setP] = useState(0);
  const start = async (make: () => Promise<HTMLCanvasElement> | HTMLCanvasElement, lang: string) => {
    try {
      setBusy('Loading file…'); const c = await make(); setBusy('Detecting text…');
      const layers = await detectText(c, lang, (pr, m) => { setP(pr); setBusy(m === 'recognizing text' ? 'Scanning text…' : `Preparing OCR (${m})…`); });
      useEditor.getState().setImage(c, layers);
    } catch (e: any) { alert(e?.message ?? 'Could not open that file'); } finally { setBusy(''); setP(0); }
  };
  if (!image) return <UploadZone busy={busy} progress={p} onFile={(f, l) => start(() => fileToCanvas(f), l)} onSample={(k, l) => start(() => sampleCanvas(k), l)} />;
  return (
    <div className="flex h-screen flex-col">
      <Toolbar />
      <div className="flex min-h-0 flex-1 flex-col md:flex-row"><CanvasEditor /><TextPropertiesPanel /></div>
    </div>
  );
}
