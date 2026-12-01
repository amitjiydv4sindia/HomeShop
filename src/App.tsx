import {
  Heart,
  Home,
  Package,
  Search,
  Shield,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminPanelView } from './components/AdminPanelView';
import { CartDrawer } from './components/CartDrawer';
import { OrdersView } from './components/OrdersView';
import { ProductArtwork } from './components/ProductArtwork';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ProfileView } from './components/ProfileView';
import { SewaFloatingPopup } from './components/SewaFloatingPopup';
import { TimeBasedBanner } from './components/TimeBasedBanner';
import {
  PRODUCT_CATEGORIES,
  type CartItem,
  type ProductCategory,
  type PublicOrder,
  type PublicProduct,
  type UserProfile,
} from './types';

type ActiveScreen = 'shop' | 'wishlist' | 'orders' | 'profile' | 'admin';

const PROFILE_STORAGE_KEY = 'homeshop_user_profile_v1';
const CART_STORAGE_KEY = 'homeshop_cart_v1';
const WISHLIST_STORAGE_KEY = 'homeshop_wishlist_v1';

const DEFAULT_PROFILE: UserProfile = {
  fullName: 'Aarav Sharma',
  mobile: '9876543210',
  email: 'aarav.sharma@example.com',
  avatarDataUrl: '',
  addresses: [
    {
      id: 'addr-default-1',
      label: 'Home',
      fullName: 'Aarav Sharma',
      mobile: '9876543210',
      line1: 'Flat 304, Lotus Enclave, Gomti Nagar',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      pincode: '226001',
      isDefault: true,
    },
  ],
  bankAccount: null,
  upiAccount: null,
};

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [screen, setScreen] = useState<ActiveScreen>('shop');
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [orders, setOrders] = useState<PublicOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Search & Category Filtering
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const catalogSectionRef = useRef<HTMLDivElement | null>(null);

  // Cart, Wishlist, Profile
  const [cart, setCart] = useState<CartItem[]>(() => loadJsonStorage(CART_STORAGE_KEY, []));
  const [wishlist, setWishlist] = useState<string[]>(() =>
    loadJsonStorage(WISHLIST_STORAGE_KEY, [])
  );
  const [profile, setProfile] = useState<UserProfile>(() =>
    loadJsonStorage(PROFILE_STORAGE_KEY, DEFAULT_PROFILE)
  );

  // Drawers & Modals
  const [cartOpen, setCartOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState<PublicProduct | null>(null);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);

  // Admin Bearer Token held strictly in React memory (never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminMaskedMobile, setAdminMaskedMobile] = useState('92XXXXXX17');

  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      if (Array.isArray(data.products)) {
        setProducts(data.products);
      }
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (Array.isArray(data.orders)) {
        setOrders(data.orders);
      }
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchOrders();
  }, [fetchProducts, fetchOrders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [products, selectedCategory, searchQuery]);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          (selectedCategory === 'All' || p.category === selectedCategory) &&
          (p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [products, searchQuery, selectedCategory]);

  const wishlistedProducts = useMemo(
    () => products.filter((p) => wishlist.includes(p.id)),
    [products, wishlist]
  );

  const totalCartItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const getCartQty = (productId: string) =>
    cart.find((item) => item.product.id === productId)?.quantity ?? 0;

  const handleAddToCart = (product: PublicProduct) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock_quantity) return prev;
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const handleUpdateCartQuantity = (productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity: nextQty } : i))
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleBuyNow = (product: PublicProduct) => {
    handleAddToCart(product);
    setDetailProduct(null);
    setCartOpen(true);
  };

  const handleBannerSelectCategory = (cat: ProductCategory | 'All') => {
    setScreen('shop');
    setSelectedCategory(cat);
    catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAdminClick = () => {
    if (adminToken) {
      setScreen('admin');
    } else {
      setAdminLoginOpen(true);
    }
  };

  const handleAdminLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setScreen('shop');
  };

  const avatarInitials = useMemo(() => {
    const parts = (profile.fullName || 'HS').trim().split(/\s+/);
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');
  }, [profile.fullName]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 pb-20 md:pb-8">
      {/* Sticky Top Header (56px height, 3-zone layout) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setScreen('shop')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-lg"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0B1F3A] text-orange-400 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#0B1F3A]">
              Home<span className="text-orange-500">Shop</span>
            </span>
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {[
              { id: 'shop', label: 'Shop' },
              { id: 'wishlist', label: `Wishlist (${wishlist.length})` },
              { id: 'orders', label: 'My Orders' },
              { id: 'profile', label: 'Profile' },
            ].map((item) => {
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'orders') fetchOrders();
                    setScreen(item.id as ActiveScreen);
                  }}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'border-orange-500 text-[#0B1F3A] font-semibold'
                      : 'border-transparent text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleAdminClick}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                screen === 'admin'
                  ? 'bg-orange-500 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-[#0B1F3A]'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-orange-500 shrink-0" />
              <span className={screen === 'admin' ? 'text-white' : ''}>
                {adminToken ? 'Admin Panel' : 'Admin Login'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setScreen('profile')}
              aria-label="Open profile"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <span className="w-8 h-8 rounded-full bg-[#0B1F3A] text-white text-xs font-bold overflow-hidden flex items-center justify-center ring-2 ring-orange-200">
                {profile.avatarDataUrl ? (
                  <img
                    src={profile.avatarDataUrl}
                    alt={profile.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  avatarInitials
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping cart with ${totalCartItems} items`}
              className="relative min-w-[44px] min-h-[44px] rounded-xl bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center px-3 gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="text-xs font-bold tabular-nums">{totalCartItems}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-7">
        {screen === 'shop' && (
          <>
            {/* 1. Time-Based Animated Advertisement Carousel Banner */}
            <TimeBasedBanner onSelectCategory={handleBannerSelectCategory} />

            {/* 2. Smart Search Bar & Category-Wise Filter Controls */}
            <div ref={catalogSectionRef} className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
                <div className="relative flex-1 max-w-xl">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => window.setTimeout(() => setShowSuggestions(false), 180)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setShowSuggestions(true);
                    }}
                    placeholder={`Search products${
                      selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''
                    } (e.g. Smartwatch, Air Fryer, Serum)...`}
                    className="w-full min-h-[46px] pl-10 pr-10 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500 shadow-2xs"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}

                  {/* Auto-complete Suggestions Dropdown */}
                  {showSuggestions && searchSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-20 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden divide-y divide-slate-100">
                      {searchSuggestions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onMouseDown={() => {
                            setSearchQuery(item.title);
                            setShowSuggestions(false);
                            setDetailProduct(item);
                          }}
                          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-orange-50/70 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                              <ProductArtwork
                                src={item.image_url}
                                alt={item.title}
                                category={item.category}
                                className="w-full h-full"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-slate-500">{item.category}</p>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-[#0B1F3A] tabular-nums shrink-0">
                            ₹{item.final_price.toLocaleString('en-IN')}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-500 tabular-nums">
                  Showing <span className="font-semibold text-slate-900">{filteredProducts.length}</span>{' '}
                  products · Extra 4%–8% off at checkout
                </p>
              </div>

              {/* Interactive Category Filter Buttons */}
              <div
                role="tablist"
                aria-label="Filter products by category"
                className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
              >
                {PRODUCT_CATEGORIES.map((category) => {
                  const active = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(category)}
                      className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-[#0B1F3A] text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:border-orange-300 hover:text-orange-600'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Product Grid */}
            {loadingProducts ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-2xl bg-white border border-slate-200 h-[360px] animate-pulse"
                  />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  No matching products found
                </h2>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  Try clearing your search term or switching back to all HomeShop categories.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                  }}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    cartQuantity={getCartQty(product.id)}
                    isWishlisted={wishlist.includes(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                    onAddToCart={handleAddToCart}
                    onUpdateQuantity={handleUpdateCartQuantity}
                    onOpenDetail={setDetailProduct}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {screen === 'wishlist' && (
          <section className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">Saved Wishlist</h1>
                <p className="text-sm text-slate-600 mt-0.5">
                  Your saved picks with automatic 4%–8% app-exclusive checkout discounts.
                </p>
              </div>
            </div>

            {wishlistedProducts.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
                <Heart className="w-10 h-10 text-slate-300 mx-auto" />
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  No saved items yet
                </h2>
                <p className="text-sm text-slate-500">
                  Tap the heart icon on any product to save it here for quick checkout.
                </p>
                <button
                  type="button"
                  onClick={() => setScreen('shop')}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold"
                >
                  Explore HomeShop
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {wishlistedProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    cartQuantity={getCartQty(product.id)}
                    isWishlisted={true}
                    onToggleWishlist={handleToggleWishlist}
                    onAddToCart={handleAddToCart}
                    onUpdateQuantity={handleUpdateCartQuantity}
                    onOpenDetail={setDetailProduct}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {screen === 'orders' && (
          <OrdersView
            orders={orders}
            loading={loadingOrders}
            onRefresh={fetchOrders}
            onContinueShopping={() => setScreen('shop')}
          />
        )}

        {screen === 'profile' && (
          <ProfileView profile={profile} onUpdateProfile={setProfile} />
        )}

        {screen === 'admin' && adminToken && (
          <AdminPanelView
            token={adminToken}
            maskedMobile={adminMaskedMobile}
            onLogout={handleAdminLogout}
            onExitToStore={() => setScreen('shop')}
            onCatalogChanged={() => {
              fetchProducts();
              fetchOrders();
            }}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <p className="font-medium text-slate-700">
            HomeShop — Everyday Wholesale & Direct Reselling Storefront
          </p>
          <p>Free Pan-India Delivery · Cash on Delivery & Instant UPI Refunds</p>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (64px height — combined with 56px top bar stays under 15% mobile sticky cap) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 items-center"
      >
        {[
          { id: 'shop', label: 'Shop', Icon: Home },
          { id: 'wishlist', label: 'Saved', Icon: Heart },
          { id: 'orders', label: 'Orders', Icon: Package },
          { id: 'profile', label: 'Profile', Icon: User },
        ].map((tab) => {
          const active = screen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id === 'orders') fetchOrders();
                setScreen(tab.id as ActiveScreen);
              }}
              className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-orange-600 font-semibold' : 'text-slate-500'
              }`}
            >
              <tab.Icon className="w-5 h-5" />
              <span className="text-[11px] leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Periodic Mini Floating Popup ("Ek Baar Sewa Ka Mauka Awashya Dein") */}
      {screen !== 'admin' && <SewaFloatingPopup />}

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={detailProduct}
        cartQuantity={detailProduct ? getCartQty(detailProduct.id) : 0}
        isWishlisted={detailProduct ? wishlist.includes(detailProduct.id) : false}
        onClose={() => setDetailProduct(null)}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />

      {/* Slide-over Cart & Checkout Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        profile={profile}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onOrderCreated={(newOrder) => {
          setOrders((prev) => [newOrder, ...prev]);
          fetchProducts();
        }}
        onViewOrders={() => {
          fetchOrders();
          setScreen('orders');
        }}
      />

      {/* Protected Reseller Admin Login Modal */}
      <AdminLoginModal
        open={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onAuthenticated={(token, masked) => {
          setAdminToken(token);
          setAdminMaskedMobile(masked);
          setAdminLoginOpen(false);
          setScreen('admin');
        }}
      />
    </div>
  );
}
