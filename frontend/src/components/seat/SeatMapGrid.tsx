import React, { useMemo } from 'react';
import type { Seat } from '../../types';
import { formatCurrency } from '../../utils/format';

interface SeatMapGridProps {
  seats: Seat[];
  selectedSeatIds: Set<string>;
  currency: string;
  onToggleSeat: (seat: Seat) => void;
}

interface SeatRowGroup {
  rowLabel: string;
  seats: Seat[];
}

interface SeatCategoryBlock {
  category: string;
  price: number;
  rows: SeatRowGroup[];
}

export function SeatMapGrid({
  seats,
  selectedSeatIds,
  currency,
  onToggleSeat,
}: SeatMapGridProps) {
  const categoryBlocks = useMemo<SeatCategoryBlock[]>(() => {
    const blocks: SeatCategoryBlock[] = [];
    const blockMap = new Map<string, { price: number; rowsMap: Map<string, Seat[]> }>();

    for (const seat of seats) {
      let block = blockMap.get(seat.category);
      if (!block) {
        block = { price: seat.price, rowsMap: new Map<string, Seat[]>() };
        blockMap.set(seat.category, block);
      }
      const rowSeats = block.rowsMap.get(seat.rowLabel) ?? [];
      rowSeats.push(seat);
      block.rowsMap.set(seat.rowLabel, rowSeats);
    }

    for (const [category, data] of blockMap.entries()) {
      const rows: SeatRowGroup[] = Array.from(data.rowsMap.entries()).map(([rowLabel, list]) => ({
        rowLabel,
        seats: [...list].sort((a, b) => a.columnNumber - b.columnNumber),
      }));
      blocks.push({ category, price: data.price, rows });
    }

    return blocks;
  }, [seats]);

  const hasReservedSeats = useMemo(
    () => seats.some((s) => s.status === 'RESERVED' || s.status === 'BLOCKED'),
    [seats],
  );

  return (
    <div className="space-y-6">
      {/* Curved Electric-Blue Screen Indicator matching Cinematix Reference */}
      <div className="flex flex-col items-center pt-1">
        <svg
          viewBox="0 0 360 28"
          className="h-7 w-full max-w-[340px] overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="cx-screen-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0879D9" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#55B9FF" stopOpacity="1" />
              <stop offset="100%" stopColor="#0879D9" stopOpacity="0.2" />
            </linearGradient>
            <filter id="cx-screen-glow" x="-20%" y="-80%" width="140%" height="260%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path
            d="M 10 22 Q 180 2 350 22"
            fill="none"
            stroke="url(#cx-screen-grad)"
            strokeWidth="3"
            strokeLinecap="round"
            filter="url(#cx-screen-glow)"
          />
        </svg>
        <div className="-mt-1 text-[10px] font-semibold uppercase tracking-[0.42em] text-cx-muted">
          Screen
        </div>
      </div>

      {/* Seat Rows */}
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto min-w-[460px] max-w-2xl space-y-5">
          {categoryBlocks.map((block) => (
            <div key={block.category} className="space-y-2">
              <div className="flex items-center justify-between border-b border-[rgba(120,170,220,0.12)] pb-1 text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-cx-secondary">
                  {block.category}
                </span>
                <span className="font-mono text-cx-blue-soft">
                  {formatCurrency(block.price, currency)}
                </span>
              </div>

              <div className="space-y-1.5">
                {block.rows.map((row) => (
                  <div key={row.rowLabel} className="flex items-center justify-center gap-2.5">
                    <span className="w-5 shrink-0 text-right font-mono text-[11px] font-semibold text-cx-muted">
                      {row.rowLabel}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {row.seats.map((seat) => {
                        const isSelected = selectedSeatIds.has(seat.id);
                        const isAvailable = seat.status === 'AVAILABLE';
                        const isReserved = seat.status === 'RESERVED' || seat.status === 'BLOCKED';
                        const isBooked = seat.status === 'BOOKED';

                        let seatClasses =
                          'border-[rgba(70,160,245,0.3)] bg-[#173B5C] text-[#F4F7FC] hover:border-[#40B5FF] hover:bg-[#24618F]';
                        if (isSelected) {
                          seatClasses =
                            'border-[#55B9FF] bg-[#159BF2] text-white font-bold shadow-seatGlow';
                        } else if (isBooked) {
                          seatClasses =
                            'cursor-not-allowed border-[rgba(255,255,255,0.06)] bg-[#242B38] text-[#46556A]';
                        } else if (isReserved) {
                          seatClasses =
                            'cursor-not-allowed border-[rgba(243,182,77,0.28)] bg-[#303A49] text-[#718198]';
                        }

                        const statusLabel = isSelected
                          ? 'Selected'
                          : isAvailable
                            ? 'Available'
                            : isReserved
                              ? 'Temporarily unavailable'
                              : 'Booked';

                        return (
                          <React.Fragment key={seat.id}>
                            <button
                              type="button"
                              disabled={!isAvailable}
                              onClick={() => onToggleSeat(seat)}
                              aria-pressed={isSelected}
                              aria-label={`Seat ${seat.seatNumber}, ${seat.category}, ${formatCurrency(seat.price, currency)}, ${statusLabel}`}
                              title={`${seat.seatNumber} (${seat.category}) - ${formatCurrency(seat.price, currency)} · ${statusLabel}`}
                              className={`relative flex h-7 w-7 items-center justify-center rounded-t-[6px] rounded-b-[4px] border font-mono text-[10px] transition-all sm:h-8 sm:w-8 ${seatClasses}`}
                            >
                              {seat.columnNumber}
                            </button>
                            {seat.isAisleGapAfter && <div className="w-4 shrink-0" />}
                          </React.Fragment>
                        );
                      })}
                    </div>

                    <span className="w-5 shrink-0 text-left font-mono text-[11px] font-semibold text-cx-muted">
                      {row.rowLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Seat Legend matching Cinematix Reference */}
      <div className="flex flex-wrap items-center justify-center gap-6 border-t border-[rgba(120,170,220,0.12)] pt-4 text-xs text-cx-secondary">
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded-[4px] border border-[#55B9FF] bg-[#159BF2] shadow-seatGlow" />
          <span>Selected</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded-[4px] border border-[rgba(70,160,245,0.35)] bg-[#173B5C]" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded-[4px] border border-[rgba(255,255,255,0.06)] bg-[#242B38]" />
          <span>Booked</span>
        </div>
        {hasReservedSeats && (
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-[4px] border border-[rgba(243,182,77,0.28)] bg-[#303A49]" />
            <span>Unavailable</span>
          </div>
        )}
      </div>
    </div>
  );
}
