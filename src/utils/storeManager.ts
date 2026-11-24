import { CartItem } from './pricing.ts';

export const STORE_MANAGER_EMAIL = 'yugkavar3014@gmail.com';

export type OrderStatus = 'received' | 'preparing' | 'out_for_delivery' | 'delivered';

export interface ManagerOrderView {
  id: string;
  customerName: string;
  mobile: string;
  orderType: 'delivery' | 'pickup';
  address?: string;
  specialInstructions?: string;
  items: CartItem[];
  itemsSummary?: string;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  finalTotal: number;
  promoCode?: string;
  paymentMethod?: 'cod' | 'upi';
  status: OrderStatus;
  createdAt: string;
  estimatedDeliveryMinutes: number;
}

export interface StoreUserIdentity {
  uid?: string | null;
  email?: string | null;
  emailVerified?: boolean | null;
}

/**
 * Verifies that the signed-in user is strictly the Store Manager (`yugkavar3014@gmail.com`)
 * with a verified email address. No other account is granted access.
 */
export function isAuthorizedStoreManager(user: StoreUserIdentity | null | undefined): boolean {
  if (!user || !user.email || user.emailVerified !== true) {
    return false;
  }
  return user.email.trim().toLowerCase() === STORE_MANAGER_EMAIL.toLowerCase();
}

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'received',
  'preparing',
  'out_for_delivery',
  'delivered',
];

export function getNextOrderStatus(current: OrderStatus): OrderStatus | null {
  const idx = ORDER_STATUS_SEQUENCE.indexOf(current);
  if (idx === -1 || idx >= ORDER_STATUS_SEQUENCE.length - 1) {
    return null;
  }
  return ORDER_STATUS_SEQUENCE[idx + 1];
}

export function getOrderStatusLabel(status: OrderStatus, orderType: 'delivery' | 'pickup' = 'delivery'): string {
  switch (status) {
    case 'received':
      return 'New Order (Received)';
    case 'preparing':
      return 'Preparing in Kitchen';
    case 'out_for_delivery':
      return orderType === 'pickup' ? 'Ready at Counter' : 'Out for Delivery';
    case 'delivered':
      return orderType === 'pickup' ? 'Picked Up' : 'Delivered';
  }
}

export function getNextActionLabel(status: OrderStatus, orderType: 'delivery' | 'pickup' = 'delivery'): string | null {
  switch (status) {
    case 'received':
      return 'Accept & Start Cooking';
    case 'preparing':
      return orderType === 'pickup' ? 'Mark Ready for Pickup' : 'Dispatch with Rider';
    case 'out_for_delivery':
      return orderType === 'pickup' ? 'Complete Pickup' : 'Mark Delivered';
    case 'delivered':
      return null;
  }
}

/**
 * Formats cart items into a compact, bounded string (<= 1000 chars) matching firebase-blueprint.json
 */
export function formatItemsSummary(items: CartItem[]): string {
  if (!items || items.length === 0) {
    return '1x Fresh Bites Order';
  }
  const summary = items
    .map((item) => {
      const addons =
        item.selectedAddons && item.selectedAddons.length > 0
          ? ` (+${item.selectedAddons.map((a) => a.name).join(', ')})`
          : '';
      return `${item.quantity}x ${item.name}${addons}`;
    })
    .join(' • ');

  return summary.slice(0, 1000);
}

export interface StoreAnalyticsSummary {
  totalOrders: number;
  newOrdersCount: number;
  preparingCount: number;
  outForDeliveryCount: number;
  completedCount: number;
  totalRevenue: number;
  deliveryOrdersCount: number;
  pickupOrdersCount: number;
}

export function calculateStoreAnalytics(orders: ManagerOrderView[]): StoreAnalyticsSummary {
  return orders.reduce<StoreAnalyticsSummary>(
    (acc, order) => {
      acc.totalOrders += 1;
      acc.totalRevenue += Number(order.finalTotal) || 0;

      if (order.orderType === 'pickup') {
        acc.pickupOrdersCount += 1;
      } else {
        acc.deliveryOrdersCount += 1;
      }

      if (order.status === 'received') acc.newOrdersCount += 1;
      else if (order.status === 'preparing') acc.preparingCount += 1;
      else if (order.status === 'out_for_delivery') acc.outForDeliveryCount += 1;
      else if (order.status === 'delivered') acc.completedCount += 1;

      return acc;
    },
    {
      totalOrders: 0,
      newOrdersCount: 0,
      preparingCount: 0,
      outForDeliveryCount: 0,
      completedCount: 0,
      totalRevenue: 0,
      deliveryOrdersCount: 0,
      pickupOrdersCount: 0,
    }
  );
}

