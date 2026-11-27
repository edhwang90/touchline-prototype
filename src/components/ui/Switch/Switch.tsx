import './Switch.scss';

/** Props for Switch. */
export interface SwitchProps {
  /** Accessible name, e.g. "Turn off Official site (Liverpool)". */
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** An on/off switch. */
export const Switch = ({ label, checked, onChange }: SwitchProps) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={checked ? 'switch switch-on' : 'switch'}
      onClick={() => onChange(!checked)}
    >
      <span className="switch-knob" aria-hidden="true" />
    </button>
  );
};
