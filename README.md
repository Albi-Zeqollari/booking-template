# Direct-booking site template (Tirana short-term rentals)

A direct-booking site for hosts and property managers with apartments on
Airbnb / Booking.com. Guests check live availability, see the exact price,
and send a booking request on WhatsApp. The host pays no platform
commission on these bookings, and the guest pays no service fee.

It is built with React, Vite and TypeScript, in English, Italian and
Albanian. There is no backend or database, and the site stores no data.

**What it does:**

- **Search:** guests pick dates and the number of guests. Every apartment then
  shows *Available* (with the exact total), *Booked* or *Too small*, and
  available ones move to the top. The search is kept in the URL
  (`?in=2026-12-05&out=2026-12-08&guests=3`), so a result can be shared.
- **Booking panel per apartment:** photo carousel, details, amenities and a
  two-month calendar. The calendar blocks booked nights, allows check-out on
  another guest's arrival day, enforces the minimum stay, shows each night's
  price, and colours high-season dates.
- **Pricing:** seasonal rates, minimum nights, cleaning fee, weekly and
  monthly discounts, and an optional city tax. A "you save €X compared with
  booking platforms" estimate is shown beside the total.
- **Booking request:** opens WhatsApp with the apartment, dates, guests,
  total and contact details already written. The host confirms and sends
  payment details.
- **Calendar sync:** a GitHub Action pulls each apartment's Airbnb /
  Booking.com iCal feed every hour, so booked dates stay in sync with no
  server. Details below.
- **Motion and accessibility:** search results animate in, sections reveal on
  scroll, the nav highlights the current section, and reviews rotate in a
  carousel. All motion turns off for visitors with "reduce motion" enabled.
  The calendar days are buttons with full spoken labels.

## Run it

Requires Node 22.18+.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check + production build into dist/
npm run preview   # serve dist/ locally
```

## Set up a new host

1. **`src/config.ts`**: name, contact details, address, check-in and
   check-out times, high-season dates, discounts, city tax, and the
   apartments (photos, capacity, rates, minimum nights, cleaning fee,
   amenities). Set `demo: false`.
2. **`src/i18n.ts`**: wording in all three languages. English is the master
   copy, and the build fails if a key is missing elsewhere. Each apartment's
   tagline and description are the `unit.<id>.*` keys. The cancellation
   policy (`faq.5.a`) and house rules (`rules.*`) must match the host's real
   terms.
3. **Photos**: put the host's own photos in `public/images/` and list them per
   apartment in `config.ts`. The first photo is the cover. Aim for about
   1100px wide and under 150 KB each.
4. **Branding**: colour tokens at the top of `src/styles.css`, plus
   `public/favicon.svg`.
5. **Privacy page**: fill in the `[X]` and `[provider]` fields in the
   `privacy.*` keys, remove the template note in `src/PrivacyPage.tsx`, and
   have it reviewed.
6. Update the static `<title>` and description in `index.html`.

## Calendar sync (Airbnb / Booking.com)

The site reads `public/availability.json` when it exists. Without it, the demo
shows **sample** bookings; with `demo: false` the site never does, and shows
no bookings instead. `scripts/sync-ical.mjs` builds that file
from each platform's iCal **export** link:

- **Airbnb:** Calendar → Availability → *Connect calendars* → *Export calendar*.
- **Booking.com:** Rates & availability → *Sync calendars* → *Export calendar*.

To turn it on in the GitHub repo:

1. **Settings → Secrets and variables → Actions → Secrets:** add `ICAL_URLS`.
   The keys are the apartment ids from `config.ts` (the sync stops on an
   unknown key, and warns about an apartment with no feed):
   ```json
   {
     "studio": ["https://www.airbnb.com/calendar/ical/….ics?s=…", "https://admin.booking.com/…/ical.html?t=…"],
     "loft": "https://www.airbnb.com/calendar/ical/….ics?s=…",
     "family": "https://www.airbnb.com/calendar/ical/….ics?s=…"
   }
   ```
   These links contain private tokens, so keep them in the secret, never in
   the code. The script never prints them.
2. **Settings → Secrets and variables → Actions → Variables:** add
   `ICAL_SYNC` = `true`. This turns on the hourly refresh (the `schedule` in
   `.github/workflows/deploy.yml`).
3. Run the workflow once (*Actions → Deploy to Cloudflare Pages → Run workflow*).
   The page then shows "Calendar synced … · time".

How it behaves:

- Blocked ranges from all feeds of an apartment are merged.
- **All or nothing:** if any feed fails, the workflow run fails and nothing is
  deployed. The last good deployment, with its calendar, stays live until a
  later run succeeds. An older but complete calendar is safer than a new one
  that is missing a platform's bookings. GitHub emails the repo owner about
  failed runs. A feed that keeps failing (e.g. a removed listing) blocks every
  deploy, code changes included, until `ICAL_URLS` is fixed.
- **The other direction is manual:** when the host accepts a direct booking,
  they block those dates on Airbnb and Booking.com. Exporting the site's own
  bookings as iCal would need a backend.
- Availability is as fresh as the last hourly sync. The host still confirms
  every request, so a double booking can't happen silently.

To test locally: `ICAL_URLS='{"studio":"https://…"}' npm run sync-calendars`,
then `npm run dev`. The generated file is git-ignored.

## Before going live

- [ ] `demo: false`, and every price, fee, discount, minimum stay and policy
      confirmed by the host in writing
- [ ] Calendar sync working ("Calendar synced" is shown under the apartments)
- [ ] The WhatsApp number works: open `https://wa.me/<number>` on a phone
- [ ] Stock photos replaced with the host's own
- [ ] Sample reviews replaced with real ones (with permission) or a link to the
      host's platform profile. Never publish invented reviews.
