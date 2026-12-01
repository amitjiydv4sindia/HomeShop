import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  LogOut,
  PackagePlus,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Smartphone,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ORDER_STAGES,
  PRODUCT_CATEGORIES,
  type AdminOrder,
  type AdminProduct,
  type AdminSettings,
  type OrderStage,
  type ProductCategory,
  type StagedUploadRow,
} from '../types';
import { ProductArtwork } from './ProductArtwork';

const TITLE_SUGGESTIONS = [
  'Smart LED Touch Desk Lamp',
  'Stainless Steel Electric Chopper 600W',
  'Bluetooth Waterproof Neckband Pro',
  'Oversized Cotton Graphic Drop-Shoulder Tee',
  'Organic Rosewater & Niacinamide Face Mist',
  'Vacuum Sealed 6-Piece Kitchen Pantry Jars',
];

const LINK_SUGGESTIONS = [
  'https://wholesale-hub.example.in/items/',
  'https://indiamart-direct.example.com/catalog/',
  'https://b2b-supplier.example.in/sku/',
];

const STUDIO_IMAGE_PRESETS = [
  {
    label: 'Smartwatch Studio',
    url: '/src/assets/images/product_smartwatch_pro_1796155282264.jpg',
  },
  {
    label: 'Air Fryer Kitchen',
    url: '/src/assets/images/product_air_fryer_kitchen_1796155282667.jpg',
  },
  {
    label: 'Knit Sneakers',
    url: '/src/assets/images/product_sneakers_fashion_1796155282034.jpg',
  },
  {
    label: 'Flask & Desk Tray',
    url: '/src/assets/images/product_organizer_essentials_1796155281319.jpg',
  },
  {
    label: 'Vitamin-C Serum',
    url: '/src/assets/images/product_serum_beauty_1796155281766.jpg',
  },
  {
    label: 'ANC Earbuds',
    url: '/src/assets/images/product_earbuds_audio_1796155281574.jpg',
  },
];

const SAMPLE_DROPSHIP_FEED = [
  {
    title: 'TurboBlend Portable USB Juicer Cup (400ml)',
    category: 'Home & Kitchen',
    image_url: 'svg:kettle',
    supplier_base_price: 590,
    product_link: 'https://wholesale-hub.example.in/items/turboblend-usb-juicer',
    stock_quantity: 45,
  },
  {
    title: 'SonicWave Magnetic Neckband Wireless',
    category: 'Electronics',
    image_url: '/src/assets/images/product_earbuds_audio_1796155281574.jpg',
    supplier_base_price: 480,
    product_link: 'https://wholesale-hub.example.in/items/sonicwave-neckband',
    stock_quantity: 60,
  },
  {
    title: 'UrbanWeave Minimalist Crossbody Sling Bag',
    category: 'Fashion',
    image_url: 'svg:tote',
    supplier_base_price: 430,
    product_link: 'https://wholesale-hub.example.in/items/urbanweave-sling',
    stock_quantity: 32,
  },
  {
    title: 'HydraGlow Hyaluronic Barrier Mist (100ml)',
    category: 'Beauty',
    image_url: '/src/assets/images/product_serum_beauty_1796155281766.jpg',
    supplier_base_price: 360,
    product_link: 'https://wholesale-hub.example.in/items/hydraglow-mist',
    stock_quantity: 50,
  },
];

function mapCategoryClient(raw: string): ProductCategory {
  const clean = raw.trim().toLowerCase();
  const valid = PRODUCT_CATEGORIES.filter((c) => c !== 'All') as ProductCategory[];
  const exact = valid.find((c) => c.toLowerCase() === clean);
  if (exact) return exact;
  if (clean.includes('electr') || clean.includes('audio') || clean.includes('tech')) {
    return 'Electronics';
  }
  if (clean.includes('home') || clean.includes('kitchen')) return 'Home & Kitchen';
  if (clean.includes('fash') || clean.includes('shoe') || clean.includes('bag')) return 'Fashion';
  if (clean.includes('beaut') || clean.includes('skin')) return 'Beauty';
  return 'Daily Essentials';
}

interface AdminPanelViewProps {
  token: string;
  maskedMobile: string;
  onLogout: () => void;
  onExitToStore: () => void;
  onCatalogChanged: () => void;
}

