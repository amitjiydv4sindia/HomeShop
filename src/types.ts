export const PRODUCT_CATEGORIES = [
  'All',
  'Electronics',
  'Home & Kitchen',
  'Fashion',
  'Daily Essentials',
  'Beauty',
] as const;

export type ProductCategory = Exclude<(typeof PRODUCT_CATEGORIES)[number], 'All'>;

export const ORDER_STAGES = [
  'Order Placed',
  'Forwarded to Supplier',
  'Shipped',
  'Out for Delivery',
  'Delivered',
] as const;

export type OrderStage = (typeof ORDER_STAGES)[number];

export type PaymentMethod = 'COD' | 'ONLINE_SANDBOX';

export interface PublicProduct {
  id: string;
  sku: string;
  title: string;
  description: string;
  category: ProductCategory;
  image_url: string;
  listing_price: number;
  mrp: number;
  app_discount_percent: number;
  final_price: number;
  stock_quantity: number;
  rating: number;
  rating_count: number;
  created_at: string;
}

export interface AdminProduct extends PublicProduct {
  supplier_base_price: number;
  source_product_link: string;
  markup_percent: number;
  net_profit_per_unit: number;
}

export interface CartItem {
  product: PublicProduct;
  quantity: number;
}

export interface OrderItemPublic {
  product_id: string;
  sku: string;
  title: string;
  category: ProductCategory;
  image_url: string;
  quantity: number;
  listing_price: number;
  app_discount_percent: number;
  final_unit_price: number;
}

export interface OrderItemAdmin extends OrderItemPublic {
  supplier_base_price: number;
  source_product_link: string;
}

export interface OrderStatusEvent {
  stage: OrderStage;
  timestamp: string;
  note: string;
}

export interface PublicOrder {
  id: string;
  order_code: string;
  created_at: string;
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
  payment_status: 'Pending (COD)' | 'Paid (Sandbox UPI/Card)';
  subtotal_listing: number;
  total_discount: number;
  total_payable: number;
  status: OrderStage;
  status_history: OrderStatusEvent[];
  items: OrderItemPublic[];
}

export interface AdminOrder extends Omit<PublicOrder, 'items'> {
  items: OrderItemAdmin[];
  supplier_total_cost: number;
  net_profit: number;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  mobile: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface BankAccountDetails {
  accountHolderName: string;
  bankName: string;
  maskedAccountNumber: string;
  ifscCode: string;
  verifiedAt: string;
}

export interface UpiDetails {
  maskedUpiId: string;
  verifiedAt: string;
}

export interface UserProfile {
  fullName: string;
  mobile: string;
  email: string;
  avatarDataUrl: string;
  addresses: SavedAddress[];
  bankAccount: BankAccountDetails | null;
  upiAccount: UpiDetails | null;
}

export interface AdminSettings {
  maskedMobile: string;
  defaultMarkupPercent: number;
  defaultAppDiscountPercent: number;
  payoutUpiMasked: string | null;
  payoutBank: {
    accountHolderName: string;
    bankName: string;
    maskedAccountNumber: string;
    ifscCode: string;
  } | null;
}

export interface StagedUploadRow {
  rowIndex: number;
  title: string;
  category: ProductCategory;
  image_url: string;
  supplier_base_price: number;
  product_link: string;
  stock_quantity: number;
  listing_price: number;
  final_price: number;
  net_profit: number;
  isDuplicate: boolean;
  error: string | null;
}
