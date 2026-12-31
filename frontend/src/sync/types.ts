/* ------------------------------------------------------------------
 * The restaurant's data as the server keeps it. Craving Point POS clients
 * read and write the same data, so field names and
 * values here must stay as they are. Unknown fields are always kept.
 * ------------------------------------------------------------------ */

interface Extra {
  [key: string]: unknown;
}

export interface ServerVariant extends Extra {
  /** veg, egg, chicken or regular. */
  key: string;
  label?: string;
  diet?: string;
  half?: number | null;
  full?: number | null;
  /** One size only: then half and full are empty. */
  price?: number | null;
  acHalf?: number | null;
  acFull?: number | null;
  acPrice?: number | null;
  halfLabel?: string;
  fullLabel?: string;
}

export interface ServerDish extends Extra {
  id: string;
  name: string;
  category: string;
  description?: string;
  addOns?: { id: string; name: string; price: number }[];
  diet?: string;
  price?: number;
  acPrice?: number;
  prices?: { half?: number | null; full?: number | null } | null;
  variants?: ServerVariant[];
  available?: boolean;
  menuRev?: number;
  styles?: boolean;
  hideVariantSelector?: boolean;
  priceTitle?: boolean;
  image?: string;
  favorite?: boolean;
  shortCode?: string;
  /** Dine-in, Delivery, Takeaway. */
  channels?: string[];
  taxExempt?: boolean;
  billName?: string;
}

export interface ServerLine extends Extra {
  menuItemId?: string;
  name?: string;
  billName?: string;
  variant?: string;
  variantLabel?: string;
  diet?: string;
  size?: string;
  sizeLabel?: string;
  addOns?: { id: string; name: string; price: number }[];
  style?: string;
  styleLabel?: string;
  price?: number;
  quantity?: number;
  qty?: number;
  taxExempt?: boolean;
}

export interface Charge extends Extra {
  label?: string;
  amount: number;
  /** 'ac' for the AC charge. */
  kind?: string;
}

export interface PaymentPart extends Extra {
  amount: number;
  method: string;
  change?: number;
  createdAt?: string;
}

export interface ServerOrder extends Extra {
  id: string;
  no?: number;
  /** Random id, so two devices that use the same number offline keep both orders. */
  uid?: string;
  type?: string;
  /** Kitchen status. `posStatus` (active, closed, cancelled) is the one the counter uses. */
  status?: string;
  posStatus?: string;
  paid?: boolean;
  payment?: string;
  paymentMethod?: string;
  paymentParts?: PaymentPart[];
  amountPaid?: number;
  change?: number;
  table?: string;
  tableNo?: number | null;
  seat?: number | null;
  customer?: string;
  customerPhone?: string;
  address?: string;
  items?: ServerLine[];
  subtotal?: number;
  discount?: number;
  discountType?: string;
  taxRate?: number;
  taxAmount?: number;
  costOfGoods?: number;
  recipeCostComplete?: boolean;
  total?: number;
  acCharge?: { type: 'percent' | 'amount'; value: number };
  extraCharges?: Charge[];
  createdAt?: string;
  time?: string;
  closedAt?: string | null;
  /** Paid, but not handed over yet. */
  paidOpen?: boolean;
  /** Handed over or billed, but the money is still due. */
  unpaidClosed?: boolean;
  /** Marked "Not paid" at checkout and still waiting. */
  payLater?: boolean;
  source?: string;
}

export interface ServerCashMove extends Extra {
  id: string;
  kind: 'topup' | 'withdrawal';
  amount: number;
  note?: string;
  date?: string;
  createdAt?: string;
}

export interface ServerExpense extends Extra {
  id: string;
  amount: number;
  description?: string;
  note?: string;
  category?: string;
  paymentMethod?: string;
  date?: string;
  createdAt?: string;
}

export interface ServerTableSetup {
  nonAc?: number;
  ac?: number;
  acChargeType?: 'percent' | 'amount';
  acChargeValue?: number;
}

export interface ServerBillSettings extends Extra {
  format?: import('../print/billFormat').BillFormat;
  /** Delivery and packaging charges (Admin → Charges). */
  charges?: import('../print/printSettings').BillCharges;
  /** Printing on or off, delivery copy and kitchen tickets (Admin → Printing). */
  printing?: import('../print/printSettings').PrintSettings;
  shopName?: string;
  shopSub?: string;
  billTitle?: string;
  /** Holds the GST number. */
  billSubtitle?: string;
  footer?: string;
  addressLine?: string;
  phone?: string;
}

export interface Bucket {
  orders: number;
  amount: number;
}

/** One finished day the server has folded into totals. Its orders are no longer stored one by one. */
export interface DaySummary {
  /** v2 totals contain only the individual orders already archived. */
  archiveVersion?: number;
  date: string;
  dinein: Bucket;
  takeaway: Bucket;
  delivery: Bucket;
  total: Bucket;
  paid: Bucket;
  notPaid: Bucket;
  cancelled: Bucket;
  payments?: Record<string, number>;
  items?: Record<string, number>;
}

export interface PosData extends Extra {
  menu: ServerDish[];
  inventory: Extra[];
  orders: ServerOrder[];
  expenses: ServerExpense[];
  cashMovements?: ServerCashMove[];
  nextOrderNo?: number;
  tableSetup?: ServerTableSetup;
  billSettings?: ServerBillSettings;
  dailySummaries?: Record<string, DaySummary>;
  /** First day (YYYY-MM-DD) whose orders are still stored one by one. */
  archivedBefore?: string;
  _rev?: number;
}

export interface AppLockStatus { enabled: boolean; temporary: boolean; version: number; }

export interface Profile extends Extra {
  appLock?: AppLockStatus;
  name?: string;
  role?: 'restaurant_admin' | 'restaurant_staff' | 'platform_admin';
  permissions?: string[];
  features?: Record<string, boolean>;
  upiId?: string;
  upiName?: string;
  subscription?: {
    plan: string;
    daysLeft?: number;
    locked?: boolean;
    contact?: string;
  };
  backupHealth?: { ok: boolean; message?: string };
}

/** What the server had when this device last synced: the revision and a fingerprint of every item. */
export interface SyncBase {
  rev: number;
  items: Record<string, Record<string, string>>;
}

/** The copy kept on this device. */
export interface SavedCopy {
  data: PosData;
  profile: Profile;
  /** The authenticated account that produced the copy. */
  account?: string;
  savedAt?: number;
  /** True while changes here have not reached the server. */
  pendingSync: boolean;
  syncBase: SyncBase | null;
}