/**
 * Builds a pre-formatted WhatsApp Order Ticket link for the store counter or customer notification.
 */
export function buildWhatsAppOrderTicketUrl(
  order: ManagerOrderView,
  targetPhone = '919879840008'
): string {
  const cleanPhone = targetPhone.replace(/\D/g, '');
  const itemLines =
    order.items && order.items.length > 0
      ? order.items
          .map((i) => `• ${i.quantity}x ${i.name} (₹${i.price * i.quantity})`)
          .join('\n')
      : `• ${order.itemsSummary || 'Fresh Bites Order'}`;

  const fulfillmentLine =
    order.orderType === 'delivery'
      ? `🚲 *Type:* Doorstep Delivery\n📍 *Address:* ${order.address || 'Ahmedabad'}`
      : `🏪 *Type:* Store Self-Pickup (CG Road Counter)`;

  const notesLine = order.specialInstructions
    ? `\n📝 *Kitchen Note:* ${order.specialInstructions}`
    : '';

  const message = [
    `🍔 *FRESH BITES — ORDER TICKET #${order.id}*`,
    `👤 *Customer:* ${order.customerName} (+91 ${order.mobile})`,
    fulfillmentLine + notesLine,
    ``,
    `*ORDERED ITEMS:*`,
    itemLines,
    ``,
    `💰 *Total Payable:* ₹${order.finalTotal} (${(order.paymentMethod || 'cod').toUpperCase()})`,
    `📌 *Current Status:* ${getOrderStatusLabel(order.status, order.orderType)}`,
  ].join('\n');

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export interface PrintableOrderReceipt {
  shopTitle: string;
  shopSubtitle: string;
  shopPhone: string;
  orderId: string;
  formattedTimestamp: string;
  fulfillmentBadge: string;
  paymentMethodBadge: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  specialInstructions: string;
  lineItems: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    addonsText?: string;
  }>;
  fallbackItemsSummary?: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  finalTotal: number;
  statusLabel: string;
}

/**
 * Generates a structured kitchen & customer thermal receipt model for printing a single order.
 */
export function formatPrintableOrderReceipt(order: ManagerOrderView): PrintableOrderReceipt {
  const lineItems = (order.items || []).map((item) => {
    const addonsTotal = item.selectedAddons?.reduce((s, a) => s + a.price, 0) || 0;
    const unitPrice = item.price + addonsTotal;
    return {
      name: item.name,
      quantity: item.quantity,
      unitPrice,
      lineTotal: unitPrice * item.quantity,
      addonsText:
        item.selectedAddons && item.selectedAddons.length > 0
          ? item.selectedAddons.map((a) => a.name).join(', ')
          : undefined,
    };
  });

  const dateObj = new Date(order.createdAt);
  const formattedTimestamp = Number.isNaN(dateObj.getTime())
    ? order.createdAt
    : dateObj.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

  return {
    shopTitle: 'FRESH BITES — AHMEDABAD',
    shopSubtitle: 'CG Road & SG Highway, Ahmedabad - 380009',
    shopPhone: '+91 9879840008',
    orderId: `#${order.id}`,
    formattedTimestamp,
    fulfillmentBadge: order.orderType === 'pickup' ? 'STORE SELF-PICKUP' : 'DOORSTEP DELIVERY',
    paymentMethodBadge: (order.paymentMethod || 'cod').toUpperCase(),
    customerName: order.customerName,
    customerPhone: `+91 ${order.mobile}`,
    deliveryAddress:
      order.orderType === 'pickup'
        ? 'Self Pickup at CG Road Counter'
        : order.address || 'Ahmedabad',
    specialInstructions: order.specialInstructions || '',
    lineItems,
    fallbackItemsSummary: lineItems.length === 0 ? order.itemsSummary || 'Fresh Bites Order' : undefined,
    subtotal: order.subtotal,
    discount: order.discount || 0,
    deliveryFee: order.deliveryFee || 0,
    finalTotal: order.finalTotal,
    statusLabel: getOrderStatusLabel(order.status, order.orderType),
  };
}

export type RingtonePresetId = 'urgent_kitchen' | 'classic_chime' | 'siren_alert';

