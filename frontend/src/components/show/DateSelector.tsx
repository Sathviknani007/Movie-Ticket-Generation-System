import { useMemo } from 'react';
import { formatShortDateChip, toIsoDateString } from '../../utils/format';

interface DateSelectorProps {
  selectedDate: string;
  onChange: (date: string) => void;
  daysCount?: number;
}

export function DateSelector({ selectedDate, onChange, daysCount = 7 }: DateSelectorProps) {
  const dates = useMemo(() => {
    const result: string[] = [];
    const base = new Date();
    for (let i = 0; i < daysCount; i += 1) {
      const next = new Date(base);
      next.setDate(base.getDate() + i);
      result.push(toIsoDateString(next));
    }
    return result;
  }, [daysCount]);

  return (
    <div
      role="tablist"
      aria-label="Select show date"
      className="flex items-center gap-2 overflow-x-auto pb-1"
    >
      {dates.map((dateStr, index) => {
        const { weekday, day, month } = formatShortDateChip(dateStr);
        const isSelected = selectedDate === dateStr;

        return (
          <button
            key={dateStr}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(dateStr)}
            className={`flex min-w-[74px] flex-col items-center rounded-xl border px-3 py-2 text-center transition-all ${
              isSelected
                ? 'border-cinema-accent bg-cinema-accent text-white shadow-glow'
                : 'border-cinema-border bg-cinema-surface text-zinc-300 hover:border-zinc-600 hover:bg-cinema-elevated'
            }`}
          >
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider ${
                isSelected ? 'text-red-100' : 'text-cinema-muted'
              }`}
            >
              {index === 0 ? 'Today' : weekday}
            </span>
            <span className="mt-0.5 text-lg font-extrabold leading-none">{day}</span>
            <span
              className={`mt-0.5 text-[11px] font-medium ${
                isSelected ? 'text-red-100' : 'text-cinema-muted'
              }`}
            >
              {month}
            </span>
          </button>
        );
      })}
    </div>
  );
}
