import { useId, useState, type FormEvent } from 'react';
import { addDays, todayISO } from '../booking';
import { SITE } from '../config';
import { guestsLabel, img } from '../format';
import { useLang } from '../lang';
import type { Search } from '../state';
import { CheckIcon } from './Icons';

interface HeroProps {
  search: Search | null;
  onSearch: (search: Search) => void;
}

const MAX_GUESTS = Math.max(...SITE.units.map((u) => u.guests));

export function Hero({ search, onSearch }: HeroProps) {
  const { t } = useLang();
  const id = useId();
  const today = todayISO();
  const [checkIn, setCheckIn] = useState(search?.checkIn ?? addDays(today, 7));
  const [checkOut, setCheckOut] = useState(search?.checkOut ?? addDays(today, 10));
  const [guests, setGuests] = useState(search?.guests ?? 2);
  const [error, setError] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!checkIn || !checkOut || checkOut <= checkIn) return setError(true);
    setError(false);
    onSearch({ checkIn, checkOut, guests });
    document.getElementById('apartments')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <section className="hero" id="top">
      <img className="hero-bg" src={img('hero-tirana.jpg')} alt="" fetchPriority="high" />
      <div className="hero-shade" aria-hidden="true" />
      <div className="container hero-inner">
        <p className="eyebrow">{t('hero.eyebrow')}</p>
        <h1>{t('hero.title')}</h1>
        <p className="lead">{t('hero.subtitle')}</p>
        <ul className="hero-badges">
          {(['hero.badge.fees', 'hero.badge.checkin', 'hero.badge.reply'] as const).map((key) => (
            <li key={key}>
              <CheckIcon size={16} /> {t(key)}
            </li>
          ))}
        </ul>

        <form className="search" onSubmit={submit} noValidate>
          <div className="search-field">
            <label htmlFor={`${id}-in`}>{t('search.checkIn')}</label>
            <input
              id={`${id}-in`}
              type="date"
              min={today}
              value={checkIn}
              onChange={(e) => {
                const value = e.target.value;
                setCheckIn(value);
                if (value && checkOut <= value) setCheckOut(addDays(value, SITE.units[0]?.minNights ?? 2));
              }}
            />
          </div>
          <div className="search-field">
            <label htmlFor={`${id}-out`}>{t('search.checkOut')}</label>
            <input
              id={`${id}-out`}
              type="date"
              min={checkIn ? addDays(checkIn, 1) : today}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
            />
          </div>
          <div className="search-field">
            <label htmlFor={`${id}-guests`}>{t('search.guests')}</label>
            <select id={`${id}-guests`} value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
              {Array.from({ length: MAX_GUESTS }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {guestsLabel(t, n)}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary btn-lg">
            {t('search.submit')}
          </button>
          {error && (
            <p className="search-error" role="alert">
              {t('search.errorOrder')}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
