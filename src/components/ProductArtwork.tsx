import { Package } from 'lucide-react';
import { useState } from 'react';

interface ProductArtworkProps {
  src: string;
  alt: string;
  category?: string;
  className?: string;
}

export function ProductArtwork({ src, alt, category, className = '' }: ProductArtworkProps) {
  const [failed, setFailed] = useState(false);

  if (src === 'svg:kettle') {
    return (
      <div
        className={`relative flex items-center justify-center bg-gradient-to-br from-slate-100 via-white to-orange-50/60 overflow-hidden ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 drop-shadow-sm" fill="none">
          <ellipse cx="120" cy="148" rx="64" ry="10" fill="#CBD5E1" opacity="0.55" />
          <rect x="64" y="134" width="112" height="14" rx="5" fill="#0B1F3A" />
          <path
            d="M82 64 C82 54 150 54 150 64 L158 134 L74 134 Z"
            fill="#132D52"
          />
          <path
            d="M78 102 L154 102 L156 122 L76 122 Z"
            fill="#F97316"
            opacity="0.9"
          />
          <rect x="94" y="48" width="44" height="10" rx="5" fill="#0B1F3A" />
          <circle cx="116" cy="45" r="5" fill="#F97316" />
          <path
            d="M152 74 C174 74 176 116 154 122"
            stroke="#0B1F3A"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M76 112 C52 104 52 74 44 62"
            stroke="#334155"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  if (src === 'svg:tote') {
    return (
      <div
        className={`relative flex items-center justify-center bg-gradient-to-br from-slate-100 via-white to-slate-200/60 overflow-hidden ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 drop-shadow-sm" fill="none">
          <ellipse cx="120" cy="152" rx="68" ry="9" fill="#CBD5E1" opacity="0.6" />
          <path
            d="M94 64 C94 34 146 34 146 64"
            stroke="#0B1F3A"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <rect x="66" y="64" width="108" height="84" rx="10" fill="#F8FAFC" stroke="#0B1F3A" strokeWidth="3" />
          <rect x="66" y="64" width="108" height="22" rx="4" fill="#0B1F3A" />
          <rect x="92" y="102" width="56" height="32" rx="4" fill="#FFF7ED" stroke="#F97316" strokeWidth="2.5" />
          <line x1="104" y1="114" x2="136" y2="114" stroke="#F97316" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (!src || src === 'svg:box' || failed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-white to-orange-50/50 text-slate-500 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-12 h-12 rounded-2xl bg-navy-900/5 text-navy-900 flex items-center justify-center mb-2">
          <Package className="w-6 h-6" />
        </div>
        <span className="text-xs font-medium text-slate-600 line-clamp-1 max-w-[160px]">
          {category || 'HomeShop Essential'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover w-full h-full ${className}`}
      loading="lazy"
    />
  );
}
