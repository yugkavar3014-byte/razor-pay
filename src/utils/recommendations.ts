import { CartItem } from './pricing.ts';

export interface RecommendationItem {
  id: string;
  name: string;
  chipLabel: string;
  price: number;
  image: string;
  reason: string;
  category: 'Addons' | 'Beverages' | 'Snacks';
  isPrimaryChip?: boolean;
  triggeredBy?: string;
}

const RECOMMENDATION_CATALOG: Record<string, Omit<RecommendationItem, 'reason' | 'isPrimaryChip' | 'triggeredBy'>> = {
  'cheese-dip': {
    id: 'cheese-dip',
    name: 'Creamy Cheese Dip',
    chipLabel: 'Add Cheese Dip',
    price: 30,
    category: 'Addons',
    image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=400&q=80',
  },
  coke: {
    id: 'coke',
    name: 'Coke',
    chipLabel: 'Add Coke',
    price: 40,
    category: 'Beverages',
    image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=400&q=80',
  },
  'fresh-lime-soda': {
    id: 'fresh-lime-soda',
    name: 'Fresh Lime Soda',
    chipLabel: 'Add Fresh Lime Soda',
    price: 40,
    category: 'Beverages',
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=400&q=80',
  },
  mojito: {
    id: 'mojito',
    name: 'Virgin Mint Mojito',
    chipLabel: 'Add Mint Mojito',
    price: 50,
    category: 'Beverages',
    image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=400&q=80',
  },
  chai: {
    id: 'chai',
    name: 'Masala Chai',
    chipLabel: 'Add Masala Chai',
    price: 20,
    category: 'Beverages',
    image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=400&q=80',
  },
};

function isItemInCart(cart: CartItem[], targetId: string): boolean {
  return cart.some((item) => {
    const idLower = item.id.toLowerCase();
    const nameLower = item.name.toLowerCase();
    if (idLower === targetId || idLower.startsWith(`${targetId}-`)) {
      return true;
    }
    if (targetId === 'cheese-dip') {
      if (nameLower.includes('cheese dip')) return true;
      if (item.selectedAddons?.some((a) => a.name.toLowerCase().includes('cheese dip'))) {
        return true;
      }
    }
    if (targetId === 'coke' && (nameLower.includes('coke') || nameLower.includes('coca-cola'))) {
      return true;
    }
    if (targetId === 'fresh-lime-soda' && nameLower.includes('fresh lime soda')) {
      return true;
    }
    if (targetId === 'mojito' && nameLower.includes('mojito')) {
      return true;
    }
    if (targetId === 'chai' && nameLower.includes('chai')) {
      return true;
    }
    return false;
  });
}

/**
 * Computes contextual 'Frequently Bought Together' recommendations based on current cart items.
 * - Nachos -> 'Add Cheese Dip' recommendation chip
 * - Burgers or Pizzas -> 'Coke' and 'Fresh Lime Soda' beverage suggestions with direct Add buttons
 * - Snacks (Samosa/Puff) -> 'Masala Chai' and 'Creamy Cheese Dip'
 */
export function getFrequentlyBoughtTogether(cart: CartItem[]): RecommendationItem[] {
  if (!cart || cart.length === 0) {
    return [];
  }

  const hasNachos = cart.some(
    (item) =>
      item.id.toLowerCase().includes('nachos') ||
      item.name.toLowerCase().includes('nachos')
  );

  const hasBurgerOrPizza = cart.some((item) => {
    const id = item.id.toLowerCase();
    const name = item.name.toLowerCase();
    return (
      id.includes('burger') ||
      id.includes('pizza') ||
      name.includes('burger') ||
      name.includes('pizza')
    );
  });

  const hasIndianSnacks = cart.some((item) => {
    const id = item.id.toLowerCase();
    const name = item.name.toLowerCase();
    return (
      id.includes('samosa') ||
      id.includes('puff') ||
      name.includes('samosa') ||
      name.includes('puff')
    );
  });

  const results: RecommendationItem[] = [];
  const addedIds = new Set<string>();

  const pushRec = (
    key: keyof typeof RECOMMENDATION_CATALOG,
    reason: string,
    isPrimaryChip: boolean,
    triggeredBy?: string
  ) => {
    if (addedIds.has(key) || isItemInCart(cart, key)) {
      return;
    }
    const base = RECOMMENDATION_CATALOG[key];
    if (base) {
      addedIds.add(key);
      results.push({
        ...base,
        reason,
        isPrimaryChip,
        triggeredBy,
      });
    }
  };

  // 1. Nachos -> 'Add Cheese Dip' recommendation chip
  if (hasNachos) {
    pushRec(
      'cheese-dip',
      'Best paired with Loaded Nachos',
      true,
      'Nachos'
    );
  }

  // 2. Burgers or Pizzas -> Suggest beverages like 'Coke' or 'Fresh Lime Soda'
  if (hasBurgerOrPizza) {
    pushRec(
      'coke',
      'Refreshing beverage with Burgers & Pizzas',
      true,
      'Burgers & Pizzas'
    );
    pushRec(
      'fresh-lime-soda',
      'Zesty cooler with Burgers & Pizzas',
      true,
      'Burgers & Pizzas'
    );
    pushRec(
      'mojito',
      'Popular drink pairing',
      false,
      'Burgers & Pizzas'
    );
  }

  // 3. Indian Snacks -> Suggest Masala Chai & Cheese Dip
  if (hasIndianSnacks) {
    pushRec(
      'chai',
      'Classic combo with Samosa & Puff',
      true,
      'Snacks'
    );
    pushRec(
      'cheese-dip',
      'Creamy dip for crispy snacks',
      false,
      'Snacks'
    );
  }

  // 4. Fallback recommendations so CartDrawer always has great pairings
  if (results.length < 3) {
    pushRec('cheese-dip', 'Rich warm cheese sauce dip', false);
    pushRec('coke', 'Chilled refreshing soda', false);
    pushRec('fresh-lime-soda', 'Sparkling sweet & salted lime soda', false);
    pushRec('mojito', 'Muddled mint & lime cooler', false);
  }

  return results.slice(0, 3);
}
