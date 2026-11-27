import { useState } from 'react';
import { addDays, quote, todayISO } from '../booking';
import { SITE } from '../config';
import { formatEur, nightsLabel, pageHref, whatsappUrl } from '../format';
import { useInterval, usePrefersReducedMotion } from '../hooks';
import type { MessageKey } from '../i18n';
import { useLang } from '../lang';
import { DemoOnly } from './Demo';
import { CarIcon, CheckIcon, PhoneIcon, PinIcon, WalkIcon, WhatsAppIcon } from './Icons';
import { Reveal } from './Motion';

// ---------- Why book direct ----------

const REASONS: { title: MessageKey; desc: MessageKey }[] = [
  { title: 'why.1.title', desc: 'why.1.desc' },
  { title: 'why.2.title', desc: 'why.2.desc' },
  { title: 'why.3.title', desc: 'why.3.desc' },
  { title: 'why.4.title', desc: 'why.4.desc' },
];

export function WhyDirect() {
  const { t, lang } = useLang();
  // A real worked example from the config: 5 nights in the 2nd unit, 30 days from now.
  const unit = SITE.units[1] ?? SITE.units[0];
  const start = addDays(todayISO(), 30);
  const example = unit ? quote(unit, start, addDays(start, 5), 2) : null;

  return (
    <section className="section section-dark" id="why">
      <div className="container">
        <Reveal>
          <h2>{t('why.title')}</h2>
        </Reveal>
        <ul className="why-grid">
          {REASONS.map((r, i) => (
            <Reveal as="li" key={r.title} delay={i * 90} className="why-item">
              <span className="check-badge">
                <CheckIcon />
              </span>
              <div>
                <h3>{t(r.title)}</h3>
                <p>{t(r.desc, { fee: SITE.platformFeePct })}</p>
              </div>
            </Reveal>
          ))}
        </ul>
        {example && unit && (
          <Reveal delay={200}>
            <p className="why-example">
              {t('why.example', {
                nights: nightsLabel(t, example.nights),
                unit: unit.name,
                direct: formatEur(example.total, lang),
                platform: formatEur(example.platformEstimate, lang),
              })}
            </p>
          </Reveal>
        )}
      </div>
    </section>
  );
}

// ---------- Location ----------

export function Location() {
  const { t } = useLang();
  return (
    <section className="section" id="location">
      <div className="container">
        <Reveal>
          <h2>{t('location.title')}</h2>
          <p className="section-lead">{t('location.subtitle')}</p>
        </Reveal>
        <ul className="nearby">
          {SITE.nearby.map((place, i) => (
            <Reveal as="li" key={place.id} delay={i * 70} className="nearby-item">
              <span className="nearby-icon">{place.mode === 'walk' ? <WalkIcon /> : <CarIcon />}</span>
              <span className="nearby-name">{t(`nearby.${place.id}`)}</span>
              <span className="nearby-time">
                {place.mode === 'walk' ? t('location.walk', { n: place.minutes }) : t('location.drive', { n: place.minutes })}
              </span>
            </Reveal>
          ))}
        </ul>
        <p className="address">
          <PinIcon /> {SITE.address} ·{' '}
          <a href={SITE.mapsUrl} target="_blank" rel="noopener noreferrer">
            {t('location.openMap')} →
          </a>
        </p>
        <DemoOnly>
          <p className="demo-note">{t('location.demoNote')}</p>
        </DemoOnly>
      </div>
    </section>
  );
}

// ---------- Reviews ----------

/*
 * SAMPLE reviews, clearly labelled. In production show the host's real
 * reviews (with permission) or link to their platform profile.
 * Never publish invented reviews as real ones.
 */
const REVIEWS: { text: MessageKey; author: MessageKey }[] = [
  { text: 'reviews.1.text', author: 'reviews.1.author' },
  { text: 'reviews.2.text', author: 'reviews.2.author' },
  { text: 'reviews.3.text', author: 'reviews.3.author' },
];

