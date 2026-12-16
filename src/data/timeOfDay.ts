import type { TimeOfDay, Vector3Tuple } from '../types';

export interface TimeOfDayPreset {
  id: TimeOfDay;
  label: string;
  skyColor: string;
  fogColor: string;
  ambientColor: string;
  ambientIntensity: number;
  shadowColor: string;
  directionalColor: string;
  directionalIntensity: number;
  directionalPosition: Vector3Tuple;
}

export const TIME_OF_DAY_PRESETS: Record<TimeOfDay, TimeOfDayPreset> = {
  morning: {
    id: 'morning',
    label: '아침',
    skyColor: '#dbeafe',
    fogColor: '#e0f2fe',
    ambientColor: '#fef3c7',
    ambientIntensity: 0.65,
    shadowColor: '#3b4d7a',
    directionalColor: '#fde68a',
    directionalIntensity: 1.0,
    directionalPosition: [6, 6, 4],
  },
  afternoon: {
    id: 'afternoon',
    label: '낮',
    skyColor: '#cfe6f7',
    fogColor: '#dbeafe',
    ambientColor: '#ffffff',
    ambientIntensity: 0.6,
    shadowColor: '#3a5078',
    directionalColor: '#ffffff',
    directionalIntensity: 1.25,
    directionalPosition: [5, 9, 5],
  },
  sunset: {
    id: 'sunset',
    label: '노을',
    skyColor: '#e2b49a',
    fogColor: '#ebd0bf',
    ambientColor: '#f3d5d8',
    ambientIntensity: 0.52,
    shadowColor: '#3b2d5e',
    directionalColor: '#f4a261',
    directionalIntensity: 1.0,
    directionalPosition: [-7, 4, 4],
  },
  night: {
    id: 'night',
    label: '밤',
    skyColor: '#0f172a',
    fogColor: '#1e293b',
    ambientColor: '#60a5fa',
    ambientIntensity: 0.35,
    shadowColor: '#1b2a4a',
    directionalColor: '#93c5fd',
    directionalIntensity: 0.65,
    directionalPosition: [-4, 8, -4],
  },
};

export const TIME_OF_DAY_LIST: TimeOfDayPreset[] = [
  TIME_OF_DAY_PRESETS.morning,
  TIME_OF_DAY_PRESETS.afternoon,
  TIME_OF_DAY_PRESETS.sunset,
  TIME_OF_DAY_PRESETS.night,
];
