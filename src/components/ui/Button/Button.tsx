import type { ButtonHTMLAttributes } from 'react';
import './Button.scss';

/** Visual style of a Button. */
export type ButtonVariant = 'primary' | 'secondary' | 'pill';

/** Props for Button. */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Defaults to "secondary" (outlined). "pill" is the rounded filter style. */
  variant?: ButtonVariant;
  /** Makes the button a toggle and sets `aria-pressed`. Leave undefined for normal buttons. */
  pressed?: boolean;
}

/** The standard button. Use `pressed` for toggles such as feed filters. */
export const Button = ({
  variant = 'secondary',
  pressed,
  className,
  type = 'button',
  ...rest
}: ButtonProps) => {
  const classes = ['button', `button-${variant}`, pressed ? 'button-pressed' : '', className ?? '']
    .filter(Boolean)
    .join(' ');
  return <button type={type} aria-pressed={pressed} className={classes} {...rest} />;
};
