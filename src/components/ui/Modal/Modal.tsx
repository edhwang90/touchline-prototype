import { X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import './Modal.scss';

/** Props for Modal. */
export interface ModalProps {
  open: boolean;
  /** Called on Escape, the close button, or a click on the backdrop. */
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
}

/**
 * A modal dialog built on the native `<dialog>`: the page behind is inert, so focus stays inside,
 * and Escape closes it. Put `autoFocus` on the field that should take focus first.
 */
export const Modal = ({ open, onClose, title, description, children }: ModalProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Children mount only once the dialog is open: a closed dialog can't take focus, so their
  // autoFocus would miss and showModal() would leave focus on the close button.
  const [isShown, setIsShown] = useState(false);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    setIsShown(open);
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={titleId}
      onClose={onClose}
      // The dialog itself is only the click target outside its content, i.e. the backdrop.
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="modal-content">
        <div className="modal-top">
          <div>
            <h2 id={titleId} className="modal-title">
              {title}
            </h2>
            {description && <p className="modal-description">{description}</p>}
          </div>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            <X size={14} aria-hidden="true" />
          </button>
        </div>
        {isShown && children}
      </div>
    </dialog>
  );
};
