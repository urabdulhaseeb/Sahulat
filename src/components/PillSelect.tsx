import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface PillSelectOption<T extends string | number> {
  value: T;
  label: string;
}

interface PillSelectProps<T extends string | number> {
  id?: string;
  ariaLabel?: string;
  value: T | '';
  placeholder?: string;
  options: Array<PillSelectOption<T>>;
  onChange: (value: T) => void;
  className?: string;
  menuAlign?: 'left' | 'right';
}

export function PillSelect<T extends string | number>({
  id,
  ariaLabel,
  value,
  placeholder = 'Select...',
  options,
  onChange,
  className = '',
  menuAlign = 'left',
}: PillSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div className={`relative ${className}`} ref={rootRef}>
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full inline-flex items-center justify-between gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 min-h-[44px] sm:min-h-[40px] text-[13px] font-medium text-[var(--ink-1)] hover:border-[var(--accent)] hover:bg-[var(--bg-app)]/50 transition-colors duration-150"
      >
        <span className={`truncate ${selectedOption ? 'text-[var(--ink-1)]' : 'text-[var(--muted)]'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[var(--muted)] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          strokeWidth={1.5}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-labelledby={id}
          className={`absolute top-full mt-2 min-w-full w-max max-w-[min(92vw,320px)] bg-[var(--surface)] border border-[var(--border)] rounded-[20px] shadow-[var(--shadow-float)] p-1.5 z-50 max-h-[280px] overflow-y-auto ${
            menuAlign === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 min-h-[40px] rounded-[12px] text-[13px] font-medium flex items-center justify-between gap-3 transition-colors duration-150 ${
                  isSelected
                    ? 'bg-[var(--accent-soft)] text-[var(--ink-1)]'
                    : 'text-[var(--ink-2)] hover:bg-[var(--bg-app)] hover:text-[var(--ink-1)]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <Check className="w-4 h-4 text-[var(--accent-text)] shrink-0" strokeWidth={1.75} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
