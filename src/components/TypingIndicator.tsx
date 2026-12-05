import { motion, useReducedMotion } from 'motion/react';

interface TypingIndicatorProps {
  label?: string;
  compact?: boolean;
}

export function TypingIndicator({ label, compact = false }: TypingIndicatorProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <span
      className={`inline-flex items-center gap-2 text-[13px] text-[var(--text-muted)] ${
        compact ? '' : 'py-0.5'
      }`}
      aria-live="polite"
    >
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        {[0, 1, 2].map((index) =>
          shouldReduceMotion ? (
            <span
              key={index}
              className="w-1.5 h-1.5 rounded-full bg-[var(--accent-border)]"
            />
          ) : (
            <motion.span
              key={index}
              className="w-1.5 h-1.5 rounded-full bg-[var(--accent-border)]"
              animate={{
                opacity: [0.35, 1, 0.35],
                y: [0, -2.5, 0],
              }}
              transition={{
                duration: 1.05,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: index * 0.16,
              }}
            />
          )
        )}
      </span>
      {label && <span>{label}</span>}
    </span>
  );
}
