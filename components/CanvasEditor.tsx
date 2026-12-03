'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Stage, Layer as KLayer, Image as KImage, Rect, Text, Transformer } from 'react-konva';
import type Konva from 'konva';
import { useEditor, stageRef } from '@/lib/store';
import { buildBase } from '@/lib/inpaintService';

export default function CanvasEditor() {
  const s = useEditor(); const { image, layers, selected, zoom, fit, aiInpaint, picking } = s;
  const wrap = useRef<HTMLDivElement>(null), tr = useRef<Konva.Transformer>(null), nodes = useRef<Record<string, Konva.Text>>({});
  const [base, setBase] = useState<HTMLCanvasElement | null>(null), [editing, setEditing] = useState<string | null>(null), [fk, setFk] = useState('');

  /* fit image into the viewport (on load and when "Fit" is pressed) */
  useEffect(() => {
    if (image && wrap.current) s.setZoom(Math.min(1, (wrap.current.clientWidth - 32) / image.width, (wrap.current.clientHeight - 32) / image.height));
  }, [image, fit]); // eslint-disable-line

  /* smart background eraser: rebuild background whenever the set of edited (active) detected boxes changes */
  const rects = useMemo(() => layers.filter((l) => l.active && l.orig).map((l) => l.orig!), [layers.filter((l) => l.active && l.orig).length, layers.map((l) => (l.active && l.orig ? l.id : '')).join()]); // eslint-disable-line
  useEffect(() => {
    if (!image) return; let dead = false; s.set({ busy: aiInpaint && rects.length ? 'AI inpainting…' : '' });
    buildBase(image, rects, aiInpaint).then((c) => { if (!dead) { setBase(c); s.set({ busy: '' }); } });
    return () => { dead = true; };
  }, [image, rects, aiInpaint]); // eslint-disable-line

  /* make sure every font in use is loaded, then remount the Konva texts so they re-measure */
  const sig = [...new Set(layers.filter((l) => l.active).map((l) => `${l.fontFamily}|${l.bold}|${l.italic}`))].join();
  useEffect(() => {
    let dead = false;
    Promise.all(layers.filter((l) => l.active).map((l) => document.fonts.load(`${l.italic ? 'italic ' : ''}${l.bold ? 700 : 400} 20px "${l.fontFamily}"`, l.text || 'A')))
      .then(() => { if (!dead) setFk(sig); });
    return () => { dead = true; };
  }, [sig]); // eslint-disable-line

  useEffect(() => { // attach the transformer to the selected text node
    const n = selected ? nodes.current[selected] : null; tr.current?.nodes(n ? [n] : []); tr.current?.getLayer()?.batchDraw();
  }, [selected, fk, layers]);

  useEffect(() => { // keyboard + ctrl-wheel zoom
    const key = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return;
      const st = useEditor.getState(), m = e.ctrlKey || e.metaKey;
      if (m && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? st.redo() : st.undo(); }
      else if (m && e.key.toLowerCase() === 'y') { e.preventDefault(); st.redo(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && st.selected) { e.preventDefault(); st.remove(st.selected); }
      else if (e.key === 'Escape') st.select(null);
    };
    const wheel = (e: WheelEvent) => { if (e.ctrlKey) { e.preventDefault(); const st = useEditor.getState(); st.setZoom(st.zoom * (e.deltaY < 0 ? 1.1 : 0.9)); } };
    window.addEventListener('keydown', key); const w = wrap.current; w?.addEventListener('wheel', wheel, { passive: false });
    return () => { window.removeEventListener('keydown', key); w?.removeEventListener('wheel', wheel); };
  }, []);

  if (!image) return null;
  const W = image.width * zoom, H = image.height * zoom;

  const down = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    const st = e.target.getStage()!;
    if (picking) { // fallback eyedropper (browsers without the EyeDropper API)
      const p = st.getPointerPosition()!, src = base ?? image, d = src.getContext('2d')!.getImageData(Math.floor(p.x / zoom), Math.floor(p.y / zoom), 1, 1).data;
      if (selected) s.update(selected, { fill: '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('') });
      s.set({ picking: false }); return;
    }
    if (e.target === st || e.target.name() === 'bg') s.select(null);
  };

  const el = editing ? layers.find((l) => l.id === editing) : null, node = editing ? nodes.current[editing] : null;
  return (
    <div ref={wrap} className="relative flex-1 overflow-auto bg-slate-100 p-4">
      <div className="relative mx-auto shadow-xl shadow-slate-400/30" style={{ width: W, height: H, cursor: picking ? 'crosshair' : undefined }}>
        <Stage ref={(r) => { stageRef.current = r; }} width={W} height={H} scaleX={zoom} scaleY={zoom} onMouseDown={down} onTouchStart={down}>
          <KLayer><KImage name="bg" image={base ?? image} /></KLayer>
          <KLayer>
            {layers.filter((l) => l.active).map((l) => (
              <Text key={`${l.id}-${fk}`} ref={(n) => { if (n) nodes.current[l.id] = n; else delete nodes.current[l.id]; }}
                text={l.text} x={l.x} y={l.y} width={l.width} wrap="none" align={l.align} rotation={l.rotation} lineHeight={1}
                fontFamily={l.fontFamily} fontSize={l.fontSize} fontStyle={`${l.italic ? 'italic ' : ''}${l.bold ? 'bold' : 'normal'}`}
                fill={l.fill} letterSpacing={l.letterSpacing} opacity={editing === l.id ? 0 : l.opacity} draggable
                onClick={() => s.select(l.id)} onTap={() => s.select(l.id)} onDblClick={() => setEditing(l.id)} onDblTap={() => setEditing(l.id)}
                onDragEnd={(e) => s.update(l.id, { x: e.target.x(), y: e.target.y() })}
                onTransformEnd={(e) => {
                  const n = e.target as Konva.Text, sx = n.scaleX(), sy = n.scaleY(); n.scaleX(1); n.scaleY(1);
                  s.update(l.id, { x: n.x(), y: n.y(), rotation: n.rotation(), fontSize: Math.max(6, Math.round(l.fontSize * sy)), width: Math.max(10, n.width() * sx) });
                }} />
            ))}
          </KLayer>
          <KLayer id="ui">
            {layers.filter((l) => !l.active && l.orig).map((l) => (
              <Rect key={l.id} x={l.orig!.x0} y={l.orig!.y0} width={l.orig!.x1 - l.orig!.x0} height={l.orig!.y1 - l.orig!.y0}
                fill="rgba(99,102,241,.14)" stroke="#6366f1" strokeWidth={1.5 / zoom} cornerRadius={2}
                onMouseEnter={(e) => { e.target.getStage()!.container().style.cursor = 'pointer'; e.target.setAttr('fill', 'rgba(99,102,241,.35)'); }}
                onMouseLeave={(e) => { e.target.getStage()!.container().style.cursor = 'default'; e.target.setAttr('fill', 'rgba(99,102,241,.14)'); }}
                onClick={() => s.select(l.id)} onTap={() => s.select(l.id)} />
            ))}
            <Transformer ref={tr} rotateEnabled keepRatio={false} borderStroke="#f59e0b" anchorStroke="#f59e0b" anchorSize={9}
              boundBoxFunc={(o, n) => (Math.abs(n.width) < 10 || Math.abs(n.height) < 8 ? o : n)} />
          </KLayer>
        </Stage>
        {el && node && ( // inline editor (double-click a text)
          <textarea autoFocus value={el.text} onChange={(e) => s.update(el.id, { text: e.target.value })} onBlur={() => setEditing(null)}
            onKeyDown={(e) => { if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) setEditing(null); }}
            style={{ position: 'absolute', left: node.getAbsolutePosition().x, top: node.getAbsolutePosition().y, transformOrigin: '0 0', transform: `rotate(${el.rotation}deg)`,
              width: Math.max(120, (el.width ?? 160) * zoom + 40), height: el.fontSize * zoom * 1.25, fontFamily: el.fontFamily, fontSize: el.fontSize * zoom,
              fontWeight: el.bold ? 700 : 400, fontStyle: el.italic ? 'italic' : 'normal', color: el.fill, textAlign: el.align, letterSpacing: el.letterSpacing * zoom,
              lineHeight: 1, background: 'rgba(255,255,255,.88)', border: '1px dashed #6366f1', resize: 'none', overflow: 'hidden', whiteSpace: 'nowrap', padding: 0, outline: 'none' }} />
        )}
      </div>
      {s.busy && <div className="fixed bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-sm text-white">{s.busy}</div>}
    </div>
  );
}
