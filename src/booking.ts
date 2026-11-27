/*
 * Dates, availability and pricing. Dates are ISO strings ("2026-12-24") and
 * all arithmetic is done in UTC, so a guest's own time zone never shifts a day.
 * A booking { start, end } blocks the NIGHTS start … end-1: the end date is
 * the check-out day and can be someone else's check-in day.
 */
import { SITE, type Unit, type UnitId } from './config';

const DAY = 86_400_000;

export const parseISO = (iso: string) => new Date(`${iso}T00:00:00Z`);
export const toISO = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => toISO(new Date(parseISO(iso).getTime() + n * DAY));
export const diffDays = (from: string, to: string) => Math.round((parseISO(to).getTime() - parseISO(from).getTime()) / DAY);

/** Today's date at the property (not in the visitor's time zone). */
export function todayISO(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SITE.timeZone }).format(new Date());
}

export function isISODate(value: string | null | undefined): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parseISO(value).getTime());
}

export interface Booking {
  start: string;
  end: string;
}
export type Availability = Record<UnitId, Booking[]>;

export function bookedNights(bookings: Booking[]): Set<string> {
  const nights = new Set<string>();
  for (const b of bookings) {
    for (let d = b.start; d < b.end; d = addDays(d, 1)) nights.add(d);
  }
  return nights;
}

/** True when every night from checkIn up to (not including) checkOut is free. */
export function isRangeFree(nights: Set<string>, checkIn: string, checkOut: string): boolean {
  for (let d = checkIn; d < checkOut; d = addDays(d, 1)) if (nights.has(d)) return false;
  return true;
}

// ---------- Pricing ----------

export function isHighSeason(iso: string): boolean {
  const md = iso.slice(5);
  return SITE.highSeason.some(({ from, to }) => (from <= to ? md >= from && md <= to : md >= from || md <= to));
}

export const nightlyRate = (unit: Unit, iso: string) => (isHighSeason(iso) ? unit.rates.high : unit.rates.low);

export interface Quote {
  nights: number;
  /** Nights grouped by rate, e.g. [{ rate: 65, count: 3 }, { rate: 90, count: 2 }]. */
  lines: { rate: number; count: number }[];
  subtotal: number;
  discountPct: number;
  discount: number;
  cleaning: number;
  cityTax: number;
  total: number;
  /** Rough price of the same stay on a booking platform (service fee added). */
  platformEstimate: number;
  saving: number;
}

export function quote(unit: Unit, checkIn: string, checkOut: string, guests: number): Quote {
  const nights = diffDays(checkIn, checkOut);
  const byRate = new Map<number, number>();
  for (let d = checkIn; d < checkOut; d = addDays(d, 1)) {
    const rate = nightlyRate(unit, d);
    byRate.set(rate, (byRate.get(rate) ?? 0) + 1);
  }
  const lines = [...byRate].map(([rate, count]) => ({ rate, count })).sort((a, b) => a.rate - b.rate);
  const subtotal = lines.reduce((sum, l) => sum + l.rate * l.count, 0);
  const discountPct = nights >= 28 ? SITE.monthlyDiscountPct : nights >= 7 ? SITE.weeklyDiscountPct : 0;
  const discount = Math.round((subtotal * discountPct) / 100);
  const cleaning = unit.cleaningFee;
  const cityTax = Math.round(SITE.cityTaxPerGuestNight * guests * nights * 100) / 100;
  const total = subtotal - discount + cleaning + cityTax;
  const platformEstimate = Math.round((subtotal - discount + cleaning) * (1 + SITE.platformFeePct / 100) + cityTax);
  return {
    nights,
    lines,
    subtotal,
    discountPct,
    discount,
    cleaning,
    cityTax,
    total,
    platformEstimate,
    saving: Math.max(0, platformEstimate - total),
  };
}

export type StayCheck =
  | { ok: true }
  | { ok: false; reason: 'order' | 'past' | 'tooFar' | 'minNights' | 'guests' | 'booked'; minNights?: number };

export function checkStay(unit: Unit, nights: Set<string>, checkIn: string, checkOut: string, guests: number): StayCheck {
  const today = todayISO();
  if (checkOut <= checkIn) return { ok: false, reason: 'order' };
  if (checkIn < today) return { ok: false, reason: 'past' };
  if (diffDays(today, checkOut) > SITE.bookingWindowDays) return { ok: false, reason: 'tooFar' };
  if (guests > unit.guests) return { ok: false, reason: 'guests' };
  if (diffDays(checkIn, checkOut) < unit.minNights) return { ok: false, reason: 'minNights', minNights: unit.minNights };
  if (!isRangeFree(nights, checkIn, checkOut)) return { ok: false, reason: 'booked' };
  return { ok: true };
}

// ---------- Sample availability for the demo ----------

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Plausible bookings for the next ~5 months, relative to today, so the demo
 * never looks stale. Deterministic per unit and month.
 */
export function sampleAvailability(): Availability {
  const today = todayISO();
  const result = {} as Availability;
  SITE.units.forEach((unit, i) => {
    const random = mulberry32(Number(today.slice(0, 7).replace('-', '')) * 7 + i * 101);
    const bookings: Booking[] = [];
    let cursor = addDays(today, -4);
    const horizon = addDays(today, 160);
    // Roughly 40–50% occupancy, with some long free stretches.
    while (cursor < horizon) {
      const gap = 2 + Math.floor(random() * 9); // free nights
      const stay = 2 + Math.floor(random() * 5); // booked nights
      const start = addDays(cursor, gap);
      const end = addDays(start, stay);
      bookings.push({ start, end });
      cursor = end;
    }
    result[unit.id] = bookings;
  });
  return result;
}
