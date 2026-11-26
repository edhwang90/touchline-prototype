import './ConfidenceMeter.scss';

/** Props for ConfidenceMeter. */
export interface ConfidenceMeterProps {
  /** 0–5. A segment is full from its number up, and half full from half a point below it. */
  value: number;
  /** sm for thread cards, lg for the selected thread. */
  size?: 'sm' | 'lg';
}

const SEGMENTS = [1, 2, 3, 4, 5];

const segmentClass = (value: number, segment: number) => {
  if (value >= segment) return 'confidence-meter-segment confidence-meter-segment-full';
  if (value >= segment - 0.5) return 'confidence-meter-segment confidence-meter-segment-half';
  return 'confidence-meter-segment';
};

/** Five segments showing how likely a rumoured move is, out of 5. */
export const ConfidenceMeter = ({ value, size = 'sm' }: ConfidenceMeterProps) => {
  return (
    <span
      role="img"
      aria-label={`Confidence ${value.toFixed(1)} out of 5`}
      className={`confidence-meter confidence-meter-${size}`}
    >
      {SEGMENTS.map((segment) => (
        <span key={segment} className={segmentClass(value, segment)} />
      ))}
    </span>
  );
};
