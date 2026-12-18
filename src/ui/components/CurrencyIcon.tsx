import React from 'react';
import { DollarSign } from 'lucide-react';

interface CurrencyIconProps {
  className?: string;
  strokeWidth?: number;
  tone?: 'default' | 'bright';
}

/**
 * Unified green dollar symbol ($) icon used across every currency display,
 * price tag, reward badge, shop card, event payout, and challenge prize.
 */
export const CurrencyIcon: React.FC<CurrencyIconProps> = ({
  className = 'w-3.5 h-3.5',
  strokeWidth = 2.4,
  tone = 'default',
}) => {
  const colorClass =
    tone === 'bright'
      ? 'text-[#22C55E] dark:text-[#4ADE80]'
      : 'text-[#16A34A] dark:text-[#4ADE80]';
  return (
    <DollarSign
      aria-hidden="true"
      className={`${colorClass} shrink-0 ${className}`}
      strokeWidth={strokeWidth}
    />
  );
};
