export type Role = "customer" | "admin" | "super_admin";

export type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  address: string | null;
  landmark: string | null;
  pincode: string | null;
  role: Role;
  wallet_balance?: number;
  credit_limit?: number;
};

export type WalletTxn = {
  id: number;
  customer_id: string;
  amount: number;
  balance_after: number;
  kind: "topup" | "order" | "refund" | "payment" | "adjust";
  note: string | null;
  order_id: string | null;
  created_at: string;
};

export type WalletTopup = {
  id: string;
  customer_id: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
  upi_ref: string | null;
  created_at: string;
  profiles?: { full_name: string | null; phone: string | null } | null;
};

export type Settings = {
  id: number;
  shop_name: string;
  shop_phone: string | null;
  shop_address: string | null;
  upi_id: string | null;
  delivery_fee: number;
  free_delivery_above: number | null;
  min_order: number;
  cod_limit: number | null;
  is_open: boolean;
  announcement: string | null;
};

export type Category = {
  id: string;
  name: string;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
};

export type Product = {
  id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  unit: string;
  price: number;
  mrp: number | null;
  stock_qty: number;
  low_stock_at: number;
  image_url: string | null;
  is_active: boolean;
  sku: string | null;
  barcode: string | null;
  cost_price: number | null;
  subcategory?: string | null;
  updated_at?: string;
};

export type StockReason = "opening" | "sale" | "cancel" | "edit" | "purchase" | "return" | "damage" | "expired" | "own_use" | "count" | "correction";

export type StockMovement = {
  id: number;
  product_id: string;
  change: number;
  stock_after: number;
  reason: StockReason;
  note: string | null;
  order_id: string | null;
  created_at: string;
  products?: { name: string; unit: string } | null;
  orders?: { order_no: number } | null;
};

export type Offer = {
  id: string;
  title: string;
  description: string | null;
  code: string | null;
  discount_type: "flat" | "percent";
  discount_value: number;
  min_order: number;
  max_discount: number | null;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  show_banner: boolean;
};

export const ORDER_STATUSES = [
  "pending_payment",
  "placed",
  "accepted",
  "packed",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** upi = paid to the shop's own UPI ID, cod = pay on delivery, online = Razorpay, wallet = shop wallet / khata */
export type PaymentMode = "upi" | "cod" | "online" | "wallet";

export type PaymentStatus = "unpaid" | "paid" | "refund_due" | "refunded";

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  name: string;
  unit: string;
  price: number;
  qty: number;
  line_total: number;
  cost_price?: number | null;
};

export type Order = {
  id: string;
  order_no: number;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  address: string;
  landmark: string | null;
  pincode: string | null;
  note: string | null;
  status: OrderStatus;
  payment_mode: PaymentMode;
  payment_status: PaymentStatus;
  payment_method: string | null;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  offer_code: string | null;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  delivery_person: string | null;
  cancel_reason: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
};
