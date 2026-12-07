import { bookedNights, checkStay, quote } from '../booking';
import { SITE, type Unit } from '../config';
import { formatDate, formatEur, formatRange, guestsLabel, nightsLabel } from '../format';
import { useLang } from '../lang';
import type { AvailabilityState, Search } from '../state';
import { DemoOnly } from './Demo';
import { AreaIcon, BathIcon, BedIcon, CheckIcon, UsersIcon } from './Icons';
import { Reveal } from './Motion';
import { PhotoCarousel } from './PhotoCarousel';

export function UnitMeta({ unit }: { unit: Unit }) {
  const { t } = useLang();
  return (
    <ul className="unit-meta">
      <li>
        <UsersIcon /> {t('unit.upTo', { n: unit.guests })}
      </li>
      <li>
        <BedIcon />{' '}
        {unit.bedrooms === 0
          ? t('unit.studio')
          : unit.bedrooms === 1
            ? t('unit.bedroomsOne')
            : t('unit.bedroomsMany', { n: unit.bedrooms })}{' '}
        · {unit.beds === 1 ? t('unit.bedsOne') : t('unit.bedsMany', { n: unit.beds })}
      </li>
      <li>
        <BathIcon /> {unit.baths === 1 ? t('unit.bathsOne') : t('unit.bathsMany', { n: unit.baths })}
      </li>
      <li>
        <AreaIcon /> {t('unit.size', { n: unit.size })}
      </li>
    </ul>
  );
}

interface UnitsProps {
  search: Search | null;
  availability: AvailabilityState;
  onClear: () => void;
  onOpen: (unit: Unit) => void;
}

export function Units({ search, availability, onClear, onOpen }: UnitsProps) {
  const { t, lang } = useLang();
  const eur = (n: number) => formatEur(n, lang);

  // Until the calendar file has loaded, don't claim anything is available.
  const pending = availability.source === 'loading';
  const results = SITE.units.map((unit) => {
    if (!search || pending) return { unit, check: null, price: null };
    const nights = bookedNights(availability.data[unit.id]);
    const check = checkStay(unit, nights, search.checkIn, search.checkOut, search.guests);
    return { unit, check, price: quote(unit, search.checkIn, search.checkOut, search.guests) };
  });
  const availableCount = results.filter((r) => r.check?.ok).length;
  // Available apartments first when searching.
  const ordered = search && !pending ? [...results].sort((a, b) => Number(!!b.check?.ok) - Number(!!a.check?.ok)) : results;

  return (
    <section className="section" id="apartments">
      <div className="container">
        <Reveal>
          <h2>{t('units.title')}</h2>
          <p className="section-lead">{t('units.subtitle')}</p>
        </Reveal>

        {search && !pending && (
          <div className="results-bar" role="status">
            <span>
              {t('units.results', {
                available: availableCount,
                total: SITE.units.length,
                dates: formatRange(search.checkIn, search.checkOut, lang),
                guests: guestsLabel(t, search.guests),
              })}
            </span>
            <button type="button" className="link-btn" onClick={onClear}>
              {t('units.clear')}
            </button>
          </div>
        )}

        <ul className="units">
          {ordered.map(({ unit, check, price }, i) => (
            <Reveal as="li" key={unit.id} delay={i * 90} className={check && !check.ok ? 'unit-card is-dimmed' : 'unit-card'}>
              <PhotoCarousel photos={unit.photos} name={unit.name} eager={i === 0} />
              <div className="unit-body">
                {check && (
                  <p className={check.ok ? 'status status-ok' : 'status status-no'}>
                    {check.ok ? (
                      <>
                        <CheckIcon size={14} /> {t('unit.available')}
                      </>
                    ) : check.reason === 'guests' ? (
                      t('unit.tooSmall', { n: unit.guests })
                    ) : check.reason === 'minNights' ? (
                      t('unit.minNights', { n: unit.minNights })
                    ) : (
                      t('unit.unavailable')
                    )}
                  </p>
                )}
                <h3>{unit.name}</h3>
                <p className="unit-tagline">{t(`unit.${unit.id}.tagline`)}</p>
                <UnitMeta unit={unit} />
                <ul className="amenity-chips">
                  {unit.amenities.slice(0, 4).map((a) => (
                    <li key={a}>{t(`amenity.${a}`)}</li>
                  ))}
                </ul>
                <div className="unit-foot">
                  {price && check?.ok ? (
                    <p className="unit-price">
                      <strong>{eur(price.total)}</strong>
                      <span>{t('unit.totalFor', { nights: nightsLabel(t, price.nights) })}</span>
                    </p>
                  ) : (
                    <p className="unit-price">
                      <span>{t('unit.from')}</span> <strong>{eur(unit.rates.low)}</strong>
                      <span>{t('unit.perNight')}</span>
                    </p>
                  )}
                  <button type="button" className="btn btn-primary" onClick={() => onOpen(unit)}>
                    {t('unit.book')}
                  </button>
                </div>
              </div>
            </Reveal>
          ))}
        </ul>

        <p className="small muted sync-note">
          {availability.source === 'sync' && availability.updated
            ? t('units.synced', {
                time: `${formatDate(availability.updated.slice(0, 10), lang)} ${availability.updated.slice(11, 16)} UTC`,
              })
            : null}
        </p>
        {availability.source === 'sample' && (
          <DemoOnly>
            <p className="demo-note">{t('units.syncedSample')}</p>
          </DemoOnly>
        )}
      </div>
    </section>
  );
}
