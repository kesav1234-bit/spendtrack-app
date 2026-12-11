import React, { useRef } from 'react';

export type CardAccent = 'emerald' | 'rose' | 'sky' | 'violet' | 'amber' | 'slate';

const ACCENT_VARS: Record<CardAccent, { spot: string; border: string }> = {
  emerald: {
    spot: 'rgba(16, 185, 129, 0.12)',
    border: 'rgba(16, 185, 129, 0.45)',
  },
  rose: {
    spot: 'rgba(244, 63, 94, 0.11)',
    border: 'rgba(244, 63, 94, 0.42)',
  },
  sky: {
    spot: 'rgba(14, 165, 233, 0.12)',
    border: 'rgba(14, 165, 233, 0.45)',
  },
  violet: {
    spot: 'rgba(139, 92, 246, 0.12)',
    border: 'rgba(139, 92, 246, 0.45)',
  },
  amber: {
    spot: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.45)',
  },
  slate: {
    spot: 'rgba(100, 116, 139, 0.09)',
    border: 'rgba(100, 116, 139, 0.35)',
  },
};

interface InteractiveCardProps extends React.HTMLAttributes<HTMLDivElement> {
  accent?: CardAccent;
  tilt?: boolean;
  tiltStrength?: number;
  children: React.ReactNode;
}

export const InteractiveCard: React.FC<InteractiveCardProps> = ({
  accent = 'emerald',
  tilt = true,
  tiltStrength = 3.2,
  className = '',
  style,
  onMouseMove,
  onMouseLeave,
  children,
  ...rest
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const vars = ACCENT_VARS[accent];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      el.style.setProperty('--spot-x', `${x}px`);
      el.style.setProperty('--spot-y', `${y}px`);

      if (tilt && window.matchMedia('(pointer: fine)').matches) {
        const px = (x / rect.width - 0.5) * 2; // -1 to 1
        const py = (y / rect.height - 0.5) * 2; // -1 to 1
        const rx = (-py * tiltStrength).toFixed(2);
        const ry = (px * tiltStrength).toFixed(2);
        el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-2px)`;
      }
    }
    onMouseMove?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (el) {
      el.style.transform = '';
    }
    onMouseLeave?.(e);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        {
          '--spot-color': vars.spot,
          '--spot-border': vars.border,
          ...style,
        } as React.CSSProperties
      }
      className={`interactive-card rounded-2xl border border-slate-200/80 bg-white/95 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)] hover:shadow-[0_14px_30px_-10px_rgba(15,23,42,0.12)] ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};