export interface RingtonePresetOption {
  id: RingtonePresetId;
  label: string;
  description: string;
}

export const RINGTONE_PRESETS: RingtonePresetOption[] = [
  {
    id: 'urgent_kitchen',
    label: 'Loud Kitchen Bell (Default)',
    description: 'Clear 4-note harmonic restaurant order dispatch chime',
  },
  {
    id: 'classic_chime',
    label: 'Classic Counter Ding-Dong',
    description: 'Warm dual-tone service counter bell',
  },
  {
    id: 'siren_alert',
    label: 'High-Volume Rush Hour Alert',
    description: 'High-penetration rapid kitchen alert for noisy counters',
  },
];

export interface IncomingOrderRingState {
  newlyArrivedOrders: ManagerOrderView[];
  unacknowledgedReceivedOrders: ManagerOrderView[];
  shouldRing: boolean;
}

/**
 * Pure function that compares current orders against previously seen order IDs
 * and manager-acknowledged (silenced) order IDs to determine whether the
 * Store Manager kitchen ringtone should actively ring.
 */
export function detectNewIncomingOrders(
  orders: ManagerOrderView[],
  knownOrderIds: ReadonlySet<string>,
  acknowledgedOrderIds: ReadonlySet<string>
): IncomingOrderRingState {
  const newlyArrivedOrders: ManagerOrderView[] = [];
  const unacknowledgedReceivedOrders: ManagerOrderView[] = [];

  for (const order of orders) {
    if (order.status === 'received') {
      if (!knownOrderIds.has(order.id)) {
        newlyArrivedOrders.push(order);
      }
      if (!acknowledgedOrderIds.has(order.id)) {
        unacknowledgedReceivedOrders.push(order);
      }
    }
  }

  return {
    newlyArrivedOrders,
    unacknowledgedReceivedOrders,
    shouldRing: unacknowledgedReceivedOrders.length > 0,
  };
}

export type ManagerViewMode = 'cards' | 'table';

/**
 * Toggles a single order ID in the bulk selection list.
 */
export function toggleBulkOrderSelection(
  selectedIds: readonly string[],
  orderId: string
): string[] {
  if (selectedIds.includes(orderId)) {
    return selectedIds.filter((id) => id !== orderId);
  }
  return [...selectedIds, orderId];
}

/**
 * Toggles selection of all currently visible orders for bulk management.
 */
export function toggleSelectAllVisibleOrders(
  selectedIds: readonly string[],
  visibleOrders: readonly ManagerOrderView[]
): string[] {
  const visibleIds = visibleOrders.map((o) => o.id);
  if (visibleIds.length === 0) return [...selectedIds];

  const allSelected = visibleIds.every((id) => selectedIds.includes(id));
  if (allSelected) {
    const visibleSet = new Set(visibleIds);
    return selectedIds.filter((id) => !visibleSet.has(id));
  }

  return Array.from(new Set([...selectedIds, ...visibleIds]));
}

export interface ManagerTableRowView {
  id: string;
  timeLabel: string;
  customerName: string;
  mobile: string;
  orderType: 'delivery' | 'pickup';
  orderTypeLabel: string;
  locationSummary: string;
  specialInstructions: string;
  itemsText: string;
  totalItemCount: number;
  finalTotal: number;
  paymentMethod: string;
  status: OrderStatus;
  statusLabel: string;
  nextStatus: OrderStatus | null;
  nextActionLabel: string | null;
}

/**
 * Formats an order into a concise, scannable row structure for the Store Manager Table View.
 */
export function formatManagerTableRow(order: ManagerOrderView): ManagerTableRowView {
  const d = new Date(order.createdAt);
  const timeLabel = Number.isNaN(d.getTime())
    ? order.createdAt
    : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const totalItemCount =
    order.items && order.items.length > 0
      ? order.items.reduce((sum, i) => sum + i.quantity, 0)
      : 1;

  const itemsText =
    order.items && order.items.length > 0
      ? formatItemsSummary(order.items)
      : order.itemsSummary || 'Fresh Bites Order';

  return {
    id: order.id,
    timeLabel,
    customerName: order.customerName,
    mobile: order.mobile,
    orderType: order.orderType,
    orderTypeLabel: order.orderType === 'pickup' ? 'Self Pickup' : 'Delivery',
    locationSummary:
      order.orderType === 'pickup'
        ? 'CG Road Counter Pickup'
        : order.address || 'Ahmedabad',
    specialInstructions: order.specialInstructions || '',
    itemsText,
    totalItemCount,
    finalTotal: order.finalTotal,
    paymentMethod: (order.paymentMethod || 'cod').toUpperCase(),
    status: order.status,
    statusLabel: getOrderStatusLabel(order.status, order.orderType),
    nextStatus: getNextOrderStatus(order.status),
    nextActionLabel: getNextActionLabel(order.status, order.orderType),
  };
}

