import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import type { CartItem, PaymentMethod, PublicOrder, UserProfile } from '../types';
import { ProductArtwork } from './ProductArtwork';

const PINCODE_HINTS: Record<string, { city: string; state: string }> = {
  '110001': { city: 'New Delhi', state: 'Delhi' },
  '400001': { city: 'Mumbai', state: 'Maharashtra' },
  '560001': { city: 'Bengaluru', state: 'Karnataka' },
  '560038': { city: 'Bengaluru', state: 'Karnataka' },
  '226001': { city: 'Lucknow', state: 'Uttar Pradesh' },
  '800001': { city: 'Patna', state: 'Bihar' },
  '700001': { city: 'Kolkata', state: 'West Bengal' },
  '600001': { city: 'Chennai', state: 'Tamil Nadu' },
  '500001': { city: 'Hyderabad', state: 'Telangana' },
  '302001': { city: 'Jaipur', state: 'Rajasthan' },
};

const ADDRESS_QUICK_HINTS = [
  'Flat 402, Shanti Residency, MG Road',
  'House No. 18, Sector 14, Near Metro Station',
  'Plot 7B, Civil Lines, Main Market Road',
];

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  profile: UserProfile;
  onClose: () => void;
  onUpdateQuantity: (productId: string, nextQty: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: PublicOrder) => void;
  onViewOrders: () => void;
}

