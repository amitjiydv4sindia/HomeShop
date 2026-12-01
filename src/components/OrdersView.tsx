import { Check, PackageCheck, RefreshCw, Truck } from 'lucide-react';
import { ORDER_STAGES, type PublicOrder } from '../types';
import { ProductArtwork } from './ProductArtwork';

interface OrdersViewProps {
  orders: PublicOrder[];
  loading: boolean;
  onRefresh: () => void;
  onContinueShopping: () => void;
}

export function OrdersView({
  orders,
  loading,
  onRefresh,
  onContinueShopping,
}: OrdersViewProps) {
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">My Orders</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track live fulfillment progress from order placement to doorstep delivery.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Status</span>
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <PackageCheck className="w-7 h-7" />
          </div>
          <h2 className="font-display text-lg font-semibold text-slate-900">No orders placed yet</h2>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            Browse HomeShop deals and place your first order to track live delivery stages here.
          </p>
          <button
            type="button"
            onClick={onContinueShopping}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition-colors"
          >
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const currentIdx = ORDER_STAGES.indexOf(order.status);
            return (
              <article
                key={order.id}
                className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-[#0B1F3A] text-sm">
                        {order.order_code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {new Date(order.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{order.payment_status}</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Delivering to <span className="font-medium">{order.customer_name}</span> —{' '}
                      {order.delivery_address.line1}, {order.delivery_address.city} (
                      {order.delivery_address.pincode})
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-display text-lg font-bold text-[#0B1F3A] tabular-nums">
                      ₹{order.total_payable.toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-emerald-700 font-medium tabular-nums">
                      Saved ₹{order.total_discount.toLocaleString('en-IN')} via App Discount
                    </p>
                  </div>
                </div>

                {/* 5-Stage Live Order Tracker */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span className="inline-flex items-center gap-1.5 text-orange-600">
                      <Truck className="w-4 h-4" />
                      Current Stage: {order.status}
                    </span>
                    <span className="tabular-nums text-slate-500">
                      Step {currentIdx + 1} of {ORDER_STAGES.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5 sm:gap-2 pt-2">
                    {ORDER_STAGES.map((stage, idx) => {
                      const completed = idx <= currentIdx;
                      const active = idx === currentIdx;
                      return (
                        <div key={stage} className="space-y-1.5">
                          <div className="flex items-center gap-1">
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                                completed
                                  ? active
                                    ? 'bg-orange-500 text-white ring-4 ring-orange-100'
                                    : 'bg-[#0B1F3A] text-white'
                                  : 'bg-slate-100 text-slate-400'
                              }`}
                            >
                              {completed ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                            </div>
                            {idx < ORDER_STAGES.length - 1 && (
                              <div
                                className={`h-1 flex-1 rounded-full ${
                                  idx < currentIdx ? 'bg-[#0B1F3A]' : 'bg-slate-200'
                                }`}
                              />
                            )}
                          </div>
                          <p
                            className={`text-[10px] sm:text-xs leading-tight ${
                              completed ? 'font-semibold text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            {stage}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Items */}
                <div className="pt-2 space-y-2.5">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${order.id}-${item.product_id}-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-white shrink-0">
                          <ProductArtwork
                            src={item.image_url}
                            alt={item.title}
                            category={item.category}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            Qty {item.quantity} · {item.app_discount_percent}% App Discount
                          </p>
                        </div>
                      </div>
                      <span className="font-display text-sm font-bold text-[#0B1F3A] tabular-nums shrink-0">
                        ₹{(item.final_unit_price * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
