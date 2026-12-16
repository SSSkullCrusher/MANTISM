export type ExperienceView = 'exterior' | 'top-floor' | 'panorama';

export interface RoomMarkerData {
  id: string;
  name: string;
  /** Horizontal position as a percentage (0–100) relative to the cutaway image width */
  x: number;
  /** Vertical position as a percentage (0–100) relative to the cutaway image height */
  y: number;
  /** Only active markers open a panorama in Phase 1 */
  interactive: boolean;
  /** Equirectangular 360-degree panorama asset path when interactive */
  panoramaAsset?: string;
}
