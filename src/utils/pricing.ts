export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  variant?: string;
  selectedAddons?: { name: string; price: number }[];
}

export const FREE_DELIVERY_THRESHOLD = 200;
export const STANDARD_DELIVERY_FEE = 35;

export interface PriceBreakdown {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  finalTotal: number;
  freeDeliveryRemaining: number;
  isFreeDelivery: boolean;
}

/**
 * Calculates item total including any selected addons
 */
export function calculateItemTotal(item: CartItem): number {
  const addonsTotal = item.selectedAddons?.reduce((sum, a) => sum + a.price, 0) || 0;
  return (item.price + addonsTotal) * item.quantity;
}

/**
 * Calculates complete order pricing breakdown
 */
export function calculateOrderBreakdown(
  items: CartItem[],
  promoCode?: string,
  orderType: 'delivery' | 'pickup' = 'delivery'
): PriceBreakdown {
  const subtotal = items.reduce((sum, item) => sum + calculateItemTotal(item), 0);

  // Delivery fee logic:
  // If pickup: 0
  // If subtotal >= 200: 0 (Free Delivery)
  // Else: 35
  let deliveryFee = 0;
  if (orderType === 'delivery' && subtotal > 0) {
    deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  }

  // Promo code calculation
  let discount = 0;
  if (promoCode) {
    const cleanCode = promoCode.trim().toUpperCase();
    if (cleanCode === 'FRESH10') {
      discount = Math.round(subtotal * 0.1); // 10% off
    } else if (cleanCode === 'WELCOME50' && subtotal >= 200) {
      discount = 50; // flat 50 off on orders >= 200
    } else if (cleanCode === 'DELIGHT20' && subtotal >= 300) {
      discount = Math.round(subtotal * 0.2); // 20% off
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const finalTotal = subtotal > 0 ? discountedSubtotal + deliveryFee : 0;
  const freeDeliveryRemaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const isFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;

  return {
    subtotal,
    deliveryFee,
    discount,
    finalTotal,
    freeDeliveryRemaining,
    isFreeDelivery,
  };
}
