import { ArrowRight, ChevronLeft, ChevronRight, Clock, Moon, Sun, Sunrise, Sunset } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import type { ProductCategory } from '../types';

interface BannerSlide {
  id: string;
  headline: string;
  subtext: string;
  dealTag: string;
  ctaLabel: string;
  targetCategory: ProductCategory | 'All';
}

type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

function getDayPeriod(hour: number): DayPeriod {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

const PERIOD_CONFIG: Record<
  DayPeriod,
  {
    label: string;
    windowText: string;
    Icon: typeof Sun;
    slides: BannerSlide[];
  }
> = {
  morning: {
    label: 'Morning Edition',
    windowText: '5 AM – 12 PM',
    Icon: Sunrise,
    slides: [
      {
        id: 'm1',
        headline: 'Good Morning! Start your day with Fresh Morning Deals — Extra 5% OFF!',
        subtext: 'App-exclusive savings stacked automatically on every cart item.',
        dealTag: 'Extra 5% Morning Bonus',
        ctaLabel: 'Shop Morning Deals',
        targetCategory: 'All',
      },
      {
        id: 'm2',
        headline: 'Daily Essentials & Skincare Picks for a Crisp Start',
        subtext: 'Insulated flasks, bamboo desk kits, and botanical Vitamin-C serums.',
        dealTag: 'Up to 8% App Discount',
        ctaLabel: 'Explore Beauty & Essentials',
        targetCategory: 'Beauty',
      },
      {
        id: 'm3',
        headline: 'Zero Delivery Charges Across All Orders Today',
        subtext: 'Cash on Delivery & Instant UPI available across 19,000+ pincodes.',
        dealTag: 'Free Pan-India Shipping',
        ctaLabel: 'Browse Catalog',
        targetCategory: 'Daily Essentials',
      },
    ],
  },
  afternoon: {
    label: 'Afternoon Flash Sale',
    windowText: '12 PM – 5 PM',
    Icon: Sun,
    slides: [
      {
        id: 'a1',
        headline: 'Afternoon Flash Sale! Grab top Home & Kitchen essentials at wholesale prices.',
        subtext: 'Direct supplier sourcing with 4% to 8% extra checkout savings.',
        dealTag: 'Wholesale Direct Pricing',
        ctaLabel: 'Shop Home & Kitchen',
        targetCategory: 'Home & Kitchen',
      },
      {
        id: 'a2',
        headline: 'Smart Kitchen Upgrades — Digital Air Fryers & Kettles',
        subtext: 'Ready to ship today with hassle-free COD & verified warranty.',
        dealTag: 'Extra 7% App Savings',
        ctaLabel: 'View Kitchen Picks',
        targetCategory: 'Home & Kitchen',
      },
      {
        id: 'a3',
        headline: 'Everyday Utility & Electronics Under One Roof',
        subtext: 'Save instantly at checkout — no coupon codes required.',
        dealTag: '4%–8% Instant Off',
        ctaLabel: 'Explore All Deals',
        targetCategory: 'All',
      },
    ],
  },
  evening: {
    label: 'Evening Specials',
    windowText: '5 PM – 9 PM',
    Icon: Sunset,
    slides: [
      {
        id: 'e1',
        headline: 'Evening Special Deals! Up to 8% instant app discount on Electronics & Fashion.',
        subtext: 'Smartwatches, ANC earbuds, and breathable knit sneakers.',
        dealTag: 'Up to 8% App Discount',
        ctaLabel: 'Shop Electronics',
        targetCategory: 'Electronics',
      },
      {
        id: 'e2',
        headline: 'Refresh Your Wardrobe with Lightweight Footwear & Totes',
        subtext: 'Verified quality picks with extra checkout price drops.',
        dealTag: 'Evening Style Drop',
        ctaLabel: 'Shop Fashion',
        targetCategory: 'Fashion',
      },
      {
        id: 'e3',
        headline: 'Fast Checkout via Cash on Delivery or UPI Sandbox',
        subtext: 'Track every stage from supplier dispatch to doorstep delivery.',
        dealTag: 'Live Order Tracking',
        ctaLabel: 'Browse Trending',
        targetCategory: 'All',
      },
    ],
  },
  night: {
    label: 'Late Night Steals',
    windowText: '9 PM – 5 AM',
    Icon: Moon,
    slides: [
      {
        id: 'n1',
        headline: 'Late Night Steal Deals! Order now for priority morning dispatch.',
        subtext: 'Lock in wholesale-direct pricing plus 4%–8% app discount tonight.',
        dealTag: 'Priority Morning Dispatch',
        ctaLabel: 'Grab Night Deals',
        targetCategory: 'All',
      },
      {
        id: 'n2',
        headline: 'Overnight Restock Favorites Across Audio & Home Tech',
        subtext: 'Limited units available at exclusive late-night checkout rates.',
        dealTag: 'Extra 8% App Savings',
        ctaLabel: 'Shop Electronics',
        targetCategory: 'Electronics',
      },
      {
        id: 'n3',
        headline: 'Instant Refund & Cashback Ready with Linked UPI',
        subtext: 'Link your UPI or Bank Account in Profile for seamless returns.',
        dealTag: 'Verified Buyer Protection',
        ctaLabel: 'Explore All',
        targetCategory: 'All',
      },
    ],
  },
};

interface TimeBasedBannerProps {
  onSelectCategory: (category: ProductCategory | 'All') => void;
}

export function TimeBasedBanner({ onSelectCategory }: TimeBasedBannerProps) {
  const [nowHour, setNowHour] = useState(() => new Date().getHours());
  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const hourTimer = window.setInterval(() => {
      setNowHour(new Date().getHours());
    }, 60_000);
    return () => window.clearInterval(hourTimer);
  }, []);

  const period = useMemo(() => getDayPeriod(nowHour), [nowHour]);
  const config = PERIOD_CONFIG[period];
  const slides = config.slides;
  const currentSlide = slides[slideIndex % slides.length];
  const PeriodIcon = config.Icon;

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const handlePrev = () => {
    setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setSlideIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      aria-label="Time-based HomeShop Deals"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B1F3A] via-[#10294D] to-[#173866] text-white shadow-sm"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-orange-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-orange-400/10 blur-2xl"
      />

      <div className="relative px-5 py-6 sm:px-8 sm:py-8">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2 text-xs font-medium text-orange-300">
            <PeriodIcon className="w-4 h-4 shrink-0" />
            <span>{config.label}</span>
            <span aria-hidden="true" className="text-white/30">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              <Clock className="w-3.5 h-3.5" />
              {config.windowText}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous promotion slide"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next promotion slide"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="min-h-[126px] sm:min-h-[110px] flex flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col lg:flex-row lg:items-end justify-between gap-5"
            >
              <div className="max-w-2xl space-y-2.5">
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05, duration: 0.2 }}
                  className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-orange-300 bg-orange-500/15 border border-orange-400/30 rounded-lg px-2.5 py-1"
                >
                  <span>{currentSlide.dealTag}</span>
                </motion.div>

                <h1 className="font-display text-xl sm:text-2xl lg:text-[28px] font-bold leading-snug text-white [text-wrap:balance]">
                  {currentSlide.headline}
                </h1>
                <p className="text-sm text-slate-200 leading-relaxed max-w-xl">
                  {currentSlide.subtext}
                </p>
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectCategory(currentSlide.targetCategory)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 active:scale-[0.98] text-white text-sm font-semibold transition-all shadow-sm whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-5 flex items-center gap-2">
          {slides.map((slide, idx) => {
            const active = idx === slideIndex % slides.length;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => setSlideIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  active ? 'w-7 bg-orange-400' : 'w-2 bg-white/30 hover:bg-white/50'
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
