import { Heart, Minus, Plus, ShoppingBag, Star } from 'lucide-react';
import type { PublicProduct } from '../types';
import { ProductArtwork } from './ProductArtwork';

interface ProductCardProps {
  product: PublicProduct;
  cartQuantity: number;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: PublicProduct) => void;
  onUpdateQuantity: (productId: string, nextQty: number) => void;
  onOpenDetail: (product: PublicProduct) => void;
}

export function ProductCard({
  product,
  cartQuantity,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onUpdateQuantity,
  onOpenDetail,
}: ProductCardProps) {
  const outOfStock = product.stock_quantity <= 0;
  const lowStock = product.stock_quantity > 0 && product.stock_quantity <= 5;

  return (
    <article className="group flex flex-col bg-white rounded-2xl border border-slate-200/80 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="block w-full h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500"
        >
          <ProductArtwork
            src={product.image_url}
            alt={product.title}
            category={product.category}
            className="w-full h-full transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </button>

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          className={`absolute top-2.5 right-2.5 min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
            isWishlisted
              ? 'bg-orange-500 text-white shadow-sm'
              : 'bg-white/90 text-slate-700 hover:text-orange-600'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-col flex-1 p-4">
        {/* Unboxed clean metadata line */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
          <div className="flex items-center gap-1.5 truncate">
            <span className="font-medium text-navy-800 truncate">{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-0.5 text-slate-600 tabular-nums shrink-0">
              <Star className="w-3.5 h-3.5 fill-orange-400 text-orange-400" />
              {product.rating.toFixed(1)}
            </span>
          </div>
          <span
            className={`text-xs font-medium shrink-0 ${
              outOfStock
                ? 'text-red-600'
                : lowStock
                  ? 'text-orange-600'
                  : 'text-emerald-700'
            }`}
          >
            {outOfStock ? 'Out of Stock' : lowStock ? `Only ${product.stock_quantity} left` : 'In Stock'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="text-left focus-visible:outline-none focus-visible:underline"
        >
          <h3 className="font-display text-[15px] sm:text-base font-semibold text-slate-900 leading-snug line-clamp-2 min-h-[42px]">
            {product.title}
          </h3>
        </button>

        {/* Store Listing Price + Strikethrough MRP + App Exclusive Discount highlight */}
        <div className="mt-2.5 space-y-1">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-display text-lg font-bold text-[#0B1F3A] tabular-nums">
              ₹{product.listing_price.toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-slate-400 line-through tabular-nums">
              ₹{product.mrp.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="text-xs font-medium text-orange-700 bg-orange-50 rounded-lg px-2.5 py-1.5 truncate">
            Extra {product.app_discount_percent}% App Discount Applied · Pay ₹
            {product.final_price.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="mt-auto pt-3.5">
          {cartQuantity > 0 ? (
            <div className="flex items-center justify-between gap-2 min-h-[44px] rounded-xl bg-[#0B1F3A] text-white px-2">
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, cartQuantity - 1)}
                aria-label="Decrease quantity"
                className="min-w-[40px] min-h-[40px] rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold tabular-nums">{cartQuantity} in Cart</span>
              <button
                type="button"
                disabled={cartQuantity >= product.stock_quantity}
                onClick={() => onUpdateQuantity(product.id, cartQuantity + 1)}
                aria-label="Increase quantity"
                className="min-w-[40px] min-h-[40px] rounded-lg hover:bg-white/10 disabled:opacity-40 flex items-center justify-center transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onAddToCart(product)}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#0B1F3A] hover:bg-orange-500 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>{outOfStock ? 'Unavailable' : 'Add to Cart'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
