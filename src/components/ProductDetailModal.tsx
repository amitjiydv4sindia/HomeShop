import { CheckCircle2, Heart, ShieldCheck, ShoppingBag, Star, Truck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { PublicProduct } from '../types';
import { ProductArtwork } from './ProductArtwork';

interface ProductDetailModalProps {
  product: PublicProduct | null;
  cartQuantity: number;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: PublicProduct) => void;
  onBuyNow: (product: PublicProduct) => void;
}

export function ProductDetailModal({
  product,
  cartQuantity,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}: ProductDetailModalProps) {
  return (
    <AnimatePresence>
      {product && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pdp-title"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full sm:max-w-3xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
          >
            <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto my-3 shrink-0" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="absolute top-3 right-3 z-20 min-w-[44px] min-h-[44px] rounded-full bg-white/90 hover:bg-slate-100 text-slate-700 flex items-center justify-center shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="overflow-y-auto grid grid-cols-1 md:grid-cols-2">
              <div className="aspect-[4/3] md:aspect-auto md:h-full bg-slate-100">
                <ProductArtwork
                  src={product.image_url}
                  alt={product.title}
                  category={product.category}
                  className="w-full h-full min-h-[260px]"
                />
              </div>

              <div className="p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-navy-800">{product.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-500">{product.sku}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-slate-700 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-orange-400 text-orange-400" />
                      {product.rating.toFixed(1)} ({product.rating_count})
                    </span>
                  </div>

                  <h2
                    id="pdp-title"
                    className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug"
                  >
                    {product.title}
                  </h2>

                  <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>

                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Store Listing Price</span>
                      <span className="tabular-nums font-medium text-slate-700">
                        ₹{product.listing_price.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-orange-700">
                      <span>App Exclusive Discount ({product.app_discount_percent}% OFF)</span>
                      <span className="tabular-nums font-semibold">
                        −₹{(product.listing_price - product.final_price).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex items-baseline justify-between">
                      <span className="text-sm font-semibold text-slate-900">Checkout Price</span>
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-2xl font-bold text-[#0B1F3A] tabular-nums">
                          ₹{product.final_price.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs text-slate-400 line-through tabular-nums">
                          ₹{product.mrp.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs text-slate-600 pt-1">
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-orange-500 shrink-0" />
                      <span>Free Pan-India Delivery</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#0B1F3A] shrink-0" />
                      <span>COD & UPI Protected</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label="Toggle wishlist"
                    className={`min-w-[48px] min-h-[48px] rounded-xl border flex items-center justify-center transition-colors ${
                      isWishlisted
                        ? 'border-orange-500 bg-orange-50 text-orange-600'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
                  </button>

                  <button
                    type="button"
                    disabled={product.stock_quantity <= 0}
                    onClick={() => onAddToCart(product)}
                    className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-[#0B1F3A] text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-40 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    {cartQuantity > 0 ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Add Another ({cartQuantity})</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        <span>Add to Cart</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={product.stock_quantity <= 0}
                    onClick={() => onBuyNow(product)}
                    className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center transition-colors whitespace-nowrap"
                  >
                    {product.stock_quantity <= 0 ? 'Out of Stock' : 'Buy Now'}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
