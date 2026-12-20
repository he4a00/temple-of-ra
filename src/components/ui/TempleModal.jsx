'use client';

import { useEffect } from 'react';

export default function TempleModal({
  open,
  onClose,
  title,
  kicker,
  children,
  footer,
  size = 'md',
  className = '',
  closeOnBackdrop = true,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="tm-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div className={`tm-dialog tm-${size} ${className}`}>
        <span className="tm-corner tl" aria-hidden="true" />
        <span className="tm-corner tr" aria-hidden="true" />
        <span className="tm-corner bl" aria-hidden="true" />
        <span className="tm-corner br" aria-hidden="true" />
        <div className="tm-head">
          <div>
            {kicker ? <div className="tm-kicker">{kicker}</div> : null}
            {title ? <h3 className="tm-title">{title}</h3> : null}
          </div>
          {onClose ? (
            <button type="button" className="tm-close" onClick={onClose} aria-label="Close">
              ✕
            </button>
          ) : null}
        </div>
        <div className="tm-body">{children}</div>
        {footer ? <div className="tm-footer">{footer}</div> : null}
      </div>
    </div>
  );
}
