import { ASSETS, TOP_FLOOR_ROOMS } from '../data/rooms';
import type { RoomMarkerData } from '../types/experience';
import { NavButton } from './NavButton';
import { RoomMarker } from './RoomMarker';
import { TimeSlider } from './TimeSlider';

interface TopFloorViewProps {
  isActive: boolean;
  timeValue: number;
  onTimeChange: (value: number) => void;
  onReturnExterior: () => void;
  onSelectRoom: (room: RoomMarkerData) => void;
}

export function TopFloorView({
  isActive,
  timeValue,
  onTimeChange,
  onReturnExterior,
  onSelectRoom,
}: TopFloorViewProps) {
  return (
    <section
      className={`view-layer top-floor-view ${isActive ? 'view-layer--active' : 'view-layer--hidden'}`}
      aria-hidden={!isActive}
      aria-label="Top Floor Cutaway View"
      data-testid="top-floor-view"
    >
      {/* Subtle ambient background bleed synced to current time of day */}
      <img
        src={ASSETS.topFloorCutaway}
        alt=""
        aria-hidden="true"
        className="stage-ambient-bleed"
        draggable={false}
      />

      {/* Clean, symmetrical top architectural navigation bar */}
      <header className="view-hud-top">
        <div className="view-hud-left">
          <NavButton
            label="EXTERIOR VIEW"
            variant="secondary"
            onClick={onReturnExterior}
            testId="exterior-view-btn"
            icon={
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <path
                  d="M12.5 8H3.5M3.5 8L7.5 4M3.5 8L7.5 12"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
          />
        </div>

        <div className="view-hud-center">
          <span className="hud-eyebrow">MANTISM</span>
          <h2 className="hud-title">TOP FLOOR</h2>
        </div>

        <div className="view-hud-right" aria-hidden="true" />
      </header>

      {/*
        Exact 16:9 aspect-ratio-locked floor plate frame fitted cleanly inside the viewport.
        Preserves the full manta-ray silhouette with zero cropping and guarantees that every
        percentage-positioned room marker and lighting overlay stays pixel-locked across all screen dimensions.
      */}
      <div className="cutaway-viewport">
        <div className="cutaway-frame" data-testid="cutaway-frame">
          <img
            src={ASSETS.topFloorCutaway}
            alt="MANTISM 90-degree top-down upper-floor cutaway showing Master Bedroom, Master Bathroom, Games Room, and Spa & Sauna"
            className="cutaway-image"
            draggable={false}
          />

          {/* Non-destructive daylight & pitch-black night interior illumination overlays */}
          <div className="time-atmosphere time-atmosphere--noon cutaway-blend-layer" aria-hidden="true" />
          <div className="time-atmosphere time-atmosphere--night-cutaway cutaway-blend-layer" aria-hidden="true" />

          <div className="cutaway-night-lights" aria-hidden="true">
            <img
              src={ASSETS.topFloorCutaway}
              alt=""
              className="cutaway-night-lights__rooms-extract"
              draggable={false}
            />
            <img
              src={ASSETS.topFloorCutaway}
              alt=""
              className="cutaway-night-lights__pool-extract"
              draggable={false}
            />
            <div className="cutaway-night-lights__bedroom-glow" />
            <div className="cutaway-night-lights__games-glow" />
            <div className="cutaway-night-lights__spa-glow" />
            <div className="cutaway-night-lights__pool-glow" />
          </div>

          <div className="cutaway-markers-layer" aria-label="Upper Floor Rooms">
            {TOP_FLOOR_ROOMS.map((room) => (
              <RoomMarker key={room.id} room={room} onSelect={onSelectRoom} />
            ))}
          </div>
        </div>

        {/* Portrait / 9:16 mobile room index (hidden on desktop/landscape) */}
        <div
          className="mobile-room-dock"
          role="region"
          aria-label="Top Floor Rooms"
          data-testid="mobile-room-dock"
        >
          <div className="mobile-room-dock__header">
            <span className="mobile-room-dock__eyebrow">UPPER FLOOR SPACES</span>
            <span className="mobile-room-dock__hint">TAP SPA &amp; SAUNA FOR 360°</span>
          </div>

          <div className="mobile-room-dock__grid">
            {TOP_FLOOR_ROOMS.map((room) =>
              room.interactive ? (
                <button
                  key={room.id}
                  type="button"
                  className="mobile-room-card mobile-room-card--active"
                  onClick={() => onSelectRoom(room)}
                  data-testid={`mobile-room-${room.id}`}
                >
                  <span className="mobile-room-card__dot mobile-room-card__dot--active" aria-hidden="true" />
                  <span className="mobile-room-card__body">
                    <span className="mobile-room-card__name">{room.name}</span>
                    <span className="mobile-room-card__meta">360° PANORAMA</span>
                  </span>
                  <span className="mobile-room-card__arrow" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
                        stroke="currentColor"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </button>
              ) : (
                <div
                  key={room.id}
                  className="mobile-room-card mobile-room-card--inactive"
                  aria-disabled="true"
                  data-testid={`mobile-room-${room.id}`}
                >
                  <span className="mobile-room-card__dot" aria-hidden="true" />
                  <span className="mobile-room-card__body">
                    <span className="mobile-room-card__name">{room.name}</span>
                    <span className="mobile-room-card__meta">PHASE 2</span>
                  </span>
                </div>
              ),
            )}
          </div>
        </div>
      </div>

      {/* Unified bottom Time Slider dock (positioned cleanly at bottom on both desktop and 9:16 mobile) */}
      <div className="cutaway-bottom-dock" data-testid="cutaway-dock">
        <div className="bottom-command-dock">
          <div className="bottom-command-dock__time">
            <TimeSlider value={timeValue} onChange={onTimeChange} compact />
          </div>
        </div>
      </div>
    </section>
  );
}