export function AdminPanelView({
  token,
  maskedMobile,
  onLogout,
  onExitToStore,
  onCatalogChanged,
}: AdminPanelViewProps) {
  const [activeTab, setActiveTab] = useState<'bulk' | 'manual' | 'orders' | 'settings'>('bulk');
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [settings, setSettings] = useState<AdminSettings>({
    maskedMobile,
    defaultMarkupPercent: 15,
    defaultAppDiscountPercent: 6,
    payoutUpiMasked: null,
    payoutBank: null,
  });
  const [loading, setLoading] = useState(true);
  const [bannerMessage, setBannerMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Bulk Excel/CSV state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [stagedRows, setStagedRows] = useState<StagedUploadRow[]>([]);
  const [syncing, setSyncing] = useState(false);

  // Manual Form State
  const [mTitle, setMTitle] = useState('');
  const [mCategory, setMCategory] = useState<ProductCategory>('Electronics');
  const [mBasePrice, setMBasePrice] = useState('850');
  const [mSourceLink, setMSourceLink] = useState('');
  const [mImageUrl, setMImageUrl] = useState(STUDIO_IMAGE_PRESETS[0].url);
  const [mStock, setMStock] = useState('25');
  const [mDiscount, setMDiscount] = useState('6');
  const [addingManual, setAddingManual] = useState(false);
  const [showTitleHints, setShowTitleHints] = useState(false);

  // Settings Form State
  const [sMarkup, setSMarkup] = useState('15');
  const [sDiscount, setSDiscount] = useState('6');
  const [sUpi, setSUpi] = useState('');
  const [sBankHolder, setSBankHolder] = useState('');
  const [sBankName, setSBankName] = useState('');
  const [sBankAcc, setSBankAcc] = useState('');
  const [sBankIfsc, setSBankIfsc] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const authHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, ordRes, setRes] = await Promise.all([
        fetch('/api/admin/products', { headers: authHeaders }),
        fetch('/api/admin/orders', { headers: authHeaders }),
        fetch('/api/admin/settings', { headers: authHeaders }),
      ]);
      if (prodRes.status === 401 || ordRes.status === 401) {
        onLogout();
        return;
      }
      const prodData = await prodRes.json();
      const ordData = await ordRes.json();
      const setData = await setRes.json();
      if (prodData.products) setProducts(prodData.products);
      if (ordData.orders) setOrders(ordData.orders);
      if (setData.settings) {
        setSettings(setData.settings);
        setSMarkup(String(setData.settings.defaultMarkupPercent));
        setSDiscount(String(setData.settings.defaultAppDiscountPercent));
      }
    } catch {
      setBannerMessage({ type: 'err', text: 'Failed to load admin workspace.' });
    } finally {
      setLoading(false);
    }
  }, [authHeaders, onLogout]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const stageParsedRows = (
    rawObjects: Array<Record<string, unknown>>
  ) => {
    const markup = settings.defaultMarkupPercent || 15;
    const discount = settings.defaultAppDiscountPercent || 6;

    const staged: StagedUploadRow[] = rawObjects.map((raw, index) => {
      const getField = (keys: string[]) => {
        for (const k of keys) {
          const foundKey = Object.keys(raw).find((rk) => rk.trim().toLowerCase() === k);
          if (foundKey && raw[foundKey] !== undefined) return String(raw[foundKey]).trim();
        }
        return '';
      };

      const title = getField(['title', 'product_title', 'name']);
      const categoryRaw = getField(['category', 'dept']);
      const image_url = getField(['image_url', 'image', 'photo']) || 'svg:box';
      const baseNum = Number(getField(['supplier_base_price', 'base_price', 'cost', 'price']));
      const product_link = getField(['product_link', 'source_product_link', 'source_link', 'url']);
      const stockNum = Number(getField(['stock_quantity', 'stock', 'qty']) || '25');

      const category = mapCategoryClient(categoryRaw || 'Daily Essentials');
      const isDuplicate = products.some(
        (p) =>
          p.title.toLowerCase() === title.toLowerCase() ||
          (product_link && p.source_product_link.toLowerCase() === product_link.toLowerCase())
      );

      let error: string | null = null;
      if (!title || title.length < 2) error = 'Missing product title';
      else if (!Number.isFinite(baseNum) || baseNum <= 0) error = 'Invalid supplier base price';

      const safeBase = Number.isFinite(baseNum) && baseNum > 0 ? Math.round(baseNum) : 0;
      const listing_price = Math.round(safeBase * (1 + markup / 100));
      const final_price = Math.round(listing_price * (1 - discount / 100));
      const net_profit = final_price - safeBase;

      return {
        rowIndex: index + 1,
        title,
        category,
        image_url,
        supplier_base_price: safeBase,
        product_link,
        stock_quantity: Number.isFinite(stockNum) && stockNum >= 0 ? Math.round(stockNum) : 25,
        listing_price,
        final_price,
        net_profit,
        isDuplicate,
        error,
      };
    });

    setStagedRows(staged);
    setBannerMessage({
      type: 'ok',
      text: `Parsed ${staged.length} rows. Review pricing & click "Sync New Products" to publish.`,
    });
  };

  const handleSpreadsheetFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
        defval: '',
      });
      if (jsonRows.length === 0) {
        setBannerMessage({ type: 'err', text: 'Uploaded file has no rows.' });
        return;
      }
      stageParsedRows(jsonRows);
    } catch {
      setBannerMessage({
        type: 'err',
        text: 'Could not read file. Upload a valid .xls, .xlsx, or .csv spreadsheet.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownloadSample = (format: 'xlsx' | 'csv') => {
    const ws = XLSX.utils.json_to_sheet(SAMPLE_DROPSHIP_FEED);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'HomeShopFeed');
    if (format === 'csv') {
      XLSX.writeFile(wb, 'homeshop_sample_feed.csv', { bookType: 'csv' });
    } else {
      XLSX.writeFile(wb, 'homeshop_sample_feed.xlsx', { bookType: 'xlsx' });
    }
  };

  const handleLoadSampleFeed = () => {
    stageParsedRows(SAMPLE_DROPSHIP_FEED as unknown as Array<Record<string, unknown>>);
  };

  const handleSyncStagedProducts = async () => {
    const validRows = stagedRows.filter((r) => !r.error);
    if (validRows.length === 0) {
      setBannerMessage({ type: 'err', text: 'No valid rows available to sync.' });
      return;
    }

    setSyncing(true);
    try {
      const res = await fetch('/api/admin/products/sync', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          rows: validRows.map((r) => ({
            title: r.title,
            category: r.category,
            image_url: r.image_url,
            supplier_base_price: r.supplier_base_price,
            product_link: r.product_link,
            stock_quantity: r.stock_quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerMessage({ type: 'err', text: data.error || 'Sync failed.' });
        return;
      }
      setProducts(data.products);
      setStagedRows([]);
      onCatalogChanged();
      setBannerMessage({
        type: 'ok',
        text: `Synced ${data.addedCount} new products live to HomeShop (${data.skippedDuplicates} duplicates skipped).`,
      });
    } catch {
      setBannerMessage({ type: 'err', text: 'Network error during product sync.' });
    } finally {
      setSyncing(false);
    }
  };

  const manualPreview = useMemo(() => {
    const base = Number(mBasePrice) || 0;
    const markup = settings.defaultMarkupPercent || 15;
    const discount = Math.max(4, Math.min(8, Number(mDiscount) || 6));
    const listing = Math.round(base * (1 + markup / 100));
    const checkout = Math.round(listing * (1 - discount / 100));
    return {
      base,
      markup,
      discount,
      listing,
      checkout,
      profit: checkout - base,
    };
  }, [mBasePrice, mDiscount, settings.defaultMarkupPercent]);

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingManual(true);
    setBannerMessage(null);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          title: mTitle,
          category: mCategory,
          image_url: mImageUrl,
          supplier_base_price: Number(mBasePrice),
          source_product_link: mSourceLink,
          stock_quantity: Number(mStock),
          app_discount_percent: Number(mDiscount),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerMessage({ type: 'err', text: data.error || 'Could not add product.' });
        return;
      }
      setProducts((prev) => [data.product, ...prev]);
      setMTitle('');
      setMSourceLink('');
      onCatalogChanged();
      setBannerMessage({
        type: 'ok',
        text: `Published "${data.product.title}" live with +${settings.defaultMarkupPercent}% markup.`,
      });
    } catch {
      setBannerMessage({ type: 'err', text: 'Failed to save product.' });
    } finally {
      setAddingManual(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      onCatalogChanged();
    }
  };

  const handleOrderStageUpdate = async (orderId: string, nextStage: OrderStage) => {
    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ status: nextStage }),
    });
    if (res.ok) {
      const data = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      setBannerMessage({
        type: 'ok',
        text: `Order ${data.order.order_code} updated to "${nextStage}".`,
      });
    }
  };

  const handleSaveAdminSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const payload: Record<string, unknown> = {
        defaultMarkupPercent: Number(sMarkup),
        defaultAppDiscountPercent: Number(sDiscount),
      };
      if (sUpi.includes('@')) payload.upiId = sUpi.trim();
      if (sBankHolder.trim() && sBankName.trim() && sBankAcc.trim() && sBankIfsc.trim()) {
        payload.bankAccount = {
          accountHolderName: sBankHolder.trim(),
          bankName: sBankName.trim(),
          accountNumber: sBankAcc.trim(),
          ifscCode: sBankIfsc.trim(),
        };
      }
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.settings) {
        setSettings(data.settings);
        setSUpi('');
        setSBankAcc('');
        loadAdminData();
        onCatalogChanged();
        setBannerMessage({
          type: 'ok',
          text: 'Pricing rules & masked payout accounts updated.',
        });
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const orderKpis = useMemo(() => {
    const revenue = orders.reduce((s, o) => s + o.total_payable, 0);
    const supplierCost = orders.reduce((s, o) => s + o.supplier_total_cost, 0);
    const profit = orders.reduce((s, o) => s + o.net_profit, 0);
    const pendingForward = orders.filter((o) => o.status === 'Order Placed').length;
    return { revenue, supplierCost, profit, pendingForward };
  }, [orders]);

  const filteredTitleHints = useMemo(() => {
    if (!mTitle.trim()) return TITLE_SUGGESTIONS;
    return TITLE_SUGGESTIONS.filter((t) => t.toLowerCase().includes(mTitle.toLowerCase()));
  }, [mTitle]);

  return (
    <section className="space-y-6">
      {/* Admin Top Header */}
      <div className="rounded-2xl bg-[#0B1F3A] text-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-orange-300">
            <ShieldCheck className="w-4 h-4" />
            <span>Authenticated Reseller Session</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{settings.maskedMobile || maskedMobile}</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold">
            HomeShop Reseller Command Center
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExitToStore}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Storefront</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Status Notification */}
      {bannerMessage && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center justify-between gap-3 border ${
            bannerMessage.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span>{bannerMessage.text}</span>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            className="text-xs underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-2xl overflow-x-auto no-scrollbar">
        {[
          { id: 'bulk', label: 'Excel / CSV Bulk Sync', Icon: FileSpreadsheet },
          { id: 'manual', label: 'Add Product & Catalog', Icon: PackagePlus },
          { id: 'orders', label: `Orders & Profit (${orders.length})`, Icon: TrendingUp },
          { id: 'settings', label: 'Payout & Pricing', Icon: Settings },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <tab.Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: BULK EXCEL / CSV UPLOAD */}
      {activeTab === 'bulk' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  Bulk Upload Supplier Feed (.xls, .xlsx, .csv)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Required columns: <code className="font-mono text-navy-800">title</code>,{' '}
                  <code className="font-mono text-navy-800">category</code>,{' '}
                  <code className="font-mono text-navy-800">image_url</code>,{' '}
                  <code className="font-mono text-navy-800">supplier_base_price</code>,{' '}
                  <code className="font-mono text-navy-800">product_link</code>,{' '}
                  <code className="font-mono text-navy-800">stock_quantity</code>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadSample('xlsx')}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-orange-500" />
                  <span>Sample Excel (.xlsx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSample('csv')}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-[#0B1F3A]" />
                  <span>Sample CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoadSampleFeed}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Load Sample Dropshipping Feed</span>
                </button>
              </div>
            </div>

            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 hover:border-orange-400 rounded-2xl p-8 text-center cursor-pointer transition-colors bg-slate-50/60"
            >
              <Upload className="w-8 h-8 text-orange-500 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-900">
                Click to choose an Excel (.xls / .xlsx) or CSV (.csv) file
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Automatically applies +{settings.defaultMarkupPercent}% retail markup and hides
                supplier costs from customers.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xls,.xlsx,.csv"
                onChange={handleSpreadsheetFile}
                className="hidden"
              />
            </div>

            {stagedRows.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                    Staging Preview ({stagedRows.length} rows)
                  </h3>
                  <button
                    type="button"
                    disabled={syncing}
                    onClick={handleSyncStagedProducts}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{syncing ? 'Syncing...' : 'Sync New Products'}</span>
                  </button>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2.5 font-semibold">Title</th>
                        <th className="px-3 py-2.5 font-semibold">Category</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Supplier Cost</th>
                        <th className="px-3 py-2.5 font-semibold text-right">
                          Listing (+{settings.defaultMarkupPercent}%)
                        </th>
                        <th className="px-3 py-2.5 font-semibold text-right">Est. Profit</th>
                        <th className="px-3 py-2.5 font-semibold text-right">Stock</th>
                        <th className="px-3 py-2.5 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stagedRows.map((row) => (
                        <tr key={row.rowIndex} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2.5 font-medium text-slate-900 max-w-[220px] truncate">
                            {row.title || '—'}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">{row.category}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                            ₹{row.supplier_base_price.toLocaleString('en-IN')}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums font-semibold text-[#0B1F3A]">
                            ₹{row.listing_price.toLocaleString('en-IN')}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums font-semibold text-emerald-700">
                            +₹{row.net_profit.toLocaleString('en-IN')}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            {row.stock_quantity}
                          </td>
                          <td className="px-3 py-2.5">
                            {row.error ? (
                              <span className="text-red-600 font-medium">{row.error}</span>
                            ) : row.isDuplicate ? (
                              <span className="text-amber-700 font-medium">
                                Duplicate (Will Skip)
                              </span>
                            ) : (
                              <span className="text-emerald-700 font-medium">Ready to Sync</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MANUAL ADD PRODUCT + CATALOG */}
      {activeTab === 'manual' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-[#0B1F3A] mb-4">
              Add New Product with Smart Suggestions
            </h2>

            <form onSubmit={handleManualAdd} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                {/* Title with smart autocomplete dropdown */}
                <div className="relative">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Product Title
                  </label>
                  <input
                    type="text"
                    required
                    value={mTitle}
                    onFocus={() => setShowTitleHints(true)}
                    onBlur={() => window.setTimeout(() => setShowTitleHints(false), 180)}
                    onChange={(e) => setMTitle(e.target.value)}
                    placeholder="Type product name or pick a trending suggestion..."
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  {showTitleHints && filteredTitleHints.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-20 bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 space-y-0.5 max-h-48 overflow-y-auto">
                      {filteredTitleHints.map((hint) => (
                        <button
                          key={hint}
                          type="button"
                          onMouseDown={() => {
                            setMTitle(hint);
                            setShowTitleHints(false);
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-700 hover:bg-orange-50 hover:text-orange-700"
                        >
                          {hint}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Category suggestions */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Category
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {PRODUCT_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setMCategory(cat)}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                          mCategory === cat
                            ? 'bg-[#0B1F3A] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Supplier Base Price (₹)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={mBasePrice}
                      onChange={(e) => setMBasePrice(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      App Discount (4%–8%)
                    </label>
                    <input
                      type="number"
                      min={4}
                      max={8}
                      required
                      value={mDiscount}
                      onChange={(e) => setMDiscount(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Stock Quantity
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={mStock}
                      onChange={(e) => setMStock(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <div className="flex gap-1.5 mt-1.5">
                      {[15, 25, 50, 100].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setMStock(String(preset))}
                          className="text-[11px] px-2 py-0.5 rounded bg-slate-100 hover:bg-orange-100 text-slate-600 hover:text-orange-700 font-mono"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Source Link (hidden from customers) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hidden Source Product Link (Admin Only)
                  </label>
                  <div className="relative">
                    <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      value={mSourceLink}
                      onChange={(e) => setMSourceLink(e.target.value)}
                      placeholder="https://wholesale-hub.example.in/items/..."
                      className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {LINK_SUGGESTIONS.map((prefix) => (
                      <button
                        key={prefix}
                        type="button"
                        onClick={() => setMSourceLink(prefix)}
                        className="text-[11px] text-slate-500 hover:text-orange-600 bg-slate-100 px-2 py-0.5 rounded truncate max-w-[220px]"
                      >
                        + {prefix}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Image URL + Studio Presets */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Image URL or Studio Preset
                  </label>
                  <input
                    type="text"
                    value={mImageUrl}
                    onChange={(e) => setMImageUrl(e.target.value)}
                    placeholder="/src/assets/images/..."
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <div className="flex flex-wrap gap-2 mt-2">
                    {STUDIO_IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setMImageUrl(preset.url)}
                        className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-colors ${
                          mImageUrl === preset.url
                            ? 'border-orange-500 bg-orange-50 text-orange-700'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Live Margin Engine Preview */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-white border border-slate-200">
                    <ProductArtwork
                      src={mImageUrl}
                      alt={mTitle || 'Product Preview'}
                      category={mCategory}
                      className="w-full h-full"
                    />
                  </div>

                  <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                    Live Margin Preview
                  </h3>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Supplier Base Cost (Hidden)</span>
                      <span className="font-mono font-semibold tabular-nums">
                        ₹{manualPreview.base.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Store Listing (+{manualPreview.markup}%)</span>
                      <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                        ₹{manualPreview.listing.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between text-orange-700">
                      <span>After {manualPreview.discount}% App Discount</span>
                      <span className="font-mono font-semibold tabular-nums">
                        ₹{manualPreview.checkout.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold text-emerald-700">
                      <span>Est. Net Profit / Unit</span>
                      <span className="font-mono tabular-nums">
                        +₹{manualPreview.profit.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={addingManual}
                  className="w-full min-h-[46px] rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>{addingManual ? 'Publishing...' : 'Publish Live to Store'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Live Admin Catalog Table */}
          <div className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                Live Dropshipping Catalog ({products.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">SKU & Product</th>
                    <th className="px-4 py-3 font-semibold text-right">Supplier Cost</th>
                    <th className="px-4 py-3 font-semibold text-right">Listing Price</th>
                    <th className="px-4 py-3 font-semibold text-right">Checkout Price</th>
                    <th className="px-4 py-3 font-semibold text-right">Net Profit</th>
                    <th className="px-4 py-3 font-semibold text-right">Stock</th>
                    <th className="px-4 py-3 font-semibold">Source Link</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 line-clamp-1 max-w-[220px]">
                          {p.title}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {p.sku} · {p.category}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        ₹{p.supplier_base_price.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-[#0B1F3A]">
                        ₹{p.listing_price.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        ₹{p.final_price.toLocaleString('en-IN')} (-{p.app_discount_percent}%)
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-emerald-700">
                        +₹{p.net_profit_per_unit.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium">
                        {p.stock_quantity}
                      </td>
                      <td className="px-4 py-3">
                        <a
                          href={p.source_product_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-orange-600 hover:underline font-medium"
                        >
                          <span>Supplier</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          aria-label={`Delete ${p.title}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ORDERS & PROFIT */}
      {activeTab === 'orders' && (
        <div className="space-y-5">
          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Customer Revenue</p>
              <p className="font-display text-xl sm:text-2xl font-bold text-[#0B1F3A] tabular-nums mt-1">
                ₹{orderKpis.revenue.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Supplier Base Cost</p>
              <p className="font-display text-xl sm:text-2xl font-bold text-slate-800 tabular-nums mt-1">
                ₹{orderKpis.supplierCost.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Net Profit Earned</p>
              <p className="font-display text-xl sm:text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                +₹{orderKpis.profit.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Pending Supplier Forward</p>
              <p className="font-display text-xl sm:text-2xl font-bold text-orange-600 tabular-nums mt-1">
                {orderKpis.pendingForward}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {orders.map((order) => {
              const currentIdx = ORDER_STAGES.indexOf(order.status);
              const nextStage =
                currentIdx >= 0 && currentIdx < ORDER_STAGES.length - 1
                  ? ORDER_STAGES[currentIdx + 1]
                  : null;

              return (
                <article
                  key={order.id}
                  className="rounded-2xl bg-white border border-slate-200/90 p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono text-sm font-bold text-[#0B1F3A]">
                          {order.order_code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{order.status}</span>
                        <span aria-hidden="true">·</span>
                        <span>{order.payment_status}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        {order.customer_name} ({order.customer_mobile}) —{' '}
                        {order.delivery_address.line1}, {order.delivery_address.city} (
                        {order.delivery_address.pincode})
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-xs tabular-nums">
                      <div>
                        <span className="block text-slate-400">Customer Paid</span>
                        <span className="font-bold text-[#0B1F3A] text-sm">
                          ₹{order.total_payable.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Supplier Cost</span>
                        <span className="font-semibold text-slate-700 text-sm">
                          ₹{order.supplier_total_cost.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Net Profit</span>
                        <span className="font-bold text-emerald-700 text-sm">
                          +₹{order.net_profit.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Items with SKU + Hidden Source Link */}
                  <div className="space-y-2">
                    {order.items.map((item, idx) => (
                      <div
                        key={`${order.id}-${item.sku}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-semibold text-slate-900">
                            {item.title} × {item.quantity}
                          </p>
                          <p className="font-mono text-slate-500">
                            SKU: {item.sku} · Base Cost: ₹
                            {item.supplier_base_price.toLocaleString('en-IN')}
                          </p>
                        </div>
                        <a
                          href={item.source_product_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-orange-600 hover:underline font-semibold"
                        >
                          <span>Open Hidden Source Product Link</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    ))}
                  </div>

                  {/* Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {ORDER_STAGES.map((stage) => (
                        <button
                          key={stage}
                          type="button"
                          onClick={() => handleOrderStageUpdate(order.id, stage)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                            order.status === stage
                              ? 'bg-[#0B1F3A] text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {stage}
                        </button>
                      ))}
                    </div>

                    {nextStage && (
                      <button
                        type="button"
                        onClick={() => handleOrderStageUpdate(order.id, nextStage)}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {order.status === 'Order Placed'
                            ? 'Forward Order to Supplier'
                            : `Advance to ${nextStage}`}
                        </span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: PAYOUT & PRICING SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveAdminSettings}
          className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Margin & Discount Rules */}
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                Dropshipping Margin & Discount Engine
              </h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Global Retail Markup (%) over Supplier Base Price
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={sMarkup}
                  onChange={(e) => setSMarkup(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Default is +15%. Updating recalculates Store Listing Prices automatically.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default App Exclusive Checkout Discount (4% to 8%)
                </label>
                <input
                  type="number"
                  min={4}
                  max={8}
                  value={sDiscount}
                  onChange={(e) => setSDiscount(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            {/* Admin Masked Payout UPI & Bank Account */}
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                Admin Payout UPI & Bank Account (Masked)
              </h2>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                    <Smartphone className="w-3.5 h-3.5 text-orange-500" />
                    Linked Payout UPI:
                  </span>
                  <span className="font-mono font-semibold text-[#0B1F3A]">
                    {settings.payoutUpiMasked || 'Not linked'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                    <Building2 className="w-3.5 h-3.5 text-[#0B1F3A]" />
                    Linked Bank Account:
                  </span>
                  <span className="font-mono font-semibold text-[#0B1F3A]">
                    {settings.payoutBank
                      ? `${settings.payoutBank.bankName} · ${settings.payoutBank.maskedAccountNumber}`
                      : 'Not linked'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Update Admin Payout UPI ID
                </label>
                <input
                  type="text"
                  value={sUpi}
                  onChange={(e) => setSUpi(e.target.value)}
                  placeholder="Enter new UPI ID (e.g. amit@okicici)"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={sBankHolder}
                  onChange={(e) => setSBankHolder(e.target.value)}
                  placeholder="Account Holder Name"
                  className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="text"
                  value={sBankName}
                  onChange={(e) => setSBankName(e.target.value)}
                  placeholder="Bank Name"
                  className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="password"
                  value={sBankAcc}
                  onChange={(e) => setSBankAcc(e.target.value.replace(/\D/g, ''))}
                  placeholder="Account Number"
                  className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="text"
                  maxLength={11}
                  value={sBankIfsc}
                  onChange={(e) => setSBankIfsc(e.target.value.toUpperCase())}
                  placeholder="IFSC Code"
                  className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs font-mono uppercase"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="submit"
              disabled={savingSettings || loading}
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
            >
              {savingSettings ? 'Saving Settings...' : 'Save Pricing & Payout Settings'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
