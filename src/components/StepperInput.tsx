import { useCallback, useEffect, useRef, type KeyboardEvent } from 'react';
import { Minus, Plus } from 'lucide-react';

export interface StepperChip {
  value: number;
  label: string;
}

export interface UsageBandSegment {
  label: string;
  active: boolean;
}

interface StepperInputProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unitSuffix: string;
  onChange: (nextValue: number) => void;
  chips: StepperChip[];
  usageBands?: UsageBandSegment[];
  activeBandLabel?: string;
}

export function StepperInput({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unitSuffix,
  onChange,
  chips,
  usageBands,
  activeBandLabel,
}: StepperInputProps) {
  const valueRef = useRef(value);
  valueRef.current = value;

  const delayTimerRef = useRef<number | null>(null);
  const repeatTimerRef = useRef<number | null>(null);

  const clampValue = useCallback(
    (next: number) => Math.min(max, Math.max(min, next)),
    [min, max]
  );

  const stopHold = useCallback(() => {
    if (delayTimerRef.current !== null) {
      window.clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
    if (repeatTimerRef.current !== null) {
      window.clearInterval(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopHold();
  }, [stopHold]);

  const stepBy = useCallback(
    (delta: number) => {
      const next = clampValue(valueRef.current + delta);
      valueRef.current = next;
      onChange(next);
    },
    [clampValue, onChange]
  );

  const startHold = (delta: number) => {
    stopHold();
    stepBy(delta);
    delayTimerRef.current = window.setTimeout(() => {
      repeatTimerRef.current = window.setInterval(() => {
        stepBy(delta);
      }, 75);
    }, 340);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      stepBy(step);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      stepBy(-step);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[14px] font-medium text-[var(--ink-1)]">
          {label}
        </label>
        <span
          aria-live="polite"
          className="text-[12px] font-mono tabular-nums font-medium text-[var(--accent-text)]"
        >
          {value} {unitSuffix}
        </span>
      </div>

      {/* Central Stepper Row: 56px circular - / + buttons and oversized tabular numeral input */}
      <div
        role="spinbutton"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        className="flex items-center justify-between gap-3 rounded-[24px] bg-[var(--bg-app)]/70 border border-[var(--border)] px-3 py-3"
      >
        <button
          type="button"
          onPointerDown={() => startHold(-step)}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              stepBy(-step);
            }
          }}
          disabled={value <= min}
          aria-label={`Decrease ${label} by ${step} ${unitSuffix}`}
          className="w-14 h-14 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--ink-1)] flex items-center justify-center shrink-0 shadow-xs hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/50 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150"
        >
          <Minus className="w-5 h-5" strokeWidth={1.75} />
        </button>

        <div className="flex-1 min-w-0 flex flex-col items-center justify-center">
          <div className="flex items-baseline justify-center gap-1.5 w-full">
            <input
              id={id}
              type="number"
              inputMode="numeric"
              min={min}
              max={max}
              step={step}
              value={value}
              onKeyDown={handleKeyDown}
              onChange={(e) => {
                const parsed = Number(e.target.value);
                onChange(Number.isNaN(parsed) ? min : clampValue(parsed));
              }}
              className="w-28 sm:w-32 bg-transparent border-0 text-center font-display font-medium tabular-nums text-[44px] sm:text-[52px] leading-none tracking-[-0.03em] text-[var(--ink-1)] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <span className="text-[14px] font-medium text-[var(--muted)] shrink-0">
              {unitSuffix}
            </span>
          </div>
        </div>

        <button
          type="button"
          onPointerDown={() => startHold(step)}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              stepBy(step);
            }
          }}
          disabled={value >= max}
          aria-label={`Increase ${label} by ${step} ${unitSuffix}`}
          className="w-14 h-14 rounded-full bg-[var(--ink-1)] border border-[var(--ink-1)] text-white flex items-center justify-center shrink-0 shadow-xs hover:bg-[var(--ink-2)] hover:shadow-[0_0_0_3px_rgba(147,213,225,0.45)] active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150"
        >
          <Plus className="w-5 h-5" strokeWidth={1.75} />
        </button>
      </div>

      {/* Read-only Segmented Usage Band */}
      {usageBands && usageBands.length > 0 && (
        <div className="space-y-1.5">
          <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
            {usageBands.map((band) => (
              <div
                key={band.label}
                className={`h-2 rounded-full transition-colors duration-200 ${
                  band.active ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
                }`}
              />
            ))}
          </div>
          {activeBandLabel && (
            <div className="text-[12px] text-[var(--muted)] flex items-center justify-between">
              <span>Current slab band</span>
              <span className="font-medium text-[var(--ink-1)]">{activeBandLabel}</span>
            </div>
          )}
        </div>
      )}

      {/* Quick-Pick Pill Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {chips.map((chip) => {
          const isActive = value === chip.value;
          return (
            <button
              key={`${chip.value}-${chip.label}`}
              type="button"
              onClick={() => onChange(chip.value)}
              className={`px-3 py-1.5 min-h-[36px] rounded-full text-[12px] font-medium transition-all duration-150 active:scale-95 ${
                isActive
                  ? 'bg-[var(--accent)] text-[var(--ink-1)] border border-[var(--accent)] shadow-xs'
                  : 'bg-[var(--surface)] text-[var(--ink-2)] border border-[var(--border)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/50'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
