import { cloneElement, isValidElement, type ReactNode, useId, useState } from 'react';
import './Tooltip.scss';

/** Props for Tooltip. */
export interface TooltipProps {
  /** What the user hovers or focuses to see the tooltip, such as an icon or a button. */
  trigger: ReactNode;
  /** The tooltip's content: any text or markup. */
  children: ReactNode;
  /**
   * Which edge of the trigger the bubble lines up with: its middle, or its right edge, for a
   * trigger at the right of a narrow panel.
   */
  align?: 'center' | 'end';
  /** Classes for the wrapper around the trigger, e.g. to place it in a flex row. */
  className?: string;
}

/**
 * A small bubble above its trigger, shown while the trigger is hovered or focused and closed on
 * Escape. Its children are its content. The trigger is described by it while it shows.
 */
export const Tooltip = ({ trigger, children, align = 'center', className }: TooltipProps) => {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const open = () => setIsOpen(true);
  const close = () => setIsOpen(false);

  // The trigger itself is described, so a focused button announces the tooltip.
  const described = isValidElement<{ 'aria-describedby'?: string }>(trigger)
    ? cloneElement(trigger, { 'aria-describedby': isOpen ? id : undefined })
    : trigger;

  return (
    <div
      className={className ? `tooltip ${className}` : 'tooltip'}
      onMouseEnter={open}
      onMouseLeave={close}
      onFocus={open}
      onBlur={close}
      onKeyDown={(event) => {
        if (event.key === 'Escape') close();
      }}
    >
      {described}
      {isOpen && (
        <div role="tooltip" id={id} className={`tooltip-bubble tooltip-bubble-${align}`}>
          {children}
        </div>
      )}
    </div>
  );
};