- [ ] `platformFeePct` checked against current platform fees. The savings
      line must stay an honest estimate.
- [ ] City tax (`cityTaxPerGuestNight`) and guest-registration duties checked
      for the municipality
- [ ] The host's short-term rental registration / tax status is in order
- [ ] Privacy policy completed and reviewed

## Deploy

The site deploys to **Cloudflare Pages** (free, also for private repos) from
GitHub Actions: on every push to `main`, and hourly when calendar sync is on.
GitHub does the build and the calendar sync; Cloudflare only serves the
files. Use one repo and one Cloudflare Pages project per host.

One-time setup per host:

1. **Create the Pages project.** Cloudflare dashboard → *Workers & Pages* →
   *Create* → *Pages* → *Upload assets* (Direct Upload), name it, e.g.
   `nova-stays`. Don't connect it to Git: the GitHub Action uploads the
   build. Or from a terminal:
   `npx wrangler pages project create nova-stays --production-branch=main`.
2. **Create an API token.** Cloudflare dashboard → *My Profile* → *API Tokens* →
   *Create Token* → *Custom token*, permission **Account → Cloudflare Pages →
   Edit**, limited to the host's account. Nothing more is needed.
3. **In the GitHub repo** (*Settings → Secrets and variables → Actions*):
   - Secrets: `CLOUDFLARE_API_TOKEN` (the token) and `CLOUDFLARE_ACCOUNT_ID`
     (shown on the dashboard's *Workers & Pages* overview, or in the URL).
   - Variable: `CLOUDFLARE_PROJECT` = the project name from step 1.
4. **Deploy:** push to `main`, or *Actions → Deploy to Cloudflare Pages → Run
   workflow*. The site is live at `https://<project>.pages.dev`. A manual run
   from another branch makes a preview at `https://<branch>.<project>.pages.dev`
   without touching the live site.
5. **Custom domain:** in the Pages project → *Custom domains* → *Set up a
   domain*. Register the domain in the host's name; it is simplest when its
   DNS is on Cloudflare too.

Without the Cloudflare secrets and variable, the workflow stops with an error
naming what is missing. Any other static host works too (Netlify, Vercel):
run the same `npm run sync-calendars && npm run build` there, on a schedule.

## Privacy by design

- No cookies, analytics, Google Fonts or map embeds, so there is no cookie
  banner to show.
- The booking form sends nothing to a server. It opens WhatsApp with the
  request written out.
- If you add analytics, a map embed or online payment, add a consent
  banner and update the privacy policy first (GDPR / Albanian Law 124/2024).

## Photo credits

Demo photos are from [Pexels](https://www.pexels.com/license/) (free for
commercial use, no attribution required):
[Skanderbeg Square](https://www.pexels.com/photo/ferris-wheel-and-equestrian-statue-at-skanderbeg-square-in-tirana-14643117/),
[studio](https://www.pexels.com/photo/cozy-bedroom-with-bed-and-wooden-desk-19857234/),
[kitchen](https://www.pexels.com/photo/cozy-studio-apartment-in-contemporary-style-7040696/),
[yellow sofa](https://www.pexels.com/photo/modern-living-room-interior-with-couch-and-floor-lamp-6970077/),
[living room](https://www.pexels.com/photo/interior-of-modern-apartment-with-furniture-6527029/),
[bedroom with view](https://www.pexels.com/photo/bedroom-interior-with-bed-near-wardrobe-with-shelves-7060822/),
[sunroom](https://www.pexels.com/photo/chairs-and-coffee-table-placed-in-patio-of-contemporary-apartment-7534285/),
[night balcony](https://www.pexels.com/photo/balcony-with-view-of-city-during-night-time-15210485/),
[dining room](https://www.pexels.com/photo/interior-of-modern-living-room-4857757/),
[bedroom](https://www.pexels.com/photo/comfortable-spacious-bedroom-in-new-apartment-5998132/),
[kitchen island](https://www.pexels.com/photo/kitchen-zone-with-minimalist-furniture-and-modern-appliances-in-spacious-studio-apartment-7147288/),
[terrace](https://www.pexels.com/photo/spacious-terrace-of-modern-apartment-in-evening-time-7045918/).
They are stand-ins. Never present them as a real host's apartments.

## Known limitations

- **SEO across languages:** all languages share one URL rendered with
  JavaScript. For serious SEO, prerender per-language pages with `hreflang`.
- **No online payment:** requests are confirmed by the host on WhatsApp. A
  Stripe Payment Link per booking is the simplest next step, sent by the host
  or added as a button after confirmation.
- Chrome ships without Albanian date and number data. The site supplies its
  own Albanian month and weekday names, but currency still formats in the
  English style (`€90`).