export function CartDrawer({
  open,
  items,
  profile,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
  onViewOrders,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [customerName, setCustomerName] = useState(profile.fullName || '');
  const [customerMobile, setCustomerMobile] = useState(profile.mobile || '');
  const [customerEmail, setCustomerEmail] = useState(profile.email || '');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [sandboxUpi, setSandboxUpi] = useState('customer@razorpay');
  const [sandboxVerified, setSandboxVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [placedOrder, setPlacedOrder] = useState<PublicOrder | null>(null);

  useEffect(() => {
    if (open) {
      if (items.length > 0 && step === 'success') {
        setStep('cart');
      }
      const defaultAddr = profile.addresses.find((a) => a.isDefault) ?? profile.addresses[0];
      if (defaultAddr && !line1) {
        setCustomerName(defaultAddr.fullName || profile.fullName);
        setCustomerMobile(defaultAddr.mobile || profile.mobile);
        setLine1(defaultAddr.line1);
        setCity(defaultAddr.city);
        setStateName(defaultAddr.state);
        setPincode(defaultAddr.pincode);
      } else {
        if (!customerName && profile.fullName) setCustomerName(profile.fullName);
        if (!customerMobile && profile.mobile) setCustomerMobile(profile.mobile);
        if (!customerEmail && profile.email) setCustomerEmail(profile.email);
      }
    }
  }, [open, profile]);

  const totals = useMemo(() => {
    let listingTotal = 0;
    let finalTotal = 0;
    for (const item of items) {
      listingTotal += item.product.listing_price * item.quantity;
      finalTotal += item.product.final_price * item.quantity;
    }
    return {
      listingTotal,
      discountTotal: listingTotal - finalTotal,
      finalTotal,
      itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    };
  }, [items]);

  const handlePincodeChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 6);
    setPincode(clean);
    const match = PINCODE_HINTS[clean];
    if (match) {
      setCity(match.city);
      setStateName(match.state);
    }
  };

  const applySavedAddress = (addrId: string) => {
    const found = profile.addresses.find((a) => a.id === addrId);
    if (!found) return;
    setCustomerName(found.fullName);
    setCustomerMobile(found.mobile);
    setLine1(found.line1);
    setCity(found.city);
    setStateName(found.state);
    setPincode(found.pincode);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!customerName.trim() || !/^\d{10}$/.test(customerMobile.replace(/\D/g, ''))) {
      setErrorMsg('Please enter your full name and a valid 10-digit mobile number.');
      return;
    }
    if (!line1.trim() || !city.trim() || !/^\d{6}$/.test(pincode)) {
      setErrorMsg('Please provide a complete delivery address and 6-digit pincode.');
      return;
    }
    if (paymentMethod === 'ONLINE_SANDBOX' && !sandboxVerified) {
      setErrorMsg('Please click "Verify Sandbox Payment" before confirming your online order.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
          customer_name: customerName.trim(),
          customer_mobile: customerMobile.replace(/\D/g, ''),
          customer_email: customerEmail.trim(),
          delivery_address: {
            line1: line1.trim(),
            city: city.trim(),
            state: stateName.trim() || 'India',
            pincode,
          },
          payment_method: paymentMethod,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || 'Could not place order. Please review your cart.');
        return;
      }
      setPlacedOrder(data.order);
      onOrderCreated(data.order);
      onClearCart();
      setStep('success');
      setSandboxVerified(false);
    } catch {
      setErrorMsg('Network error while placing order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping Cart and Checkout"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                {step === 'checkout' && (
                  <button
                    type="button"
                    onClick={() => setStep('cart')}
                    aria-label="Back to cart"
                    className="min-w-[40px] min-h-[40px] -ml-2 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-700"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                )}
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  {step === 'cart'
                    ? `Your Cart (${totals.itemCount})`
                    : step === 'checkout'
                      ? 'Checkout & Delivery'
                      : 'Order Confirmed'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close cart"
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {step === 'success' && placedOrder ? (
                <div className="py-8 text-center space-y-5">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-orange-600 uppercase tracking-wider">
                      Order Placed Successfully
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#0B1F3A] font-mono tabular-nums">
                      {placedOrder.order_code}
                    </h3>
                    <p className="text-sm text-slate-600 max-w-xs mx-auto">
                      Thank you, {placedOrder.customer_name}! Your order is now queued for
                      supplier dispatch.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-left space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Payment Mode</span>
                      <span className="font-medium text-slate-900">{placedOrder.payment_status}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">App Discount Saved</span>
                      <span className="font-semibold text-emerald-700 tabular-nums">
                        ₹{placedOrder.total_discount.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-2">
                      <span className="font-semibold text-slate-900">Final Payable</span>
                      <span className="font-display font-bold text-[#0B1F3A] tabular-nums">
                        ₹{placedOrder.total_payable.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewOrders();
                      setStep('cart');
                    }}
                    className="w-full min-h-[48px] rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm transition-colors"
                  >
                    Track My Order
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <ShoppingBag className="w-7 h-7" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Your HomeShop cart is empty
                  </h3>
                  <p className="text-sm text-slate-500 max-w-xs mx-auto">
                    Add essentials to unlock an extra 4% to 8% app-exclusive checkout discount.
                  </p>
                </div>
              ) : step === 'cart' ? (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex gap-3.5 pb-4 border-b border-slate-100 last:border-b-0"
                    >
                      <div className="w-20 h-20 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                        <ProductArtwork
                          src={item.product.image_url}
                          alt={item.product.title}
                          category={item.product.category}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-display text-sm font-semibold text-slate-900 line-clamp-2">
                            {item.product.title}
                          </h4>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.product.id)}
                            aria-label={`Remove ${item.product.title}`}
                            className="text-slate-400 hover:text-red-600 p-1 shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <p className="text-xs text-orange-700 font-medium mt-0.5">
                          Extra {item.product.app_discount_percent}% App Discount
                        </p>

                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="flex items-center border border-slate-200 rounded-lg">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}
                              aria-label="Decrease item quantity"
                              className="w-8 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={item.quantity >= item.product.stock_quantity}
                              onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
                              aria-label="Increase item quantity"
                              className="w-8 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="text-right">
                            <p className="font-display text-sm font-bold text-[#0B1F3A] tabular-nums">
                              ₹{(item.product.final_price * item.quantity).toLocaleString('en-IN')}
                            </p>
                            <p className="text-[11px] text-slate-400 line-through tabular-nums">
                              ₹{(item.product.listing_price * item.quantity).toLocaleString('en-IN')}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-5">
                  {errorMsg && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      {errorMsg}
                    </div>
                  )}

                  {profile.addresses.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-700">
                        Quick-fill from Saved Addresses
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {profile.addresses.map((addr) => (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => applySavedAddress(addr.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 hover:border-orange-400 hover:bg-orange-50 text-slate-700 transition-colors"
                          >
                            <MapPin className="w-3.5 h-3.5 text-orange-500" />
                            <span>
                              {addr.label} ({addr.pincode})
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-3">
                    <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                      Contact & Delivery Address
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="e.g. Aarav Verma"
                          className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Mobile Number
                        </label>
                        <input
                          type="tel"
                          required
                          maxLength={10}
                          value={customerMobile}
                          onChange={(e) => setCustomerMobile(e.target.value.replace(/\D/g, ''))}
                          placeholder="10-digit mobile"
                          className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Pincode (Auto-fills City & State)
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => handlePincodeChange(e.target.value)}
                        placeholder="Try 110001, 400001, 560001, 226001"
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          City
                        </label>
                        <input
                          type="text"
                          required
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="City"
                          className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          State
                        </label>
                        <input
                          type="text"
                          required
                          value={stateName}
                          onChange={(e) => setStateName(e.target.value)}
                          placeholder="State"
                          className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        House / Flat / Street Address
                      </label>
                      <input
                        type="text"
                        required
                        value={line1}
                        onChange={(e) => setLine1(e.target.value)}
                        placeholder="Flat No., Building, Landmark"
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {ADDRESS_QUICK_HINTS.map((hint) => (
                          <button
                            key={hint}
                            type="button"
                            onClick={() => setLine1(hint)}
                            className="text-[11px] text-slate-500 hover:text-orange-600 bg-slate-100 hover:bg-orange-50 px-2 py-0.5 rounded transition-colors"
                          >
                            + {hint}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Payment Options */}
                  <div className="space-y-3">
                    <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                      Payment Method
                    </h3>

                    <div className="grid grid-cols-1 gap-2.5">
                      <label
                        className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                          paymentMethod === 'COD'
                            ? 'border-orange-500 bg-orange-50/50'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === 'COD'}
                          onChange={() => setPaymentMethod('COD')}
                          className="mt-1 accent-orange-500"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-slate-900">
                              Cash on Delivery (COD)
                            </span>
                            <Truck className="w-4 h-4 text-orange-500" />
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Pay via cash or UPI QR when your package arrives.
                          </p>
                        </div>
                      </label>

                      <label
                        className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                          paymentMethod === 'ONLINE_SANDBOX'
                            ? 'border-orange-500 bg-orange-50/50'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === 'ONLINE_SANDBOX'}
                          onChange={() => setPaymentMethod('ONLINE_SANDBOX')}
                          className="mt-1 accent-orange-500"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-slate-900">
                              Online Payment (Razorpay / UPI Sandbox)
                            </span>
                            <CreditCard className="w-4 h-4 text-[#0B1F3A]" />
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Instant UPI or Card checkout in sandbox demo mode.
                          </p>
                        </div>
                      </label>
                    </div>

                    {paymentMethod === 'ONLINE_SANDBOX' && (
                      <div className="rounded-xl bg-[#0B1F3A] text-white p-4 space-y-3">
                        <div className="flex items-center justify-between text-xs text-orange-300">
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            <Smartphone className="w-4 h-4" />
                            Razorpay / UPI Sandbox Demo
                          </span>
                          <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={sandboxUpi}
                            onChange={(e) => {
                              setSandboxUpi(e.target.value);
                              setSandboxVerified(false);
                            }}
                            placeholder="success@razorpay"
                            className="flex-1 min-h-[40px] px-3 rounded-lg bg-white/10 border border-white/20 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400"
                          />
                          <button
                            type="button"
                            onClick={() => setSandboxVerified(true)}
                            className="px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-xs font-semibold whitespace-nowrap"
                          >
                            {sandboxVerified ? 'Verified ✓' : 'Verify Sandbox'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </form>
              )}
            </div>

            {/* Footer Price Breakdown & Action */}
            {items.length > 0 && step !== 'success' && (
              <div className="border-t border-slate-200 bg-slate-50 px-5 py-4 space-y-3">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Store Listing Price</span>
                    <span className="tabular-nums font-medium">
                      ₹{totals.listingTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-orange-700 font-medium">
                    <span>App Exclusive Discount (4%–8% OFF)</span>
                    <span className="tabular-nums">
                      −₹{totals.discountTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Delivery Charges</span>
                    <span className="font-semibold text-emerald-700">FREE</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-[#0B1F3A]">
                    <span>Final Payable Amount</span>
                    <span className="font-display text-base tabular-nums">
                      ₹{totals.finalTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {step === 'cart' ? (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="w-full min-h-[48px] rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm transition-colors"
                  >
                    Proceed to Checkout
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="checkout-form"
                    disabled={submitting}
                    className="w-full min-h-[48px] rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold text-sm transition-colors"
                  >
                    {submitting
                      ? 'Confirming Order...'
                      : `Confirm Order · ₹${totals.finalTotal.toLocaleString('en-IN')}`}
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
