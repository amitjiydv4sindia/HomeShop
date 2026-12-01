import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AdminOrder,
  AdminProduct,
  AdminSettings,
  OrderStage,
  PaymentMethod,
  ProductCategory,
  PublicOrder,
  PublicProduct,
} from '../src/types';
import { getMaskedAdminMobile } from './auth';

const VALID_CATEGORIES: ProductCategory[] = [
  'Electronics',
  'Home & Kitchen',
  'Fashion',
  'Daily Essentials',
  'Beauty',
];

interface StoredProduct {
  id: string;
  sku: string;
  title: string;
  description: string;
  category: ProductCategory;
  image_url: string;
  supplier_base_price: number;
  source_product_link: string;
  stock_quantity: number;
  markup_percent: number;
  app_discount_percent: number;
  rating: number;
  rating_count: number;
  created_at: string;
}

interface StoredDb {
  products: StoredProduct[];
  orders: AdminOrder[];
  settings: {
    defaultMarkupPercent: number;
    defaultAppDiscountPercent: number;
    payoutUpiMasked: string | null;
    payoutBank: {
      accountHolderName: string;
      bankName: string;
      maskedAccountNumber: string;
      ifscCode: string;
    } | null;
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'homeshop-db.json');

export function maskUpiId(upi: string): string {
  const trimmed = upi.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) return '****';
  const local = trimmed.slice(0, atIndex);
  const handle = trimmed.slice(atIndex);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(4, local.length - visible.length))}${handle}`;
}

export function maskAccountNumber(accountNumber: string): string {
  const digits = accountNumber.replace(/\s+/g, '');
  if (digits.length <= 4) return 'XXXX';
  return `${'X'.repeat(digits.length - 4)}${digits.slice(-4)}`;
}

export function computeProductPricing(
  supplierBasePrice: number,
  markupPercent: number,
  appDiscountPercent: number
) {
  const safeBase = Math.max(1, Math.round(supplierBasePrice));
  const safeMarkup = Math.max(1, Math.min(200, markupPercent));
  const safeDiscount = Math.max(4, Math.min(8, appDiscountPercent));
  const listing_price = Math.round(safeBase * (1 + safeMarkup / 100));
  const mrp = Math.round(listing_price * 1.24);
  const final_price = Math.round(listing_price * (1 - safeDiscount / 100));
  const net_profit_per_unit = final_price - safeBase;
  return {
    listing_price,
    mrp,
    app_discount_percent: safeDiscount,
    final_price,
    net_profit_per_unit,
  };
}

function toAdminProduct(p: StoredProduct): AdminProduct {
  const pricing = computeProductPricing(
    p.supplier_base_price,
    p.markup_percent,
    p.app_discount_percent
  );
  return {
    id: p.id,
    sku: p.sku,
    title: p.title,
    description: p.description,
    category: p.category,
    image_url: p.image_url,
    listing_price: pricing.listing_price,
    mrp: pricing.mrp,
    app_discount_percent: pricing.app_discount_percent,
    final_price: pricing.final_price,
    stock_quantity: p.stock_quantity,
    rating: p.rating,
    rating_count: p.rating_count,
    created_at: p.created_at,
    supplier_base_price: p.supplier_base_price,
    source_product_link: p.source_product_link,
    markup_percent: p.markup_percent,
    net_profit_per_unit: pricing.net_profit_per_unit,
  };
}

export function sanitizeProductForCustomer(p: StoredProduct): PublicProduct {
  const admin = toAdminProduct(p);
  return {
    id: admin.id,
    sku: admin.sku,
    title: admin.title,
    description: admin.description,
    category: admin.category,
    image_url: admin.image_url,
    listing_price: admin.listing_price,
    mrp: admin.mrp,
    app_discount_percent: admin.app_discount_percent,
    final_price: admin.final_price,
    stock_quantity: admin.stock_quantity,
    rating: admin.rating,
    rating_count: admin.rating_count,
    created_at: admin.created_at,
  };
}

export function sanitizeOrderForCustomer(order: AdminOrder): PublicOrder {
  return {
    id: order.id,
    order_code: order.order_code,
    created_at: order.created_at,
    customer_name: order.customer_name,
    customer_mobile: order.customer_mobile,
    customer_email: order.customer_email,
    delivery_address: order.delivery_address,
    payment_method: order.payment_method,
    payment_status: order.payment_status,
    subtotal_listing: order.subtotal_listing,
    total_discount: order.total_discount,
    total_payable: order.total_payable,
    status: order.status,
    status_history: order.status_history,
    items: order.items.map((item) => ({
      product_id: item.product_id,
      sku: item.sku,
      title: item.title,
      category: item.category,
      image_url: item.image_url,
      quantity: item.quantity,
      listing_price: item.listing_price,
      app_discount_percent: item.app_discount_percent,
      final_unit_price: item.final_unit_price,
    })),
  };
}

function createInitialDb(): StoredDb {
  const now = new Date().toISOString();
  const seedProducts: StoredProduct[] = [
    {
      id: 'prod-101',
      sku: 'HS-EL-101',
      title: 'AeroPulse AMOLED Smartwatch Pro',
      description:
        '1.9-inch vivid AMOLED display, continuous heart-rate & SpO2 tracking, 7-day battery backup, and IP68 water resistance with midnight navy silicone band.',
      category: 'Electronics',
      image_url: '/src/assets/images/product_smartwatch_pro_1796155282264.jpg',
      supplier_base_price: 1650,
      source_product_link: 'https://wholesale-hub.example.in/items/aeropulse-watch-pro',
      stock_quantity: 42,
      markup_percent: 15,
      app_discount_percent: 6,
      rating: 4.8,
      rating_count: 214,
      created_at: now,
    },
    {
      id: 'prod-102',
      sku: 'HS-HK-102',
      title: 'ChefPro Digital Rapid Air Fryer (4.5L)',
      description:
        'Oil-free crisp cooking with 8 preset smart menus, brushed stainless steel front panel, non-stick detachable basket, and auto shut-off timer.',
      category: 'Home & Kitchen',
      image_url: '/src/assets/images/product_air_fryer_kitchen_1796155282667.jpg',
      supplier_base_price: 3400,
      source_product_link: 'https://wholesale-hub.example.in/items/chefpro-airfryer-45l',
      stock_quantity: 18,
      markup_percent: 15,
      app_discount_percent: 7,
      rating: 4.9,
      rating_count: 168,
      created_at: now,
    },
    {
      id: 'prod-103',
      sku: 'HS-FA-103',
      title: 'CloudStride Knit Running Sneakers',
      description:
        'Featherlight breathable flyknit upper, responsive EVA cushioning sole, and ergonomic heel support built for all-day walking and runs.',
      category: 'Fashion',
      image_url: '/src/assets/images/product_sneakers_fashion_1796155282034.jpg',
      supplier_base_price: 1280,
      source_product_link: 'https://wholesale-hub.example.in/items/cloudstride-knit-runners',
      stock_quantity: 35,
      markup_percent: 15,
      app_discount_percent: 8,
      rating: 4.7,
      rating_count: 142,
      created_at: now,
    },
    {
      id: 'prod-104',
      sku: 'HS-DE-104',
      title: 'Nordic Insulated Flask & Bamboo Desk Tray Set',
      description:
        'Double-wall 304 stainless steel 750ml hot/cold flask paired with a sustainable solid bamboo bedside & desk organizer tray.',
      category: 'Daily Essentials',
      image_url: '/src/assets/images/product_organizer_essentials_1796155281319.jpg',
      supplier_base_price: 780,
      source_product_link: 'https://wholesale-hub.example.in/items/nordic-flask-tray-combo',
      stock_quantity: 64,
      markup_percent: 15,
      app_discount_percent: 5,
      rating: 4.6,
      rating_count: 96,
      created_at: now,
    },
    {
      id: 'prod-105',
      sku: 'HS-BE-105',
      title: 'Botanical 15% Vitamin-C Glow Serum & Ceramide Cream',
      description:
        'Dermatologically tested daily brightening kit featuring stabilized Vitamin-C + Ferulic Acid serum and deep barrier-repair ceramide moisturizer.',
      category: 'Beauty',
      image_url: '/src/assets/images/product_serum_beauty_1796155281766.jpg',
      supplier_base_price: 620,
      source_product_link: 'https://wholesale-hub.example.in/items/botanical-vitc-combo',
      stock_quantity: 50,
      markup_percent: 15,
      app_discount_percent: 6,
      rating: 4.8,
      rating_count: 189,
      created_at: now,
    },
    {
      id: 'prod-106',
      sku: 'HS-EL-106',
      title: 'AudioTech ANC Wireless Earbuds (40H Playtime)',
      description:
        'Hybrid active noise cancellation, quad-mic crystal clear calls, low-latency mode, and USB-C fast charging pocket case.',
      category: 'Electronics',
      image_url: '/src/assets/images/product_earbuds_audio_1796155281574.jpg',
      supplier_base_price: 1120,
      source_product_link: 'https://wholesale-hub.example.in/items/audiotech-anc-buds',
      stock_quantity: 29,
      markup_percent: 15,
      app_discount_percent: 8,
      rating: 4.7,
      rating_count: 305,
      created_at: now,
    },
    {
      id: 'prod-107',
      sku: 'HS-HK-107',
      title: 'Kettler Precision Gooseneck Electric Kettle (1.2L)',
      description:
        'Fast-boil 1200W concealed heating element with precision pour spout, cool-touch handle, and automatic boil-dry safety cutoff.',
      category: 'Home & Kitchen',
      image_url: 'svg:kettle',
      supplier_base_price: 1040,
      source_product_link: 'https://wholesale-hub.example.in/items/kettler-gooseneck-12l',
      stock_quantity: 24,
      markup_percent: 15,
      app_discount_percent: 4,
      rating: 4.6,
      rating_count: 74,
      created_at: now,
    },
    {
      id: 'prod-108',
      sku: 'HS-FA-108',
      title: 'Canvas Utility Everyday Tote & Laptop Sleeve',
      description:
        'Heavyweight 16oz water-repellent organic cotton canvas tote with padded 15-inch laptop compartment and reinforced navy webbing straps.',
      category: 'Fashion',
      image_url: 'svg:tote',
      supplier_base_price: 540,
      source_product_link: 'https://wholesale-hub.example.in/items/canvas-utility-tote',
      stock_quantity: 55,
      markup_percent: 15,
      app_discount_percent: 5,
      rating: 4.5,
      rating_count: 88,
      created_at: now,
    },
  ];

  const sampleProduct = toAdminProduct(seedProducts[0]);
  const sampleOrder: AdminOrder = {
    id: 'ord-1041',
    order_code: 'HS-2026-1041',
    created_at: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    customer_name: 'Rohan Sharma',
    customer_mobile: '9876543210',
    customer_email: 'rohan.sharma@example.com',
    delivery_address: {
      line1: '42B Indiranagar 100ft Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
    },
    payment_method: 'COD',
    payment_status: 'Pending (COD)',
    subtotal_listing: sampleProduct.listing_price,
    total_discount: sampleProduct.listing_price - sampleProduct.final_price,
    total_payable: sampleProduct.final_price,
    supplier_total_cost: sampleProduct.supplier_base_price,
    net_profit: sampleProduct.final_price - sampleProduct.supplier_base_price,
    status: 'Order Placed',
    status_history: [
      {
        stage: 'Order Placed',
        timestamp: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
        note: 'Order confirmed via Cash on Delivery.',
      },
    ],
    items: [
      {
        product_id: sampleProduct.id,
        sku: sampleProduct.sku,
        title: sampleProduct.title,
        category: sampleProduct.category,
        image_url: sampleProduct.image_url,
        quantity: 1,
        listing_price: sampleProduct.listing_price,
        app_discount_percent: sampleProduct.app_discount_percent,
        final_unit_price: sampleProduct.final_price,
        supplier_base_price: sampleProduct.supplier_base_price,
        source_product_link: sampleProduct.source_product_link,
      },
    ],
  };

  return {
    products: seedProducts,
    orders: [sampleOrder],
    settings: {
      defaultMarkupPercent: 15,
      defaultAppDiscountPercent: 6,
      payoutUpiMasked: 'am****@okicici',
      payoutBank: {
        accountHolderName: 'HomeShop Reseller Payouts',
        bankName: 'HDFC Bank',
        maskedAccountNumber: 'XXXXXXXX7412',
        ifscCode: 'HDFC0001204',
      },
    },
  };
}

function readDb(): StoredDb {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw) as StoredDb;
  } catch {
    const initial = createInitialDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

function writeDb(db: StoredDb): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

export function normalizeCategory(input: string): ProductCategory {
  const clean = input.trim().toLowerCase();
  const match = VALID_CATEGORIES.find((cat) => cat.toLowerCase() === clean);
  if (match) return match;
  if (clean.includes('electr') || clean.includes('tech') || clean.includes('audio')) {
    return 'Electronics';
  }
  if (clean.includes('home') || clean.includes('kitchen') || clean.includes('appl')) {
    return 'Home & Kitchen';
  }
  if (clean.includes('fash') || clean.includes('shoe') || clean.includes('apparel') || clean.includes('cloth')) {
    return 'Fashion';
  }
  if (clean.includes('beaut') || clean.includes('skin') || clean.includes('care')) {
    return 'Beauty';
  }
  return 'Daily Essentials';
}

export function listPublicProducts(): PublicProduct[] {
  const db = readDb();
  return db.products.map(sanitizeProductForCustomer);
}

export function listAdminProducts(): AdminProduct[] {
  const db = readDb();
  return db.products.map(toAdminProduct);
}

export function addManualProduct(input: {
  title: string;
  description?: string;
  category: string;
  image_url: string;
  supplier_base_price: number;
  source_product_link: string;
  stock_quantity: number;
  app_discount_percent?: number;
}): { ok: boolean; product?: AdminProduct; error?: string } {
  const db = readDb();
  const title = input.title.trim();
  const link = input.source_product_link.trim();
  if (!title || title.length < 3) {
    return { ok: false, error: 'Product title must be at least 3 characters.' };
  }
  if (!Number.isFinite(input.supplier_base_price) || input.supplier_base_price <= 0) {
    return { ok: false, error: 'Supplier base price must be greater than 0.' };
  }
  const duplicate = db.products.find(
    (p) =>
      p.title.toLowerCase() === title.toLowerCase() ||
      (link && p.source_product_link.toLowerCase() === link.toLowerCase())
  );
  if (duplicate) {
    return { ok: false, error: 'A product with the same title or source link already exists.' };
  }

  const category = normalizeCategory(input.category || 'Daily Essentials');
  const nextIndex = db.products.length + 101;
  const catCode = category.slice(0, 2).toUpperCase();
  const newProduct: StoredProduct = {
    id: `prod-${crypto.randomUUID().slice(0, 8)}`,
    sku: `HS-${catCode}-${nextIndex}`,
    title,
    description:
      input.description?.trim() ||
      `Verified ${category.toLowerCase()} essential curated for HomeShop members with instant app savings.`,
    category,
    image_url: input.image_url?.trim() || 'svg:box',
    supplier_base_price: Math.round(input.supplier_base_price),
    source_product_link: link || 'https://supplier.example.in/direct-catalog',
    stock_quantity: Math.max(0, Math.round(input.stock_quantity || 20)),
    markup_percent: db.settings.defaultMarkupPercent,
    app_discount_percent: Math.max(
      4,
      Math.min(8, Math.round(input.app_discount_percent ?? db.settings.defaultAppDiscountPercent))
    ),
    rating: 4.7,
    rating_count: 18,
    created_at: new Date().toISOString(),
  };

  db.products.unshift(newProduct);
  writeDb(db);
  return { ok: true, product: toAdminProduct(newProduct) };
}

export function syncBulkProducts(
  rows: Array<{
    title: string;
    category: string;
    image_url: string;
    supplier_base_price: number;
    product_link: string;
    stock_quantity: number;
  }>
): {
  addedCount: number;
  skippedDuplicates: number;
  invalidCount: number;
  products: AdminProduct[];
} {
  const db = readDb();
  let addedCount = 0;
  let skippedDuplicates = 0;
  let invalidCount = 0;

  for (const row of rows) {
    const title = String(row.title || '').trim();
    const link = String(row.product_link || '').trim();
    const basePrice = Number(row.supplier_base_price);
    const stock = Number(row.stock_quantity);

    if (!title || title.length < 2 || !Number.isFinite(basePrice) || basePrice <= 0) {
      invalidCount += 1;
      continue;
    }

    const exists = db.products.some(
      (p) =>
        p.title.toLowerCase() === title.toLowerCase() ||
        (link && p.source_product_link.toLowerCase() === link.toLowerCase())
    );
    if (exists) {
      skippedDuplicates += 1;
      continue;
    }

    const category = normalizeCategory(String(row.category || 'Daily Essentials'));
    const catCode = category.slice(0, 2).toUpperCase();
    const skuNum = db.products.length + 101 + addedCount;
    const discountOptions = [4, 5, 6, 7, 8];
    const pickedDiscount = discountOptions[skuNum % discountOptions.length];

    const newProduct: StoredProduct = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      sku: `HS-${catCode}-${skuNum}`,
      title,
      description: `Quality ${category.toLowerCase()} selection synced from verified wholesale feed with automatic app savings.`,
      category,
      image_url: String(row.image_url || '').trim() || 'svg:box',
      supplier_base_price: Math.round(basePrice),
      source_product_link: link || 'https://supplier.example.in/bulk-feed',
      stock_quantity: Number.isFinite(stock) && stock >= 0 ? Math.round(stock) : 25,
      markup_percent: db.settings.defaultMarkupPercent,
      app_discount_percent: pickedDiscount,
      rating: 4.6,
      rating_count: 24,
      created_at: new Date().toISOString(),
    };

    db.products.unshift(newProduct);
    addedCount += 1;
  }

  if (addedCount > 0) {
    writeDb(db);
  }

  return {
    addedCount,
    skippedDuplicates,
    invalidCount,
    products: db.products.map(toAdminProduct),
  };
}

export function updateAdminProduct(
  id: string,
  updates: { stock_quantity?: number; markup_percent?: number; app_discount_percent?: number }
): AdminProduct | null {
  const db = readDb();
  const idx = db.products.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  const target = db.products[idx];
  if (typeof updates.stock_quantity === 'number' && Number.isFinite(updates.stock_quantity)) {
    target.stock_quantity = Math.max(0, Math.round(updates.stock_quantity));
  }
  if (typeof updates.markup_percent === 'number' && Number.isFinite(updates.markup_percent)) {
    target.markup_percent = Math.max(1, Math.min(200, Math.round(updates.markup_percent)));
  }
  if (
    typeof updates.app_discount_percent === 'number' &&
    Number.isFinite(updates.app_discount_percent)
  ) {
    target.app_discount_percent = Math.max(4, Math.min(8, Math.round(updates.app_discount_percent)));
  }

  writeDb(db);
  return toAdminProduct(target);
}

export function deleteAdminProduct(id: string): boolean {
  const db = readDb();
  const next = db.products.filter((p) => p.id !== id);
  if (next.length === db.products.length) return false;
  db.products = next;
  writeDb(db);
  return true;
}

export function createCustomerOrder(input: {
  items: Array<{ product_id: string; quantity: number }>;
  customer_name: string;
  customer_mobile: string;
  customer_email: string;
  delivery_address: {
    line1: string;
    city: string;
    state: string;
    pincode: string;
  };
  payment_method: PaymentMethod;
}): { ok: boolean; order?: PublicOrder; error?: string } {
  const db = readDb();
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, error: 'Cart is empty.' };
  }
  if (!input.customer_name?.trim() || !input.customer_mobile?.trim()) {
    return { ok: false, error: 'Customer name and mobile number are required.' };
  }
  if (
    !input.delivery_address?.line1?.trim() ||
    !input.delivery_address?.city?.trim() ||
    !input.delivery_address?.pincode?.trim()
  ) {
    return { ok: false, error: 'Complete delivery address and pincode are required.' };
  }

  let subtotal_listing = 0;
  let total_payable = 0;
  let supplier_total_cost = 0;
  const orderItems: AdminOrder['items'] = [];

  for (const reqItem of input.items) {
    const qty = Math.max(1, Math.round(Number(reqItem.quantity) || 1));
    const product = db.products.find((p) => p.id === reqItem.product_id);
    if (!product) {
      return { ok: false, error: 'One or more products are no longer available.' };
    }
    if (product.stock_quantity < qty) {
      return {
        ok: false,
        error: `Only ${product.stock_quantity} units left for ${product.title}.`,
      };
    }
    const pricing = computeProductPricing(
      product.supplier_base_price,
      product.markup_percent,
      product.app_discount_percent
    );

    subtotal_listing += pricing.listing_price * qty;
    total_payable += pricing.final_price * qty;
    supplier_total_cost += product.supplier_base_price * qty;

    orderItems.push({
      product_id: product.id,
      sku: product.sku,
      title: product.title,
      category: product.category,
      image_url: product.image_url,
      quantity: qty,
      listing_price: pricing.listing_price,
      app_discount_percent: pricing.app_discount_percent,
      final_unit_price: pricing.final_price,
      supplier_base_price: product.supplier_base_price,
      source_product_link: product.source_product_link,
    });
  }

  // Deduct stock after validation passes
  for (const reqItem of input.items) {
    const qty = Math.max(1, Math.round(Number(reqItem.quantity) || 1));
    const product = db.products.find((p) => p.id === reqItem.product_id);
    if (product) {
      product.stock_quantity = Math.max(0, product.stock_quantity - qty);
    }
  }

  const total_discount = subtotal_listing - total_payable;
  const net_profit = total_payable - supplier_total_cost;
  const orderCodeSuffix = Math.floor(1000 + Math.random() * 9000);
  const now = new Date().toISOString();

  const newOrder: AdminOrder = {
    id: `ord-${crypto.randomUUID().slice(0, 8)}`,
    order_code: `HS-2026-${orderCodeSuffix}`,
    created_at: now,
    customer_name: input.customer_name.trim(),
    customer_mobile: input.customer_mobile.trim(),
    customer_email: input.customer_email?.trim() || '',
    delivery_address: {
      line1: input.delivery_address.line1.trim(),
      city: input.delivery_address.city.trim(),
      state: input.delivery_address.state?.trim() || 'India',
      pincode: input.delivery_address.pincode.trim(),
    },
    payment_method: input.payment_method === 'ONLINE_SANDBOX' ? 'ONLINE_SANDBOX' : 'COD',
    payment_status:
      input.payment_method === 'ONLINE_SANDBOX' ? 'Paid (Sandbox UPI/Card)' : 'Pending (COD)',
    subtotal_listing,
    total_discount,
    total_payable,
    supplier_total_cost,
    net_profit,
    status: 'Order Placed',
    status_history: [
      {
        stage: 'Order Placed',
        timestamp: now,
        note:
          input.payment_method === 'ONLINE_SANDBOX'
            ? 'Instant sandbox online payment verified.'
            : 'Order confirmed with Cash on Delivery.',
      },
    ],
    items: orderItems,
  };

  db.orders.unshift(newOrder);
  writeDb(db);
  return { ok: true, order: sanitizeOrderForCustomer(newOrder) };
}

export function listPublicOrders(): PublicOrder[] {
  const db = readDb();
  return db.orders.map(sanitizeOrderForCustomer);
}

export function listAdminOrders(): AdminOrder[] {
  const db = readDb();
  return db.orders;
}

export function updateOrderStatus(id: string, nextStage: OrderStage): AdminOrder | null {
  const db = readDb();
  const order = db.orders.find((o) => o.id === id);
  if (!order) return null;

  const notes: Record<OrderStage, string> = {
    'Order Placed': 'Customer order placed on HomeShop.',
    'Forwarded to Supplier': 'SKU & shipping details forwarded to wholesale supplier.',
    Shipped: 'Dispatched from supplier warehouse with tracking.',
    'Out for Delivery': 'Local courier partner is out for doorstep delivery.',
    Delivered: 'Package delivered to customer.',
  };

  order.status = nextStage;
  const alreadyRecorded = order.status_history.some((h) => h.stage === nextStage);
  if (!alreadyRecorded) {
    order.status_history.push({
      stage: nextStage,
      timestamp: new Date().toISOString(),
      note: notes[nextStage],
    });
  }

  writeDb(db);
  return order;
}

export function getAdminSettings(): AdminSettings {
  const db = readDb();
  return {
    maskedMobile: getMaskedAdminMobile(),
    defaultMarkupPercent: db.settings.defaultMarkupPercent,
    defaultAppDiscountPercent: db.settings.defaultAppDiscountPercent,
    payoutUpiMasked: db.settings.payoutUpiMasked,
    payoutBank: db.settings.payoutBank,
  };
}

export function updateAdminSettings(updates: {
  defaultMarkupPercent?: number;
  defaultAppDiscountPercent?: number;
  upiId?: string;
  bankAccount?: {
    accountHolderName: string;
    bankName: string;
    accountNumber: string;
    ifscCode: string;
  };
}): AdminSettings {
  const db = readDb();

  if (
    typeof updates.defaultMarkupPercent === 'number' &&
    Number.isFinite(updates.defaultMarkupPercent)
  ) {
    const newMarkup = Math.max(1, Math.min(200, Math.round(updates.defaultMarkupPercent)));
    db.settings.defaultMarkupPercent = newMarkup;
    // Apply updated default markup across catalog
    for (const p of db.products) {
      p.markup_percent = newMarkup;
    }
  }

  if (
    typeof updates.defaultAppDiscountPercent === 'number' &&
    Number.isFinite(updates.defaultAppDiscountPercent)
  ) {
    db.settings.defaultAppDiscountPercent = Math.max(
      4,
      Math.min(8, Math.round(updates.defaultAppDiscountPercent))
    );
  }

  if (typeof updates.upiId === 'string' && updates.upiId.includes('@')) {
    db.settings.payoutUpiMasked = maskUpiId(updates.upiId);
  }

  if (
    updates.bankAccount &&
    updates.bankAccount.accountHolderName.trim() &&
    updates.bankAccount.bankName.trim() &&
    updates.bankAccount.accountNumber.trim().length >= 8 &&
    updates.bankAccount.ifscCode.trim().length >= 8
  ) {
    db.settings.payoutBank = {
      accountHolderName: updates.bankAccount.accountHolderName.trim(),
      bankName: updates.bankAccount.bankName.trim(),
      maskedAccountNumber: maskAccountNumber(updates.bankAccount.accountNumber),
      ifscCode: updates.bankAccount.ifscCode.trim().toUpperCase(),
    };
  }

  writeDb(db);
  return getAdminSettings();
}
