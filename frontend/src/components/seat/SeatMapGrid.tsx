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

  return (
    <div className="space-y-8">
      {/* Cinema Screen */}
      <div className="flex flex-col items-center">
        <div className="h-2 w-full max-w-lg rounded-t-full bg-gradient-to-r from-transparent via-cinema-accent to-transparent opacity-80 shadow-glow" />
        <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-cinema-muted">
          Screen This Way
        </div>
      </div>

      {/* Seat Rows */}
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto min-w-[540px] max-w-3xl space-y-6">
          {categoryBlocks.map((block) => (
            <div key={block.category} className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-cinema-border pb-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                  {block.category}
                </span>
                <span className="text-xs font-semibold text-cinema-muted">
                  {formatCurrency(block.price, currency)}
                </span>
              </div>

              <div className="space-y-2">
                {block.rows.map((row) => (
                  <div key={row.rowLabel} className="flex items-center justify-center gap-2">
                    <span className="w-6 shrink-0 text-right font-mono text-xs font-bold text-cinema-muted">
                      {row.rowLabel}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {row.seats.map((seat) => {
                        const isSelected = selectedSeatIds.has(seat.id);
                        const isAvailable = seat.status === 'AVAILABLE';
                        const isReserved = seat.status === 'RESERVED' || seat.status === 'BLOCKED';
                        const isBooked = seat.status === 'BOOKED';

                        let seatClasses =
                          'border-emerald-500/45 bg-cinema-elevated text-zinc-200 hover:border-cinema-accent hover:bg-cinema-accent-soft';
                        if (isSelected) {
                          seatClasses =
                            'border-cinema-accent bg-cinema-accent text-white shadow-glow';
                        } else if (isBooked) {
                          seatClasses =
                            'cursor-not-allowed border-zinc-800 bg-zinc-800/70 text-zinc-600';
                        } else if (isReserved) {
                          seatClasses =
                            'cursor-not-allowed border-amber-500/30 bg-amber-500/10 text-amber-500/60';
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
                              className={`flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-[11px] font-semibold transition-all ${seatClasses}`}
                            >
                              {seat.columnNumber}
                            </button>
                            {seat.isAisleGapAfter && <div className="w-5 shrink-0" />}
                          </React.Fragment>
                        );
                      })}
                    </div>

                    <span className="w-6 shrink-0 text-left font-mono text-xs font-bold text-cinema-muted">
                      {row.rowLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-5 border-t border-cinema-border pt-4 text-xs text-zinc-300">
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-emerald-500/45 bg-cinema-elevated" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-cinema-accent bg-cinema-accent" />
          <span>Selected</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-amber-500/30 bg-amber-500/10" />
          <span>Temporarily Reserved</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-zinc-800 bg-zinc-800/70" />
          <span>Booked</span>
        </div>
      </div>
    </div>
  );
}