/**
 * Generates a collision-free Order ID even when 100-200+ customers place orders
 * at the exact same millisecond. Combines a monotonic sequence counter with a
 * random suffix and verifies uniqueness against `existingIds`.
 */
export function generateCollisionFreeOrderId(
  existingIds: ReadonlySet<string>,
  sequenceCounter: number
): string {
  const normalizedSeq = ((Math.abs(Math.floor(sequenceCounter)) % 90000) + 10000);
  const baseCandidate = `FB-${normalizedSeq}`;
  if (!existingIds.has(baseCandidate)) {
    return baseCandidate;
  }

  for (let attempt = 0; attempt < 50; attempt++) {
    const suffix = Math.floor(10 + Math.random() * 90);
    const candidate = `FB-${normalizedSeq}${suffix}`;
    if (!existingIds.has(candidate)) {
      return candidate;
    }
  }

  return `FB-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
}

/**
 * Sanitizes and bounds incoming order items so malformed payloads, negative prices,
 * or extreme item quantities cannot crash pricing or exhaust server memory.
 */
export function sanitizeOrderItemsPayload(rawItems: unknown, maxDistinctItems = 50): CartItem[] {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return [];
  }

  const sanitized: CartItem[] = [];
  for (const raw of rawItems.slice(0, maxDistinctItems)) {
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as Record<string, unknown>;
    const id = String(rec.id || '').trim().slice(0, 80);
    const name = String(rec.name || '').trim().slice(0, 120);
    const price = Number(rec.price);
    const quantity = Math.min(99, Math.max(1, Math.floor(Number(rec.quantity) || 0)));

    if (!id || !name || !Number.isFinite(price) || price < 0 || quantity < 1) {
      continue;
    }

    const addonsRaw = Array.isArray(rec.selectedAddons) ? rec.selectedAddons : undefined;
    const selectedAddons = addonsRaw
      ? addonsRaw
          .slice(0, 10)
          .map((a: unknown) => {
            if (!a || typeof a !== 'object') return null;
            const addonObj = a as Record<string, unknown>;
            const addonName = String(addonObj.name || '').trim().slice(0, 80);
            const addonPrice = Number(addonObj.price);
            if (!addonName || !Number.isFinite(addonPrice) || addonPrice < 0) return null;
            return { name: addonName, price: Math.round(addonPrice) };
          })
          .filter((a): a is { name: string; price: number } => a !== null)
      : undefined;

    sanitized.push({
      id,
      name,
      price: Math.round(price),
      quantity,
      variant: rec.variant ? String(rec.variant).trim().slice(0, 60) : undefined,
      selectedAddons: selectedAddons && selectedAddons.length > 0 ? selectedAddons : undefined,
    });
  }

  return sanitized;
}

export interface PaginatedOrderSlice<T> {
  pagedItems: T[];
  totalItems: number;
  totalPages: number;
  safePage: number;
  startIndex: number;
  endIndex: number;
}

/**
 * Slices a large list of orders (e.g. 100-200 peak-hour orders) into a bounded page
 * so the Store Manager DOM remains fast and responsive.
 */
export function paginateOrders<T>(
  items: readonly T[],
  page: number,
  pageSize: number
): PaginatedOrderSlice<T> {
  const totalItems = items.length;
  const effectivePageSize = pageSize <= 0 ? Math.max(1, totalItems) : Math.max(1, Math.floor(pageSize));
  const totalPages = Math.max(1, Math.ceil(totalItems / effectivePageSize));
  const safePage = Math.min(totalPages, Math.max(1, Math.floor(page) || 1));
  const startIndex = totalItems === 0 ? 0 : (safePage - 1) * effectivePageSize;
  const endIndex = Math.min(totalItems, startIndex + effectivePageSize);

  return {
    pagedItems: items.slice(startIndex, endIndex),
    totalItems,
    totalPages,
    safePage,
    startIndex,
    endIndex,
  };
}
