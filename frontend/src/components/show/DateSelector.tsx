import { useMemo, useRef } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatShortDateChip, toIsoDateString } from '../../utils/format';

interface DateSelectorProps {
  selectedDate: string;
  onChange: (date: string) => void;
  daysCount?: number;
}

export function DateSelector({ selectedDate, onChange, daysCount = 7 }: DateSelectorProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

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

  const scrollByAmount = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="flex items-center gap-2.5">
      {/* Left Calendar Badge Tile matching reference */}
      <div
        aria-hidden="true"
        className="hidden h-[58px] w-11 shrink-0 items-center justify-center rounded-xl border border-[rgba(120,170,220,0.16)] bg-cx-surface text-cx-secondary sm:flex"
      >
        <Calendar className="h-4 w-4" />
      </div>

      {/* 7-Day Horizontal Date Tiles */}
      <div
        ref={scrollRef}
        role="tablist"
        aria-label="Select show date"
        className="grid flex-1 auto-cols-[minmax(82px,1fr)] grid-flow-col gap-2.5 overflow-x-auto pb-1"
      >
        {dates.map((dateStr, index) => {
          const { weekday, day } = formatShortDateChip(dateStr);
          const isSelected = selectedDate === dateStr;

          return (
            <button
              key={dateStr}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onChange(dateStr)}
              className={`flex h-[58px] flex-col items-center justify-center rounded-xl border px-3 text-center transition-all ${
                isSelected
                  ? 'border-cx-focus bg-gradient-to-b from-[#133A68] to-[#175594] text-white shadow-blueGlow'
                  : 'border-[rgba(120,170,220,0.16)] bg-cx-surface text-cx-secondary hover:border-[rgba(70,160,245,0.35)] hover:bg-cx-tertiary hover:text-cx-text'
              }`}
            >
              <span
                className={`text-[10px] font-medium ${
                  isSelected ? 'text-cx-blue-soft' : 'text-cx-muted'
                }`}
              >
                {index === 0 ? 'Today' : weekday}
              </span>
              <span className="mt-0.5 font-heading text-base font-bold leading-none">{day}</span>
            </button>
          );
        })}
      </div>

      {/* Right Step Controls matching reference */}
      <div className="hidden shrink-0 flex-col gap-1 sm:flex">
        <button
          type="button"
          onClick={() => scrollByAmount(180)}
          aria-label="Scroll dates forward"
          className="flex h-[27px] w-7 items-center justify-center rounded-full border border-[rgba(120,170,220,0.16)] bg-cx-surface text-cx-secondary transition-colors hover:border-[rgba(70,160,245,0.35)] hover:text-cx-text"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => scrollByAmount(-180)}
          aria-label="Scroll dates backward"
          className="flex h-[27px] w-7 items-center justify-center rounded-full border border-[rgba(120,170,220,0.16)] bg-cx-surface text-cx-secondary transition-colors hover:border-[rgba(70,160,245,0.35)] hover:text-cx-text"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
