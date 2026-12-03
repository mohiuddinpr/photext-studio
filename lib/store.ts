import { create } from 'zustand';
import type Konva from 'konva';

export type Layer = {
  id: string; text: string; x: number; y: number; width?: number; rotation: number;
  fontFamily: string; fontSize: number; bold: boolean; italic: boolean; fill: string;
  align: 'left' | 'center' | 'right'; letterSpacing: number; opacity: number;
  /** detected (OCR) layers keep their original box; the background under it is erased only once `active` */
  orig?: { x0: number; y0: number; x1: number; y1: number; text: string };
  init?: Layer; active: boolean;
};

interface State {
  image: HTMLCanvasElement | null; layers: Layer[]; selected: string | null;
  zoom: number; fit: number; aiInpaint: boolean; picking: boolean; busy: string;
  past: Layer[][]; future: Layer[][]; last: number;
  setImage: (c: HTMLCanvasElement | null, layers?: Layer[]) => void;
  select: (id: string | null) => void;
  add: (p?: Partial<Layer>) => void;
  update: (id: string, patch: Partial<Layer>) => void;
  remove: (id: string) => void;
  restore: (id: string) => void;
  bulk: (fn: (l: Layer[]) => Layer[]) => void;
  resetAll: () => void;
  undo: () => void; redo: () => void;
  setZoom: (z: number) => void; refit: () => void;
  set: (p: Partial<State>) => void;
}

export const stageRef: { current: Konva.Stage | null } = { current: null };
export const API_ENABLED = process.env.NEXT_PUBLIC_ENABLE_API === '1'; // translate + AI inpaint need a server
export const uid = () => Math.random().toString(36).slice(2, 9);

export const useEditor = create<State>((set, get) => {
  /** history: forced for discrete actions, throttled (700 ms) for slider/typing bursts */
  const push = (force = false) => {
    const s = get(), n = Date.now();
    if (force || n - s.last > 700) set({ past: [...s.past.slice(-80), s.layers], future: [] });
    set({ last: n });
  };
  const map = (id: string, fn: (l: Layer) => Layer) => set({ layers: get().layers.map((l) => (l.id === id ? fn(l) : l)) });
  return {
    image: null, layers: [], selected: null, zoom: 1, fit: 0, aiInpaint: false, picking: false, busy: '',
    past: [], future: [], last: 0,
    setImage: (image, layers = []) => set({ image, layers, selected: null, past: [], future: [] }),
    select: (selected) => {
      if (selected) { const l = get().layers.find((x) => x.id === selected); if (l && !l.active) { push(true); map(selected, (x) => ({ ...x, active: true })); } }
      set({ selected });
    },
    add: (p) => {
      const im = get().image; if (!im) return; push(true); const id = uid();
      const l: Layer = { id, text: 'New text', x: im.width * 0.1, y: im.height * 0.45, rotation: 0, fontFamily: 'Roboto', fontSize: Math.round(im.height * 0.06),
        bold: true, italic: false, fill: '#111111', align: 'left', letterSpacing: 0, opacity: 1, active: true, ...p };
      set({ layers: [...get().layers, l], selected: id });
    },
    update: (id, patch) => { push(); map(id, (l) => ({ ...l, ...patch })); },
    remove: (id) => {
      push(true); const l = get().layers.find((x) => x.id === id); if (!l) return;
      if (l.orig) map(id, (x) => ({ ...x, text: '', active: true })); // erase only
      else set({ layers: get().layers.filter((x) => x.id !== id), selected: null });
    },
    restore: (id) => { push(true); map(id, (l) => (l.init ? { ...l.init } : l)); set({ selected: null }); },
    bulk: (fn) => { push(true); set({ layers: fn(get().layers) }); },
    resetAll: () => { push(true); set({ layers: get().layers.filter((l) => l.init).map((l) => l.init!), selected: null }); },
    undo: () => { const s = get(), p = s.past[s.past.length - 1]; if (p) set({ layers: p, past: s.past.slice(0, -1), future: [s.layers, ...s.future], selected: null, last: 0 }); },
    redo: () => { const s = get(), f = s.future[0]; if (f) set({ layers: f, future: s.future.slice(1), past: [...s.past, s.layers], selected: null, last: 0 }); },
    setZoom: (z) => set({ zoom: Math.max(0.1, Math.min(4, z)) }),
    refit: () => set((s) => ({ fit: s.fit + 1 })),
    set: (p) => set(p),
  };
});
