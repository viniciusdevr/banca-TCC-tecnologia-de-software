import type { ReactNode } from 'react';

interface AlertProps {
  variant: 'success' | 'danger' | 'warning' | 'info';
  children: ReactNode;
  onClose?: () => void;
}

export const Alert = ({ variant, children, onClose }: AlertProps) => {
  return (
    <div className={`alert alert-${variant} d-flex justify-content-between align-items-center`} role="alert">
      <div>{children}</div>
      {onClose && <button type="button" className="btn-close" onClick={onClose}></button>}
    </div>
  );
};
