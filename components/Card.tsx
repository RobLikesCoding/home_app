import React from 'react';

interface CardProps {
  title: string;
  icon?: string;
  children: React.ReactNode;
  className?: string;
}

const Card: React.FC<CardProps> = ({ title, icon, children, className = '' }) => (
  <div className={`dashboard-card p-5 ${className}`}>
    <div className="flex items-center gap-2 mb-4 shrink-0">
      {icon && (
        <span className="material-symbols-outlined text-secondary" style={{ fontSize: '1rem' }}>
          {icon}
        </span>
      )}
      <h2 className="text-secondary" style={{ fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase' }}>{title}</h2>
    </div>
    <div className="flex-1 min-h-0 overflow-hidden">
      {children}
    </div>
  </div>
);

export default Card;
