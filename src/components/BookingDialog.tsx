import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { bookedNights, checkStay, quote } from '../booking';
import { SITE, type Unit } from '../config';
import { formatDate, formatEur, guestsLabel, nightsLabel, pageHref, whatsappUrl } from '../format';
import type { MessageKey } from '../i18n';
import { useLang } from '../lang';
import type { AvailabilityState, Search } from '../state';
import { Calendar } from './Calendar';
import { CheckIcon, CloseIcon, WhatsAppIcon } from './Icons';
import { AnimatedNumber } from './Motion';
import { PhotoCarousel } from './PhotoCarousel';
import { UnitMeta } from './Units';

interface BookingDialogProps {
  unit: Unit;
  availability: AvailabilityState;
  search: Search | null;
  onClose: () => void;
}

const ERRORS: Record<string, MessageKey> = {
  order: 'err.order',
  past: 'err.past',
  tooFar: 'err.tooFar',
  minNights: 'err.minNights',
  guests: 'err.guests',
  booked: 'err.booked',
};

export function BookingDialog({ unit, availability, search, onClose }: BookingDialogProps) {
  const { t, lang } = useLang();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const booked = useMemo(() => bookedNights(availability.data[unit.id]), [availability, unit.id]);

  // Start from the visitor's search when it fits this apartment.
  const initial = search && checkStay(unit, booked, search.checkIn, search.checkOut, search.guests).ok ? search : null;
  const [checkIn, setCheckIn] = useState<string | null>(initial?.checkIn ?? null);
  const [checkOut, setCheckOut] = useState<string | null>(initial?.checkOut ?? null);
  const [guests, setGuests] = useState(Math.min(search?.guests ?? 2, unit.guests));
  const [form, setForm] = useState({ name: '', phone: '', message: '', consent: false });
  const [formError, setFormError] = useState<MessageKey | null>(null);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  const eur = (n: number) => formatEur(n, lang);
  const check = checkIn && checkOut ? checkStay(unit, booked, checkIn, checkOut, guests) : null;
  const price = check?.ok && checkIn && checkOut ? quote(unit, checkIn, checkOut, guests) : null;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!price || !checkIn || !checkOut) return;
    if (!form.name.trim() || !form.phone.trim()) return setFormError('form.errorRequired');
    if (!form.consent) return setFormError('form.errorConsent');
    setFormError(null);
    const text = t('form.waMessage', {
      unit: unit.name,
      checkIn: formatDate(checkIn, lang, { day: 'numeric', month: 'short', year: 'numeric' }),
      checkOut: formatDate(checkOut, lang, { day: 'numeric', month: 'short', year: 'numeric' }),
      nights: nightsLabel(t, price.nights),
      guests: guestsLabel(t, guests),
      total: eur(price.total),
      name: form.name.trim(),
      phone: form.phone.trim(),
      message: form.message.trim(),
    }).replace(/\s{2,}/g, ' ');
    window.open(whatsappUrl(text), '_blank', 'noopener,noreferrer');
  }

  return (
    <dialog
      ref={dialog}
      className="booking"
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) dialog.current?.close(); // backdrop click
      }}
    >
      <div className="booking-inner">
        <header className="booking-head">
          <h2 id={`${id}-title`}>{unit.name}</h2>
          <button type="button" className="round-btn" aria-label={t('dialog.close')} onClick={() => dialog.current?.close()}>
            <CloseIcon />
          </button>
        </header>

        <div className="booking-grid">
          <div className="booking-main">
            <PhotoCarousel photos={unit.photos} name={unit.name} eager className="photos-large" />
            <p className="unit-tagline">{t(`unit.${unit.id}.tagline`)}</p>
            <UnitMeta unit={unit} />
            <Calendar
              unit={unit}
              booked={booked}
              checkIn={checkIn}
              checkOut={checkOut}
              onChange={(a, b) => {
                setCheckIn(a);
                setCheckOut(b);
              }}
            />
            <p>{t(`unit.${unit.id}.desc`)}</p>

            <h3>{t('dialog.amenities')}</h3>
            <ul className="amenity-list">
              {unit.amenities.map((a) => (
                <li key={a}>
                  <CheckIcon size={16} /> {t(`amenity.${a}`)}
                </li>
              ))}
            </ul>

          </div>

          <aside className="booking-side">
            <h3>{t('dialog.book')}</h3>
            <div className="stay-summary">
              <div>
                <span>{t('search.checkIn')}</span>
                <strong>{checkIn ? formatDate(checkIn, lang, { weekday: 'short', day: 'numeric', month: 'short' }) : '—'}</strong>
              </div>
              <div>
                <span>{t('search.checkOut')}</span>
                <strong>{checkOut ? formatDate(checkOut, lang, { weekday: 'short', day: 'numeric', month: 'short' }) : '—'}</strong>
              </div>
              <div className="stay-guests">
                <span>{t('search.guests')}</span>
                <div className="stepper">
                  <button type="button" aria-label="−" disabled={guests <= 1} onClick={() => setGuests((g) => g - 1)}>
                    −
                  </button>
                  <output aria-live="polite">{guestsLabel(t, guests)}</output>
                  <button type="button" aria-label="+" disabled={guests >= unit.guests} onClick={() => setGuests((g) => g + 1)}>
                    +
                  </button>
                </div>
              </div>
            </div>

            {check && !check.ok && (
              <p className="form-error" role="alert">
                {t(ERRORS[check.reason], { n: check.reason === 'tooFar' ? SITE.bookingWindowDays : check.minNights ?? unit.guests })}
              </p>
            )}

            {price ? (
              <>
                <dl className="price">
                  {price.lines.map((l) => (
                    <div key={l.rate}>
                      <dt>{t('price.line', { rate: eur(l.rate), nights: nightsLabel(t, l.count) })}</dt>
                      <dd>{eur(l.rate * l.count)}</dd>
                    </div>
                  ))}
                  {price.discount > 0 && (
                    <div className="price-discount">
                      <dt>{t('price.discount', { pct: price.discountPct })}</dt>
                      <dd>−{eur(price.discount)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>{t('price.cleaning')}</dt>
                    <dd>{eur(price.cleaning)}</dd>
                  </div>
                  {price.cityTax > 0 && (
                    <div>
                      <dt>{t('price.cityTax')}</dt>
                      <dd>{eur(price.cityTax)}</dd>
                    </div>
                  )}
                  <div className="price-total">
                    <dt>{t('price.total')}</dt>
                    <dd>
                      <AnimatedNumber value={price.total} format={eur} />
                    </dd>
                  </div>
                </dl>
                <div className="saving">
                  <p className="saving-main">{t('price.saving', { amount: eur(price.saving) })}</p>
                  <p className="saving-sub">{t('price.platform', { amount: eur(price.platformEstimate) })}</p>
                </div>

                <form className="form" onSubmit={submit} noValidate>
                  <div className="field">
                    <label htmlFor={`${id}-name`}>{t('form.name')} *</label>
                    <input id={`${id}-name`} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor={`${id}-phone`}>{t('form.phone')} *</label>
                    <input id={`${id}-phone`} type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor={`${id}-msg`}>{t('form.message')}</label>
                    <textarea id={`${id}-msg`} rows={2} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                  </div>
                  <label className="consent">
                    <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} />
                    <span>
                      {t('form.consent')}
                      <a href={pageHref('privacy.html', lang)} target="_blank" rel="noopener">
                        {t('form.privacyLink')}
                      </a>
                      . *
                    </span>
                  </label>
                  {formError && (
                    <p className="form-error" role="alert">
                      {t(formError)}
                    </p>
                  )}
                  <button type="submit" className="btn btn-wa btn-lg btn-block">
                    <WhatsAppIcon /> {t('form.submit')}
                  </button>
                  <p className="hint">{t('price.note')}</p>
                </form>
              </>
            ) : (
              !check && (
                <p className="muted">
                  {checkIn ? t('cal.pickCheckOut') : t('cal.pickCheckIn')} ·{' '}
                  <span>
                    {t('unit.from')} <strong>{eur(unit.rates.low)}</strong> {t('unit.perNight')}
                  </span>
                </p>
              )
            )}
          </aside>
        </div>
      </div>
    </dialog>
  );
}
