import { useState } from 'react';
import { BookingDialog } from './components/BookingDialog';
import { DemoBanner } from './components/Demo';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Contact, Footer, Location, Reviews, RulesAndFaq, StickyActions, WhyDirect } from './components/Sections';
import { Units } from './components/Units';
import type { Unit } from './config';
import { useDocumentMeta } from './lang';
import { useAvailability, useSearch } from './state';

export function App() {
  useDocumentMeta('meta.title', 'meta.description');
  const availability = useAvailability();
  const [search, setSearch] = useSearch();
  const [openUnit, setOpenUnit] = useState<Unit | null>(null);

  return (
    <>
      <DemoBanner />
      <Header />
      <main>
        <Hero search={search} onSearch={setSearch} />
        <Units search={search} availability={availability} onClear={() => setSearch(null)} onOpen={setOpenUnit} />
        <WhyDirect />
        <Location />
        <Reviews />
        <RulesAndFaq />
        <Contact />
      </main>
      <Footer />
      <StickyActions />
      {openUnit && (
        <BookingDialog
          key={openUnit.id}
          unit={openUnit}
          availability={availability}
          search={search}
          onClose={() => setOpenUnit(null)}
        />
      )}
    </>
  );
}
