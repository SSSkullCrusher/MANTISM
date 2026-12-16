import { useEffect, useState } from 'react';
import { ASSETS } from '../data/rooms';
import { NavButton } from './NavButton';
import { TimeSlider } from './TimeSlider';

interface ExteriorViewProps {
  isActive: boolean;
  timeValue: number;
  onTimeChange: (value: number) => void;
  onExploreHouse: () => void;
}

export function ExteriorView({
  isActive,
  timeValue,
  onTimeChange,
  onExploreHouse,
}: ExteriorViewProps) {
  const [isFloorMenuOpen, setIsFloorMenuOpen] = useState(false);

  // Reset floor selector when navigating away from the exterior view
  useEffect(() => {
    if (!isActive) {
      setIsFloorMenuOpen(false);
    }
  }, [isActive]);

  // Allow Escape to close the floor selector back to the EXPLORE HOUSE button
  useEffect(() => {
    if (!isFloorMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFloorMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFloorMenuOpen]);

  return (
    <section
      className={`view-layer exterior-view ${isActive ? 'view-layer--active' : 'view-layer--hidden'}`}
      aria-hidden={!isActive}
      aria-label="MANTISM Exterior View"
      data-testid="exterior-view"
    >
      {/* Subtle ambient edge bleed synced continuously to current time of day */}
      <img
        src={ASSETS.exterior}
        alt=""
        aria-hidden="true"
        className="stage-ambient-bleed"
        draggable={false}
      />

      {/*
        Exact 16:9 architectural frame locking the original exterior image and
        continuous daylight / pitch-black night illumination passes to identical
        coordinates across desktop and 9:16 mobile viewports.
      */}
      <div className="exterior-stage">
        <div className="exterior-frame">
          <img
            src={ASSETS.exterior}
            alt="MANTISM coastal luxury architectural residence inspired by a manta ray silhouette"
            className="exterior-image"
            draggable={false}
          />

          {/* Pure atmospheric daylight radiance (Noon) and pitch-black coastal night surround (Night) */}
          <div className="time-atmosphere time-atmosphere--noon" aria-hidden="true" />
          <div className="time-atmosphere time-atmosphere--night-exterior" aria-hidden="true" />

          {/*
            Night-mode architectural illumination pass:
            Uses the real exterior image blended with `screen` strictly over the glass façade
            and infinity pool basin, paired with warm interior & pool light blooms so the
            villa's actual lights shine brightly out of pitch-black coastal night.
          */}
          <div className="villa-night-lights" aria-hidden="true">
            <img
              src={ASSETS.exterior}
              alt=""
              className="villa-night-lights__facade-extract"
              draggable={false}
            />
            <img
              src={ASSETS.exterior}
              alt=""
              className="villa-night-lights__pool-extract"
              draggable={false}
            />
            <div className="villa-night-lights__warm-bloom" />
            <div className="villa-night-lights__wing-left" />
            <div className="villa-night-lights__wing-right" />
            <div className="villa-night-lights__pool-glow" />
          </div>
        </div>
      </div>

      {/* Whisper-light edge vignettes exclusively at top & bottom borders for typography clarity */}
      <div className="exterior-vignette-top" aria-hidden="true" />
      <div className="exterior-vignette-bottom" aria-hidden="true" />

      {/* Minimal, perfectly symmetrical architectural header */}
      <header className="exterior-header">
        <h1 className="brand-title">MANTISM</h1>
        <div className="brand-rule" aria-hidden="true" />
      </header>

      {/* Unified bottom architectural dock (Floor Selector + Time Slider + EXPLORE HOUSE) */}
      <div className="exterior-actions">
        {isFloorMenuOpen && (
          <div
            className="floor-selector"
            role="group"
            aria-label="Select a floor to explore"
            data-testid="floor-selector"
          >
            <div className="floor-selector__header">
              <span className="floor-selector__eyebrow">SELECT LEVEL</span>
              <button
                type="button"
                className="floor-selector__close"
                onClick={() => setIsFloorMenuOpen(false)}
                aria-label="Close floor selection"
                data-testid="floor-selector-close"
              >
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M4 4L12 12M12 4L4 12"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <div className="floor-selector__options">
              <button
                type="button"
                className="floor-option floor-option--active"
                onClick={onExploreHouse}
                data-testid="select-top-floor-btn"
              >
                <span className="floor-option__dot" aria-hidden="true" />
                <span className="floor-option__text">
                  <span className="floor-option__title">TOP FLOOR</span>
                  <span className="floor-option__sub">UPPER LEVEL CUTAWAY</span>
                </span>
                <span className="floor-option__arrow" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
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

              <button
                type="button"
                className="floor-option floor-option--disabled"
                disabled
                aria-disabled="true"
                data-testid="select-bottom-floor-btn"
              >
                <span className="floor-option__dot floor-option__dot--muted" aria-hidden="true" />
                <span className="floor-option__text">
                  <span className="floor-option__title">BOTTOM FLOOR</span>
                  <span className="floor-option__sub">COMING SOON</span>
                </span>
              </button>
            </div>
          </div>
        )}

        <div className="bottom-command-dock exterior-dock" data-testid="exterior-dock">
          <div className="bottom-command-dock__time">
            <TimeSlider value={timeValue} onChange={onTimeChange} compact />
          </div>

          {!isFloorMenuOpen && (
            <>
              <span className="bottom-command-dock__divider" aria-hidden="true" />
              <NavButton
                label="EXPLORE HOUSE"
                variant="primary"
                onClick={() => setIsFloorMenuOpen(true)}
                iconPosition="right"
                testId="explore-house-btn"
                icon={
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path
                      d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
                      stroke="currentColor"
                      strokeWidth="1.25"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                }
              />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
