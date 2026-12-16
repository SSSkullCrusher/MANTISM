import type { CSSProperties } from 'react';
import {
  formatTimeFromSlider,
  getTimePhaseLabel,
} from '../utils/timeLighting';

interface TimeSliderProps {
  value: number;
  onChange: (value: number) => void;
  compact?: boolean;
}

export function TimeSlider({
  value,
  onChange,
  compact = false,
}: TimeSliderProps) {
  const clock = formatTimeFromSlider(value);
  const phase = getTimePhaseLabel(value);

  const sliderStyle = {
    '--slider-pct': `${value}%`,
  } as CSSProperties;

  return (
    <div
      className={`time-slider time-slider--${phase} ${compact ? 'time-slider--compact' : ''}`}
      style={sliderStyle}
      role="group"
      aria-label="Time of day lighting slider"
      data-testid="time-slider"
      data-time-phase={phase}
    >
      <div className="time-slider__top">
        <div className="time-slider__clock" aria-live="polite" data-testid="time-clock">
          <span className="time-slider__dot" aria-hidden="true" />
          <span>{clock}</span>
        </div>

        <div className="time-slider__presets">
          <button
            type="button"
            className={`time-slider__tick ${phase === 'noon' ? 'is-active' : ''}`}
            onClick={() => onChange(0)}
            data-testid="time-preset-noon"
          >
            NOON
          </button>
          <button
            type="button"
            className={`time-slider__tick ${phase === 'sunset' ? 'is-active' : ''}`}
            onClick={() => onChange(50)}
            data-testid="time-preset-sunset"
          >
            SUNSET
          </button>
          <button
            type="button"
            className={`time-slider__tick ${phase === 'night' ? 'is-active' : ''}`}
            onClick={() => onChange(100)}
            data-testid="time-preset-night"
          >
            NIGHT
          </button>
        </div>
      </div>

      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="time-slider__input"
        aria-label="Adjust time of day from Noon to Night"
        aria-valuetext={`${clock} (${phase})`}
        data-testid="time-range-input"
      />
    </div>
  );
}
