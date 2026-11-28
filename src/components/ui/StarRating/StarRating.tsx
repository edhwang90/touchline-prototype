import { useId } from 'react';
import './StarRating.scss';

const STARS = [1, 2, 3, 4, 5] as const;

/** Props for StarRating. */
export interface StarRatingProps {
  /** Accessible name of the group, e.g. "Reliability for Official site (Liverpool)". */
  label: string;
  /** 1–5, or 0 while none is picked. */
  value: number;
  onChange: (value: number) => void;
}

/**
 * Five stars to pick a 1–5 rating, followed by "4/5". Each star is a native radio, so arrow keys
 * move and pick like any radio group.
 */
export const StarRating = ({ label, value, onChange }: StarRatingProps) => {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label} className="star-rating">
      {STARS.map((n) => (
        <label
          key={n}
          className={n <= value ? 'star-rating-star star-rating-on' : 'star-rating-star'}
        >
          <input
            type="radio"
            name={name}
            className="star-rating-input"
            checked={n === value}
            onChange={() => onChange(n)}
          />
          <span aria-hidden="true">★</span>
          <span className="visually-hidden">{n === 1 ? '1 star' : `${n} stars`}</span>
        </label>
      ))}
      <span className="star-rating-value" aria-hidden="true">
        {value > 0 ? value : '–'}/5
      </span>
    </div>
  );
};
