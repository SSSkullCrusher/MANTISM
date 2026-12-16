import type { ReactNode } from 'react';

interface NavButtonProps {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
  icon?: ReactNode;
  iconPosition?: 'left' | 'right';
  ariaLabel?: string;
  testId?: string;
}

export function NavButton({
  label,
  onClick,
  variant = 'secondary',
  icon,
  iconPosition = 'left',
  ariaLabel,
  testId,
}: NavButtonProps) {
  return (
    <button
      type="button"
      className={`nav-btn nav-btn--${variant}`}
      onClick={onClick}
      aria-label={ariaLabel ?? label}
      data-testid={testId}
    >
      <span className="nav-btn__glow" aria-hidden="true" />
      <span className="nav-btn__content">
        {icon && iconPosition === 'left' && (
          <span className="nav-btn__icon nav-btn__icon--left" aria-hidden="true">
            {icon}
          </span>
        )}
        <span className="nav-btn__label">{label}</span>
        {icon && iconPosition === 'right' && (
          <span className="nav-btn__icon nav-btn__icon--right" aria-hidden="true">
            {icon}
          </span>
        )}
      </span>
    </button>
  );
}
