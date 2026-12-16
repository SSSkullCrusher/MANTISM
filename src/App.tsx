import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { ExteriorView } from './components/ExteriorView';
import { TopFloorView } from './components/TopFloorView';
import { ASSETS } from './data/rooms';
import type { ExperienceView, RoomMarkerData } from './types/experience';
import {
  computeTimeLighting,
  DEFAULT_TIME_VALUE,
  getTimePhaseLabel,
} from './utils/timeLighting';

const PanoramaView = lazy(() =>
  import('./components/PanoramaView').then((mod) => ({
    default: mod.PanoramaView,
  })),
);

export default function App() {
  const [view, setView] = useState<ExperienceView>('exterior');
  const [activeRoom, setActiveRoom] = useState<RoomMarkerData | null>(null);
  const [timeValue, setTimeValue] = useState<number>(DEFAULT_TIME_VALUE);

  const lighting = useMemo(() => computeTimeLighting(timeValue), [timeValue]);
  const timePhase = getTimePhaseLabel(timeValue);

  // Preload reference assets quietly so phase transitions are seamless
  useEffect(() => {
    const preloadUrls = [ASSETS.topFloorCutaway, ASSETS.spaSaunaPanorama];
    preloadUrls.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  const handleExploreHouse = useCallback(() => {
    setView('top-floor');
  }, []);

  const handleReturnExterior = useCallback(() => {
    setActiveRoom(null);
    setView('exterior');
  }, []);

  const handleSelectRoom = useCallback((room: RoomMarkerData) => {
    if (!room.interactive || !room.panoramaAsset) return;
    setActiveRoom(room);
    setView('panorama');
  }, []);

  const handleBackToTopFloor = useCallback(() => {
    setView('top-floor');
    setActiveRoom(null);
  }, []);

  return (
    <main
      className="mantism-shell"
      style={lighting.style}
      data-current-view={view}
      data-time-value={timeValue}
      data-time-phase={timePhase}
    >
      <ExteriorView
        isActive={view === 'exterior'}
        timeValue={timeValue}
        onTimeChange={setTimeValue}
        onExploreHouse={handleExploreHouse}
      />

      <TopFloorView
        isActive={view === 'top-floor'}
        timeValue={timeValue}
        onTimeChange={setTimeValue}
        onReturnExterior={handleReturnExterior}
        onSelectRoom={handleSelectRoom}
      />

      {view === 'panorama' && activeRoom?.panoramaAsset && (
        <Suspense
          fallback={
            <div className="panorama-loading" aria-live="polite">
              <span className="panorama-loading__ring" aria-hidden="true" />
              <span className="panorama-loading__text">INITIALIZING 360° SPACE</span>
            </div>
          }
        >
          <PanoramaView
            title={activeRoom.name.toUpperCase()}
            imageSrc={activeRoom.panoramaAsset}
            timeValue={timeValue}
            onTimeChange={setTimeValue}
            onBackToTopFloor={handleBackToTopFloor}
          />
        </Suspense>
      )}
    </main>
  );
}
