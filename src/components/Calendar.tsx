import { useMemo, useState } from 'react';
import { addDays, diffDays, isHighSeason, nightlyRate, parseISO, todayISO } from '../booking';
import { SITE, type Unit } from '../config';
import { formatDate, formatEur, formatMonth, nightsLabel, weekdayInitials } from '../format';
import { useLang } from '../lang';
import { ChevronLeft, ChevronRight } from './Icons';

interface CalendarProps {
  unit: Unit;
  /** Booked nights for this unit. */
  booked: Set<string>;
  checkIn: string | null;
  checkOut: string | null;
  onChange: (checkIn: string | null, checkOut: string | null) => void;
}

const monthStart = (iso: string) => `${iso.slice(0, 7)}-01`;
function addMonths(first: string, n: number): string {
  const d = parseISO(first);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1)).toISOString().slice(0, 10);
}
const daysInMonth = (first: string) => {
  const d = parseISO(first);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
};

export function Calendar({ unit, booked, checkIn, checkOut, onChange }: CalendarProps) {
  const { t, lang } = useLang();
  const today = todayISO();
  const lastDay = addDays(today, SITE.bookingWindowDays);
  const firstMonth = monthStart(today);
  const lastMonth = monthStart(lastDay);
  const [month, setMonth] = useState(() => monthStart(checkIn && checkIn > today ? checkIn : today));
  const [hover, setHover] = useState<string | null>(null);

  const selectingCheckout = !!checkIn && !checkOut;

  // When picking check-out: the stay cannot run past the first booked night.
  const checkoutLimit = useMemo(() => {
    if (!checkIn) return null;
    for (let d = checkIn; d <= lastDay; d = addDays(d, 1)) if (booked.has(d)) return d;
    return lastDay;
  }, [checkIn, booked, lastDay]);

  const weekdays = useMemo(() => weekdayInitials(lang), [lang]);

  function canCheckIn(d: string) {
    return d >= today && d < lastDay && !booked.has(d);
  }
  function canCheckOut(d: string) {
    if (!checkIn || !checkoutLimit) return false;
    return d > checkIn && d <= checkoutLimit && diffDays(checkIn, d) >= unit.minNights;
  }

  /**
   * While picking check-out: days after check-in are only clickable when they
   * are a valid check-out (minimum stay, no booked night in between). Days
   * before check-in restart the selection; check-in itself clears it.
   */
  function isSelectable(d: string) {
    if (!selectingCheckout || !checkIn) return canCheckIn(d);
    if (d === checkIn) return true;
    return d < checkIn ? canCheckIn(d) : canCheckOut(d);
  }

  function pick(d: string) {
    if (selectingCheckout && checkIn) {
      if (d === checkIn) return onChange(null, null);
      if (d > checkIn) return canCheckOut(d) && onChange(checkIn, d);
    }
    if (canCheckIn(d)) onChange(d, null);
  }

  const rangeEnd = checkOut ?? (selectingCheckout && hover && canCheckOut(hover) ? hover : null);

  function renderMonth(first: string) {
    const offset = (parseISO(first).getUTCDay() + 6) % 7; // Monday first
    const count = daysInMonth(first);
    const label = formatMonth(first, lang);
    return (
      <div className="cal-month" key={first}>
        <p className="cal-month-label">{label}</p>
        <div className="cal-grid" role="grid" aria-label={label}>
          {weekdays.map((w, i) => (
            <span key={i} className="cal-wd" aria-hidden="true">
              {w}
            </span>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <span key={`pad-${i}`} />
          ))}
          {Array.from({ length: count }, (_, i) => {
            const d = addDays(first, i);
            const past = d < today || d > lastDay;
            const isBooked = booked.has(d);
            const selectable = isSelectable(d);
            const isStart = d === checkIn;
            const isEnd = d === rangeEnd;
            const inRange = !!checkIn && !!rangeEnd && d > checkIn && d < rangeEnd;
            const checkoutOnly = isBooked && !past && selectingCheckout && canCheckOut(d);
            const classes = ['cal-day'];
            if (past) classes.push('is-past');
            if (isBooked && !checkoutOnly && !isEnd) classes.push('is-booked');
            if (isStart) classes.push('is-start');
            if (isEnd) classes.push('is-end');
            if (inRange) classes.push('is-range');
            if (isHighSeason(d) && !past) classes.push('is-high');
            if (selectingCheckout && !selectable && !past && !isBooked) classes.push('is-locked');

            const dateLabel = formatDate(d, lang, { weekday: 'long', day: 'numeric', month: 'long' });
            const aria = past
              ? dateLabel
              : isBooked && !checkoutOnly
                ? t('cal.dayBooked', { date: dateLabel })
                : checkoutOnly
                  ? t('cal.dayCheckoutOnly', { date: dateLabel })
                  : t('cal.dayFree', { date: dateLabel, price: formatEur(nightlyRate(unit, d), lang) });

            return (
              <button
                key={d}
                type="button"
                className={classes.join(' ')}
                disabled={past || !selectable}
                aria-pressed={isStart || isEnd}
                aria-label={aria}
                onClick={() => pick(d)}
                onMouseEnter={() => setHover(d)}
                onFocus={() => setHover(d)}
              >
                <span className="cal-num">{Number(d.slice(8))}</span>
                {!past && !isBooked && <span className="cal-price">{nightlyRate(unit, d)}</span>}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="cal" onMouseLeave={() => setHover(null)}>
      <div className="cal-head">
        <button type="button" className="round-btn" aria-label={t('cal.prev')} disabled={month <= firstMonth} onClick={() => setMonth(addMonths(month, -1))}>
          <ChevronLeft />
        </button>
        <p className="cal-hint" aria-live="polite">
          {checkIn && checkOut
            ? `${formatDate(checkIn, lang)} – ${formatDate(checkOut, lang)} · ${nightsLabel(t, diffDays(checkIn, checkOut))}`
            : selectingCheckout
              ? t('cal.pickCheckOut')
              : t('cal.pickCheckIn')}
        </p>
        <button type="button" className="round-btn" aria-label={t('cal.next')} disabled={month >= lastMonth} onClick={() => setMonth(addMonths(month, 1))}>
          <ChevronRight />
        </button>
      </div>
      <div className="cal-months">
        {renderMonth(month)}
        {month < lastMonth && renderMonth(addMonths(month, 1))}
      </div>
      <div className="cal-foot">
        <span className="cal-legend">
          <span className="swatch swatch-booked" /> {t('cal.legendBooked')}
        </span>
        <span className="cal-legend">
          <span className="swatch swatch-high" /> {t('cal.legendHigh')}
        </span>
        <span className="cal-legend muted">{t('cal.minNights', { n: unit.minNights })}</span>
        {(checkIn || checkOut) && (
          <button type="button" className="link-btn" onClick={() => onChange(null, null)}>
            {t('cal.clear')}
          </button>
        )}
      </div>
    </div>
  );
}
