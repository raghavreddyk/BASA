import { Helmet } from '@dr.pogodin/react-helmet';
import { type ReactElement, useEffect } from 'react';
import { ScrollRestoration } from 'react-router';
import { Toaster } from 'sonner';

import HomepageSameAsJsonLd from '@/components/HomepageSameAsJsonLd';
import Footer from '@/layouts/parts/Footer';
import Header from '@/layouts/parts/Header';
import MobileBottomNav from '@/components/MobileBottomNav';
import PwaStatusBar from '@/components/PwaStatusBar';
import Website from '@/layouts/Website';
import { useNestStore } from '@/lib/nest-store';

interface RootLayoutProps {
  children: ReactElement;
}

export default function RootLayout({ children }: RootLayoutProps) {
  const init = useNestStore((s) => s.init);

  useEffect(() => {
    void init();
  }, [init]);

  return (
    <Website>
      <Helmet>
        <title>BASA — Verified Short Stays in Bengaluru (Project Nest)</title>
        <meta
          name="description"
          content="Book verified PG beds, co-living rooms, and studio flats in Bengaluru starting at one night. Live-captured media, verified identities, and escrow hold protection."
        />
      </Helmet>
      <HomepageSameAsJsonLd />
      <ScrollRestoration />
      <Header />
      <PwaStatusBar />
      <div className="pb-[64px] md:pb-0 min-h-[70vh]">{children}</div>
      <Footer />
      <MobileBottomNav />
      <Toaster position="top-center" richColors />
    </Website>
  );
}
