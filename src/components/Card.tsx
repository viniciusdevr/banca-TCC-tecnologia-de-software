import type { ReactNode } from 'react';

interface CardProps {
  title?: string;
  children: ReactNode;
  className?: string;
}

export const Card = ({ title, children, className = '' }: CardProps) => {
  return (
    <div className={`card cartao ${className}`}>
      <div className="card-body">
        {title && <h5 className="card-title fw-semibold mb-3">{title}</h5>}
        {children}
      </div>
    </div>
  );
};
