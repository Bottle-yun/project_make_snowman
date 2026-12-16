import { create } from 'zustand';
import { isTouchDevice } from '../../utils/responsive';

export type PixelRenderMode = 'render-target' | 'postprocess';
export type QuantizeMode = 'palette' | 'channel';

const PIXEL_SETTINGS_KEY = 'snowbuilder_pixel_settings_v2';

function loadPixelSettings() {
  const defaultSize = isTouchDevice() ? 3 : 2;
  if (typeof window === 'undefined') {
    return {
      enabled: true,
      pixelSize: defaultSize,
      ditherStrength: 0.3,
      toonSteps: 4,
      outline: true,
      quantizeMode: 'palette' as QuantizeMode,
    };
  }
  try {
    const raw = window.localStorage.getItem(PIXEL_SETTINGS_KEY);
    if (!raw) {
      return {
        enabled: true,
        pixelSize: defaultSize,
        ditherStrength: 0.3,
        toonSteps: 4,
        outline: true,
        quantizeMode: 'palette' as QuantizeMode,
      };
    }
    const p = JSON.parse(raw);
    return {
      enabled: typeof p.enabled === 'boolean' ? p.enabled : true,
      pixelSize: typeof p.pixelSize === 'number' ? p.pixelSize : defaultSize,
      ditherStrength: typeof p.ditherStrength === 'number' ? p.ditherStrength : 0.3,
      toonSteps: typeof p.toonSteps === 'number' ? p.toonSteps : 4,
      outline: typeof p.outline === 'boolean' ? p.outline : true,
      quantizeMode: (p.quantizeMode === 'channel' ? 'channel' : 'palette') as QuantizeMode,
    };
  } catch {
    return {
      enabled: true,
      pixelSize: defaultSize,
      ditherStrength: 0.3,
      toonSteps: 4,
      outline: true,
      quantizeMode: 'palette' as QuantizeMode,
    };
  }
}

const initial = loadPixelSettings();

export interface PixelSettingsState {
  enabled: boolean;
  mode: PixelRenderMode;
  pixelSize: number; // 2 ~ 8
  paletteId: string;
  ditherStrength: number; // 0 ~ 1
  toonSteps: number; // 2 ~ 5
  outline: boolean;
  quantizeMode: QuantizeMode;

  setEnabled: (enabled: boolean) => void;
  setMode: (mode: PixelRenderMode) => void;
  setPixelSize: (pixelSize: number) => void;
  setPaletteId: (paletteId: string) => void;
  setDitherStrength: (ditherStrength: number) => void;
  setToonSteps: (toonSteps: number) => void;
  setOutline: (outline: boolean) => void;
  setQuantizeMode: (quantizeMode: QuantizeMode) => void;
  applyPreset: (preset: 'classic' | 'hd') => void;
}

export const usePixelSettings = create<PixelSettingsState>((set) => ({
  enabled: initial.enabled,
  mode: 'render-target',
  pixelSize: initial.pixelSize,
  paletteId: 'snowy_hd',
  ditherStrength: initial.ditherStrength,
  toonSteps: initial.toonSteps,
  outline: initial.outline,
  quantizeMode: initial.quantizeMode,

  setEnabled: (enabled) => set({ enabled }),
  setMode: (mode) => set({ mode }),
  setPixelSize: (pixelSize) =>
    set({ pixelSize: Math.min(8, Math.max(2, Math.round(pixelSize))) }),
  setPaletteId: (paletteId) => set({ paletteId }),
  setDitherStrength: (ditherStrength) =>
    set({ ditherStrength: Math.min(1, Math.max(0, ditherStrength)) }),
  setToonSteps: (toonSteps) =>
    set({ toonSteps: Math.min(5, Math.max(2, Math.round(toonSteps))) }),
  setOutline: (outline) => set({ outline }),
  setQuantizeMode: (quantizeMode) => set({ quantizeMode }),
  applyPreset: (preset) =>
    set(
      preset === 'classic'
        ? {
            enabled: true,
            pixelSize: 4,
            ditherStrength: 0.35,
            toonSteps: 3,
            outline: true,
            quantizeMode: 'palette',
          }
        : {
            enabled: true,
            pixelSize: isTouchDevice() ? 3 : 2,
            ditherStrength: 0.3,
            toonSteps: 4,
            outline: true,
            quantizeMode: 'palette',
          },
    ),
}));

usePixelSettings.subscribe((s) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      PIXEL_SETTINGS_KEY,
      JSON.stringify({
        enabled: s.enabled,
        pixelSize: s.pixelSize,
        ditherStrength: s.ditherStrength,
        toonSteps: s.toonSteps,
        outline: s.outline,
        quantizeMode: s.quantizeMode,
      }),
    );
  } catch {
    // ignore
  }
});
