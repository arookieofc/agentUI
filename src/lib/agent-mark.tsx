import React from 'react';
import { cn } from './utils';

export type AgentMarkVariant = 'bot' | 'spark' | 'grid' | 'orbit' | 'shield' | 'code';

/**
 * High-craft 8x8 pixel-art agent sprites inspired by affectUI's signature pixel marks.
 * Legend: 0 = empty, 1 = primary color, 2 = bright highlight/eye, 3 = soft tint
 */
const SPRITES: Record<AgentMarkVariant, number[][]> = {
  bot: [
    [0, 0, 1, 0, 0, 1, 0, 0],
    [0, 0, 0, 1, 1, 0, 0, 0],
    [0, 1, 1, 1, 1, 1, 1, 0],
    [1, 1, 2, 1, 1, 2, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1],
    [0, 1, 3, 1, 1, 3, 1, 0],
    [0, 0, 1, 0, 0, 1, 0, 0],
    [0, 1, 0, 0, 0, 0, 1, 0],
  ],
  spark: [
    [0, 0, 0, 1, 1, 0, 0, 0],
    [0, 0, 1, 3, 3, 1, 0, 0],
    [0, 1, 1, 2, 2, 1, 1, 0],
    [1, 3, 2, 1, 1, 2, 3, 1],
    [1, 3, 2, 1, 1, 2, 3, 1],
    [0, 1, 1, 2, 2, 1, 1, 0],
    [0, 0, 1, 3, 3, 1, 0, 0],
    [0, 0, 0, 1, 1, 0, 0, 0],
  ],
  grid: [
    [0, 1, 1, 0, 0, 1, 1, 0],
    [1, 1, 1, 1, 1, 1, 1, 1],
    [1, 2, 1, 3, 3, 1, 2, 1],
    [1, 1, 1, 1, 1, 1, 1, 1],
    [0, 1, 1, 2, 2, 1, 1, 0],
    [0, 1, 3, 1, 1, 3, 1, 0],
    [1, 0, 1, 0, 0, 1, 0, 1],
    [0, 0, 1, 0, 0, 1, 0, 0],
  ],
  orbit: [
    [0, 0, 1, 1, 1, 1, 0, 0],
    [0, 1, 3, 1, 1, 3, 1, 0],
    [1, 1, 2, 1, 1, 2, 1, 1],
    [1, 1, 1, 3, 3, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1],
    [0, 1, 1, 2, 2, 1, 1, 0],
    [0, 0, 1, 0, 0, 1, 0, 0],
    [0, 1, 1, 0, 0, 1, 1, 0],
  ],
  shield: [
    [0, 1, 1, 1, 1, 1, 1, 0],
    [1, 1, 3, 1, 1, 3, 1, 1],
    [1, 1, 2, 1, 1, 2, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1],
    [0, 1, 1, 2, 2, 1, 1, 0],
    [0, 0, 1, 1, 1, 1, 0, 0],
    [0, 0, 0, 1, 1, 0, 0, 0],
    [0, 0, 0, 3, 3, 0, 0, 0],
  ],
  code: [
    [0, 0, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 1, 1, 1, 1, 0],
    [1, 1, 2, 1, 1, 2, 1, 1],
    [1, 3, 1, 1, 1, 1, 3, 1],
    [1, 1, 1, 2, 2, 1, 1, 1],
    [0, 1, 1, 1, 1, 1, 1, 0],
    [0, 1, 0, 1, 1, 0, 1, 0],
    [1, 0, 0, 0, 0, 0, 0, 1],
  ],
};

export interface AgentPixelMarkProps {
  variant?: AgentMarkVariant;
  color?: string;
  size?: number;
  className?: string;
  active?: boolean;
}

export const AgentPixelMark: React.FC<AgentPixelMarkProps> = ({
  variant = 'bot',
  color = '#1d93d2',
  size = 18,
  className,
  active = false,
}) => {
  const grid = SPRITES[variant] ?? SPRITES.bot;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 8 8"
      className={cn('shrink-0', active && 'animate-pulse', className)}
      aria-hidden="true"
    >
      {grid.map((row, y) =>
        row.map((cell, x) => {
          if (!cell) return null;
          const opacity = cell === 1 ? 1 : cell === 3 ? 0.55 : 0.96;
          const fill = cell === 2 ? '#ffffff' : color;
          return (
            <rect
              key={`${x}-${y}`}
              x={x + 0.08}
              y={y + 0.08}
              width={0.84}
              height={0.84}
              rx={0.22}
              fill={fill}
              fillOpacity={opacity}
            />
          );
        })
      )}
    </svg>
  );
};
