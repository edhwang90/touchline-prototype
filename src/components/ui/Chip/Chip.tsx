import type { ButtonHTMLAttributes } from 'react';
import './Chip.scss';

/** Props for Chip. */
export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** What the chip adds, e.g. "Chelsea". */
  label: string;
  /** Muted text after the label, e.g. "Covers Liverpool". */
  detail?: string;
}

/** A dashed "+ name" chip that adds a suggestion. Give it an `aria-label` that says what it does. */
export const Chip = ({ label, detail, className, type = 'button', ...rest }: ChipProps) => {
  return (
    <button type={type} className={className ? `chip ${className}` : 'chip'} {...rest}>
      + {label}
      {detail && <span className="chip-detail"> · {detail}</span>}
    </button>
  );
};