export function Reviews() {
  const { t } = useLang();
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = REVIEWS.length;
  const go = (i: number) => setIndex((i + n) % n);
  useInterval(() => go(index + 1), 6000, paused || reduced);

  return (
    <section className="section section-tint" id="reviews">
      <div className="container container-mid">
        <Reveal>
          <h2>{t('reviews.title')}</h2>
        </Reveal>
        <Reveal delay={100}>
          <div
            className="carousel"
            aria-roledescription="carousel"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <div className="carousel-viewport" aria-live={paused ? 'polite' : 'off'}>
              <ul className="carousel-track" style={{ transform: `translateX(-${index * 100}%)` }}>
                {REVIEWS.map((r, i) => (
                  <li key={r.text} className="carousel-slide" aria-hidden={i !== index}>
                    <figure className="review">
                      <span className="sample-badge">{t('reviews.sample')}</span>
                      <p className="stars" aria-hidden="true">
                        ★★★★★
                      </p>
                      <blockquote>{t(r.text)}</blockquote>
                      <figcaption className="muted">{t(r.author)}</figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            </div>
            <div className="carousel-controls">
              <button type="button" className="round-btn" aria-label={t('reviews.prev')} onClick={() => go(index - 1)}>
                ‹
              </button>
              <div className="dots" role="group">
                {REVIEWS.map((r, i) => (
                  <button
                    key={r.text}
                    type="button"
                    className="dot"
                    aria-pressed={i === index}
                    aria-label={t('reviews.goto', { n: i + 1 })}
                    onClick={() => go(i)}
                  />
                ))}
              </div>
              <button type="button" className="round-btn" aria-label={t('reviews.next')} onClick={() => go(index + 1)}>
                ›
              </button>
            </div>
          </div>
        </Reveal>
        <DemoOnly>
          <p className="demo-note">{t('reviews.demoNote')}</p>
        </DemoOnly>
      </div>
    </section>
  );
}

// ---------- House rules + FAQ ----------

const FAQ: { q: MessageKey; a: MessageKey }[] = [
  { q: 'faq.1.q', a: 'faq.1.a' },
  { q: 'faq.2.q', a: 'faq.2.a' },
  { q: 'faq.3.q', a: 'faq.3.a' },
  { q: 'faq.4.q', a: 'faq.4.a' },
  { q: 'faq.5.q', a: 'faq.5.a' },
  { q: 'faq.6.q', a: 'faq.6.a' },
];

export function RulesAndFaq() {
  const { t } = useLang();
  const rules: string[] = [
    t('rules.checkIn', { time: SITE.checkInFrom }),
    t('rules.checkOut', { time: SITE.checkOutBy }),
    t('rules.noSmoking'),
    t('rules.noParties'),
    t('rules.quiet'),
    t('rules.pets'),
  ];
  return (
    <section className="section" id="faq">
      <div className="container faq-grid">
        <Reveal as="aside" className="rules">
          <h2>{t('rules.title')}</h2>
          <ul>
            {rules.map((rule) => (
              <li key={rule}>
                <CheckIcon size={16} /> {rule}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={100}>
          <h2>{t('faq.title')}</h2>
          <div className="faq">
            {FAQ.map((item) => (
              <details key={item.q}>
                <summary>{t(item.q)}</summary>
                <p>{t(item.a, { time: SITE.checkInFrom })}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ---------- Contact, footer, sticky actions ----------

export function Contact() {
  const { t } = useLang();
  return (
    <section className="section section-tint" id="contact">
      <div className="container contact">
        <Reveal>
          <h2>{t('contact.title')}</h2>
          <p className="section-lead">{t('contact.subtitle')}</p>
          <div className="contact-buttons">
            <a className="btn btn-wa btn-lg" href={whatsappUrl()} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon /> {t('cta.whatsapp')}
            </a>
            <a className="btn btn-ghost btn-lg" href={`tel:${SITE.phoneHref}`}>
              <PhoneIcon /> {SITE.phoneDisplay}
            </a>
          </div>
        </Reveal>
        <Reveal as="aside" delay={100} className="contact-info">
          <dl>
            <div>
              <dt>{t('contact.address')}</dt>
              <dd>{SITE.address}</dd>
            </div>
            <div>
              <dt>{t('contact.phone')}</dt>
              <dd>
                <a href={`tel:${SITE.phoneHref}`}>{SITE.phoneDisplay}</a>
              </dd>
            </div>
            <div>
              <dt>{t('contact.email')}</dt>
              <dd>
                <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              </dd>
            </div>
          </dl>
        </Reveal>
      </div>
    </section>
  );
}

export function Footer() {
  const { t, lang } = useLang();
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <p>
          © {new Date().getFullYear()} {SITE.name}. {t('footer.rights')}
        </p>
        <p>
          <a href={pageHref('privacy.html', lang)}>{t('footer.privacy')}</a> · {t('footer.noCookies')}
        </p>
      </div>
    </footer>
  );
}

/** Floating WhatsApp button on desktop, a two-button bar on phones. */
export function StickyActions() {
  const { t } = useLang();
  return (
    <>
      <a className="wa-float" href={whatsappUrl()} target="_blank" rel="noopener noreferrer" aria-label={t('cta.float')} title={t('cta.float')}>
        <WhatsAppIcon size={28} />
      </a>
      <div className="mobile-bar">
        <a className="btn btn-primary" href="#apartments">
          {t('cta.availability')}
        </a>
        <a className="btn btn-wa" href={whatsappUrl()} target="_blank" rel="noopener noreferrer" aria-label={t('cta.float')}>
          <WhatsAppIcon size={20} />
        </a>
      </div>
    </>
  );
}
