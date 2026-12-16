import { useState } from 'react';
import type { RoomMarkerData } from '../types/experience';

interface RoomMarkerProps {
  room: RoomMarkerData;
  onSelect: (room: RoomMarkerData) => void;
}

export function RoomMarker({ room, onSelect }: RoomMarkerProps) {
  const [isHovered, setIsHovered] = useState(false);

  const positionStyle = {
    left: `${room.x}%`,
    top: `${room.y}%`,
  };

  if (!room.interactive) {
    return (
      <div
        className={`room-marker room-marker--inactive ${isHovered ? 'is-hovered' : ''}`}
        style={positionStyle}
        role="img"
        aria-label={`${room.name} (inactive in Phase 1)`}
        aria-disabled="true"
        data-testid={`marker-${room.id}`}
        data-interactive="false"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <span className="room-marker__tooltip room-marker__tooltip--inactive">
          <span className="room-marker__name">{room.name}</span>
        </span>
        <span className="room-marker__beacon" aria-hidden="true">
          <span className="room-marker__ring-static" />
          <span className="room-marker__core-static" />
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      className={`room-marker room-marker--active ${isHovered ? 'is-hovered' : ''}`}
      style={positionStyle}
      aria-label={`Enter ${room.name} 360-degree panorama`}
      data-testid={`marker-${room.id}`}
      data-interactive="true"
      onClick={() => onSelect(room)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsHovered(true)}
      onBlur={() => setIsHovered(false)}
    >
      <span className="room-marker__tooltip room-marker__tooltip--active">
        <span className="room-marker__name">{room.name}</span>
        <span className="room-marker__meta">360° VIEW</span>
      </span>
      <span className="room-marker__beacon" aria-hidden="true">
        <span className="room-marker__pulse" />
        <span className="room-marker__ring-outer" />
        <span className="room-marker__ring-inner" />
        <span className="room-marker__core" />
      </span>
    </button>
  );
}
