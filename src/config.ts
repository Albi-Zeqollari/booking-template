/*
 * Host / property settings — the main file to edit for a new client
 * (texts live in i18n.ts).
 *
 * Everything below is SAMPLE data for the demo. Replace it with the host's
 * real details, rates and rules before going live.
 */
import type { Lang } from './i18n';

export type UnitId = 'studio' | 'loft' | 'family';

export type Amenity =
  | 'wifi'
  | 'ac'
  | 'kitchen'
  | 'washer'
  | 'parking'
  | 'balcony'
  | 'terrace'
  | 'workspace'
  | 'elevator'
  | 'tv'
  | 'coffee'
  | 'selfCheckin'
  | 'cityView'
  | 'crib';

export interface Unit {
  /** Must match the "unit.<id>.*" keys in i18n.ts and the keys in ICAL_URLS. */
  id: UnitId;
  /** Brand name of the apartment, shown as-is in every language. */
  name: string;
  /** Files in public/images. The first one is the cover photo. */
  photos: string[];
  guests: number;
  bedrooms: number;
  beds: number;
  baths: number;
  /** Square metres. */
  size: number;
  /** Nightly rate in EUR, outside and inside the high season. */
  rates: { low: number; high: number };
  minNights: number;
  cleaningFee: number;
  amenities: Amenity[];
}

export type NearbyId = 'blloku' | 'skanderbeg' | 'pyramid' | 'grandPark' | 'newBazaar' | 'airport';

export interface SiteConfig {
  name: string;
  city: string;
  /** false before delivery: hides the demo banner and every <DemoOnly> note. */
  demo: boolean;
  defaultLang: Lang;
  languages: Lang[];
  /** International format, digits only (used for wa.me links). */
  whatsapp: string;
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  address: string;
  mapsUrl: string;
  /** The property's time zone: decides what "today" is in the calendar. */
  timeZone: string;
  checkInFrom: string;
  checkOutBy: string;
  /** Inclusive MM-DD ranges priced at the "high" rate. */
  highSeason: { from: string; to: string }[];
  /** Applied from 7 and 28 nights. */
  weeklyDiscountPct: number;
  monthlyDiscountPct: number;
  /** Tourist tax per guest per night, EUR. Check the current municipal rate. */
  cityTaxPerGuestNight: number;
  /**
   * Typical guest service fee on booking platforms, %, used only for the
   * "book direct and save" comparison. Keep it conservative and up to date.
   */
  platformFeePct: number;
  /** How far ahead guests can book. */
  bookingWindowDays: number;
  units: Unit[];
  /** Approximate times from the property. */
  nearby: { id: NearbyId; minutes: number; mode: 'walk' | 'drive' }[];
}

export const SITE: SiteConfig = {
  name: 'Nova Stays',
  city: 'Tirana',
  demo: true,

  defaultLang: 'en',
  languages: ['en', 'it', 'sq'],

  whatsapp: '355690000000',
  phoneDisplay: '+355 69 000 0000',
  phoneHref: '+355690000000',
  email: 'info@example.com',
  address: 'Rruga Shembull 1, Blloku, 1001 Tiranë',
  mapsUrl: 'https://maps.google.com/?q=Blloku+Tirana',
  timeZone: 'Europe/Tirane',

  checkInFrom: '15:00',
  checkOutBy: '11:00',

  highSeason: [
    { from: '06-15', to: '09-15' },
    { from: '12-22', to: '01-03' },
  ],
  weeklyDiscountPct: 10,
  monthlyDiscountPct: 25,
  cityTaxPerGuestNight: 0,
  platformFeePct: 14,
  bookingWindowDays: 365,

  units: [
    {
      id: 'studio',
      name: 'Blloku Studio',
      photos: ['studio-1.jpg', 'studio-2.jpg', 'studio-3.jpg'],
      guests: 2,
      bedrooms: 0,
      beds: 1,
      baths: 1,
      size: 32,
      rates: { low: 45, high: 65 },
      minNights: 2,
      cleaningFee: 20,
      amenities: ['wifi', 'ac', 'kitchen', 'workspace', 'selfCheckin', 'coffee', 'tv', 'washer'],
    },
    {
      id: 'loft',
      name: 'City View Loft',
      photos: ['loft-1.jpg', 'loft-2.jpg', 'loft-3.jpg', 'loft-4.jpg'],
      guests: 3,
      bedrooms: 1,
      beds: 2,
      baths: 1,
      size: 58,
      rates: { low: 65, high: 90 },
      minNights: 2,
      cleaningFee: 25,
      amenities: ['wifi', 'ac', 'cityView', 'balcony', 'kitchen', 'elevator', 'workspace', 'washer', 'selfCheckin', 'tv'],
    },
    {
      id: 'family',
      name: 'Terrace Family Apartment',
      photos: ['family-1.jpg', 'family-2.jpg', 'family-3.jpg', 'family-4.jpg'],
      guests: 5,
      bedrooms: 2,
      beds: 3,
      baths: 2,
      size: 92,
      rates: { low: 90, high: 125 },
      minNights: 3,
      cleaningFee: 35,
      amenities: ['wifi', 'ac', 'terrace', 'parking', 'kitchen', 'washer', 'crib', 'elevator', 'tv', 'coffee'],
    },
  ],

  nearby: [
    { id: 'blloku', minutes: 2, mode: 'walk' },
    { id: 'pyramid', minutes: 6, mode: 'walk' },
    { id: 'grandPark', minutes: 8, mode: 'walk' },
    { id: 'skanderbeg', minutes: 12, mode: 'walk' },
    { id: 'newBazaar', minutes: 18, mode: 'walk' },
    { id: 'airport', minutes: 25, mode: 'drive' },
  ],
};
