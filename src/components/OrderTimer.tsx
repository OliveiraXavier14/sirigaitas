import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { getElapsedTimeFormatted, getElapsedTimeMinutes } from '../lib/format';

interface OrderTimerProps {
  createdAt: string;
  showIcon?: boolean;
}

export const OrderTimer: React.FC<OrderTimerProps> = ({ createdAt, showIcon = true }) => {
  const [formatted, setFormatted] = useState<string>(() => getElapsedTimeFormatted(createdAt));
  const [minutes, setMinutes] = useState<number>(() => getElapsedTimeMinutes(createdAt));

  useEffect(() => {
    const interval = setInterval(() => {
      setFormatted(getElapsedTimeFormatted(createdAt));
      setMinutes(getElapsedTimeMinutes(createdAt));
    }, 1000);

    return () => clearInterval(interval);
  }, [createdAt]);

  let badgeColor = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
  if (minutes >= 10) {
    badgeColor = 'bg-red-500/15 text-red-400 border-red-500/30 animate-pulse';
  } else if (minutes >= 5) {
    badgeColor = 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  }

  return (
    <span
      className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badgeColor}`}
    >
      {showIcon && <Clock className="w-3.5 h-3.5" />}
      <span>{formatted}</span>
    </span>
  );
};
