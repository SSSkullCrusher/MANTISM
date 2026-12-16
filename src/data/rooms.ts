import type { RoomMarkerData } from '../types/experience';

export const ASSETS = {
  exterior: '/assets/exterior.webp',
  topFloorCutaway: '/assets/top-floor-cutaway.jpg',
  spaSaunaPanorama: '/assets/spa-sauna-panorama.webp',
} as const;

/**
 * Room marker coordinates anchored to exact room positions
 * on the 16:9 top-floor cutaway reference image (1024x576).
 *
 * Phase 1 scope: only the combined Spa & Sauna room on the
 * right-hand wing is interactive.
 */
export const TOP_FLOOR_ROOMS: readonly RoomMarkerData[] = [
  {
    id: 'master-bedroom',
    name: 'Master Bedroom',
    x: 20.0,
    y: 36.0,
    interactive: false,
  },
  {
    id: 'master-bathroom',
    name: 'Master Bathroom',
    x: 34.8,
    y: 25.0,
    interactive: false,
  },
  {
    id: 'games-room',
    name: 'Games Room',
    x: 49.8,
    y: 39.5,
    interactive: false,
  },
  {
    id: 'spa-sauna',
    name: 'Spa & Sauna',
    x: 77.5,
    y: 37.5,
    interactive: true,
    panoramaAsset: ASSETS.spaSaunaPanorama,
  },
] as const;
