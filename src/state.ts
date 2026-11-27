import { useEffect, useState } from 'react';
import { isISODate, sampleAvailability, type Availability, type Booking } from './booking';
import { SITE, type UnitId } from './config';

export interface AvailabilityState {
  data: Availability;
  source: 'sample' | 'sync';
  /** ISO timestamp of the last calendar sync (sync only). */
  updated?: string;
}

/**
 * Uses public/availability.json when the CI calendar sync produced one
 * (scripts/sync-ical.mjs); otherwise sample bookings for the demo.
 */
export function useAvailability(): AvailabilityState {
  const [state, setState] = useState<AvailabilityState>(() => ({ data: sampleAvailability(), source: 'sample' }));

  useEffect(() => {
    let cancelled = false;
    fetch(`${import.meta.env.BASE_URL}availability.json`, { cache: 'no-store' })
      .then((res) => (res.ok && res.headers.get('content-type')?.includes('json') ? res.json() : null))
      .then((json: { updated?: string; units?: Partial<Record<UnitId, Booking[]>> } | null) => {
        if (cancelled || !json?.units) return;
        const data = {} as Availability;
        for (const unit of SITE.units) data[unit.id] = json.units[unit.id] ?? [];
        setState({ data, source: 'sync', updated: json.updated });
      })
      .catch(() => {
        /* keep sample data */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

export interface Search {
  checkIn: string;
  checkOut: string;
  guests: number;
}

function readSearch(): Search | null {
  const params = new URLSearchParams(window.location.search);
  const checkIn = params.get('in');
  const checkOut = params.get('out');
  const guests = Number(params.get('guests') ?? 2);
  if (!isISODate(checkIn) || !isISODate(checkOut) || checkOut <= checkIn) return null;
  return { checkIn, checkOut, guests: Number.isFinite(guests) && guests > 0 ? Math.min(guests, 16) : 2 };
}

/** The search lives in the URL (?in=&out=&guests=), so a result can be shared. */
export function useSearch(): [Search | null, (search: Search | null) => void] {
  const [search, setSearch] = useState<Search | null>(readSearch);

  useEffect(() => {
    const url = new URL(window.location.href);
    for (const key of ['in', 'out', 'guests']) url.searchParams.delete(key);
    if (search) {
      url.searchParams.set('in', search.checkIn);
      url.searchParams.set('out', search.checkOut);
      url.searchParams.set('guests', String(search.guests));
    }
    window.history.replaceState(null, '', url);
  }, [search]);

  return [search, setSearch];
}
