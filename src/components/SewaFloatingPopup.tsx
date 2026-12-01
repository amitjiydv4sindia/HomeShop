import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

const CYCLE_INTERVAL_MS = 28_000; // Every 28 seconds (within 25–30s requirement)
const DISPLAY_DURATION_MS = 5_000; // Visible for 5 seconds

export function SewaFloatingPopup() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let hideTimeout: number | undefined;

    const triggerToast = () => {
      setVisible(true);
      if (hideTimeout) window.clearTimeout(hideTimeout);
      hideTimeout = window.setTimeout(() => {
        setVisible(false);
      }, DISPLAY_DURATION_MS);
    };

    const intervalId = window.setInterval(triggerToast, CYCLE_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
      if (hideTimeout) window.clearTimeout(hideTimeout);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 max-w-[330px] w-[calc(100vw-2rem)]">
      <AnimatePresence>
        {visible && (
          <motion.aside
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto relative overflow-hidden rounded-2xl bg-[#0B1F3A] text-white shadow-xl border border-orange-400/40 p-3.5 pr-10"
          >
            <button
              type="button"
              onClick={() => setVisible(false)}
              aria-label="Close message"
              className="absolute top-2 right-2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              <X className="w-4 h-4" />
            </button>

            <p className="text-xs sm:text-[13px] font-medium leading-relaxed text-slate-100">
              🙏 Ek baar sewa ka mauka awashya dein! HomeShop par order karein aur{' '}
              <span className="font-semibold text-orange-300">4% se 8% tak extra chhoot</span>{' '}
              payein.
            </p>

            <motion.div
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: DISPLAY_DURATION_MS / 1000, ease: 'linear' }}
              style={{ transformOrigin: 'left center' }}
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500"
            />
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
