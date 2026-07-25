import LandingNav from '@/components/landing/LandingNav';
import Hero from '@/components/landing/Hero';
import StatsBar from '@/components/landing/StatsBar';
import Features from '@/components/landing/Features';
import HowItWorks from '@/components/landing/HowItWorks';
import StickyScroll from '@/components/landing/StickyScroll';
import LiveDemo from '@/components/landing/LiveDemo';
import Pricing from '@/components/landing/Pricing';
import FAQ from '@/components/landing/FAQ';
import CTABanner from '@/components/landing/CTABanner';
import LandingFooter from '@/components/landing/LandingFooter';

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-bg text-ink">
      <LandingNav />
      <main>
        <Hero />
        <StatsBar />
        <Features />
        <HowItWorks />
        <StickyScroll />
        <LiveDemo />
        <Pricing />
        <FAQ />
        <CTABanner />
      </main>
      <LandingFooter />
    </div>
  );
}
