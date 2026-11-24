export interface AddonOption {
  id: string;
  name: string;
  price: number;
}

export interface ProductItem {
  id: string;
  name: string;
  category: 'Snacks' | 'Momos' | 'Pizza' | 'Burgers' | 'Mexican' | 'Pasta' | 'Beverages';
  price: number;
  description: string;
  image: string;
  isPopular?: boolean;
  isVeg: boolean;
  spiceLevel?: 'Mild' | 'Medium' | 'Spicy';
  portion?: string;
  prepTime?: string;
  pairingIds?: string[];
  customizations?: AddonOption[];
  variants?: {
    size: 'Small' | 'Medium' | 'Large';
    price: number;
    description: string;
  }[];
}

export const PRODUCTS: ProductItem[] = [
  {
    id: 'samosa',
    name: 'Samosa',
    category: 'Snacks',
    price: 60,
    portion: 'Per plate (2 pcs)',
    description: 'Crispy, golden, delicious Indian samosas stuffed with spiced potatoes & peas, served with sweet tamarind and spicy mint chutney.',
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
    isPopular: true,
    isVeg: true,
    spiceLevel: 'Medium',
    prepTime: '8-10 mins',
    pairingIds: ['chai', 'cheese-dip'],
    customizations: [
      { id: 'extra-chutney', name: 'Extra Mint Chutney', price: 15 },
      { id: 'cheese-dip-addon', name: 'Creamy Cheese Dip', price: 30 },
    ],
  },
  {
    id: 'puff',
    name: 'Puff',
    category: 'Snacks',
    price: 30,
    portion: '1 piece',
    description: 'Freshly baked, crispy, flaky multi-layered vegetable puff pastry filled with hot spiced vegetable filling.',
    image: 'https://images.unsplash.com/photo-1608198093002-ad4e005484ec?auto=format&fit=crop&w=800&q=80',
    isPopular: false,
    isVeg: true,
    spiceLevel: 'Medium',
    prepTime: '5-8 mins',
    pairingIds: ['chai', 'coke'],
    customizations: [
      { id: 'extra-cheese', name: 'Add Melted Cheese', price: 20 },
      { id: 'extra-sauce', name: 'Tomato Ketchup Dip', price: 10 },
    ],
  },
  {
    id: 'momos',
    name: 'Momos',
    category: 'Momos',
    price: 50,
    portion: '6 pieces',
    description: 'Delicious, freshly prepared steamed vegetable momos served with signature fiery red garlic-chilli chutney.',
    image: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=800&q=80',
    isPopular: true,
    isVeg: true,
    spiceLevel: 'Spicy',
    prepTime: '10-12 mins',
    pairingIds: ['mojito', 'coke'],
    customizations: [
      { id: 'extra-momo-sauce', name: 'Extra Fiery Chutney', price: 15 },
      { id: 'mayo-dip', name: 'Creamy Garlic Mayo', price: 20 },
    ],
  },
  {
    id: 'small-pizza',
    name: 'Small Pizza',
    category: 'Pizza',
    price: 60,
    portion: '6 inches (4 slices)',
    description: 'Personal 6-inch freshly baked pizza smothered with flavorful tomato-herb sauce, molten mozzarella, and Italian seasonings.',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80',
    isPopular: false,
    isVeg: true,
    spiceLevel: 'Mild',
    prepTime: '12-15 mins',
    pairingIds: ['coke', 'mojito'],
    customizations: [
      { id: 'extra-cheese', name: 'Extra Mozzarella', price: 25 },
      { id: 'jalapenos', name: 'Spicy Jalapeños', price: 15 },
    ],
  },
  {
    id: 'medium-pizza',
    name: 'Medium Pizza',
    category: 'Pizza',
    price: 100,
    portion: '8 inches (6 slices)',
    description: 'Freshly hand-stretched 8-inch pizza generously layered with crisp bell peppers, red onions, melted cheese, and aromatic oregano.',
    image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80',
    isPopular: true,
    isVeg: true,
    spiceLevel: 'Mild',
    prepTime: '15-18 mins',
    pairingIds: ['mojito', 'coke'],
    customizations: [
      { id: 'extra-cheese', name: 'Extra Mozzarella', price: 25 },
      { id: 'black-olives', name: 'Black Olives', price: 20 },
    ],
  },
  {
    id: 'large-pizza',
    name: 'Large Pizza',
    category: 'Pizza',
    price: 120,
    portion: '10 inches (8 slices)',
    description: 'Supreme 10-inch crowd-pleasing pizza loaded with double mozzarella, farmhouse vegetables, sweet corn, and rich marinara sauce.',
    image: 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?auto=format&fit=crop&w=800&q=80',
    isPopular: true,
    isVeg: true,
    spiceLevel: 'Medium',
    prepTime: '15-20 mins',
    pairingIds: ['coke', 'cheese-dip'],
    customizations: [
      { id: 'extra-cheese', name: 'Extra Double Mozzarella', price: 30 },
      { id: 'paneer-topping', name: 'Spiced Paneer Cubes', price: 30 },
    ],
  },
  {
    id: 'veg-burger',
    name: 'Veg Burger',
    category: 'Burgers',
    price: 40,
    portion: 'Single Burger',
    description: 'Crispy seasoned vegetable patty placed inside toasted sesame buns with iceberg lettuce, juicy tomato slices, and secret sauce.',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
    isPopular: true,
    isVeg: true,
    spiceLevel: 'Medium',
    prepTime: '8-10 mins',
    pairingIds: ['coke', 'cheese-dip'],
    customizations: [
      { id: 'cheese-slice', name: 'Melted Cheese Slice', price: 20 },
      { id: 'extra-mayo', name: 'Extra Herb Mayo', price: 10 },
    ],
  },
  {
    id: 'mexican-burger',
    name: 'Mexican Burger',
    category: 'Burgers',
    price: 80,
    portion: 'Single Burger',
    description: 'Zesty Mexican-style burger with crunchy corn-bean patty, salsa relish, pickled jalapeños, melted pepper jack, and smoky chipotle drizzle.',
    image: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=800&q=80',
    isPopular: false,
    isVeg: true,
    spiceLevel: 'Spicy',
    prepTime: '10-12 mins',
    pairingIds: ['mojito', 'coke'],
    customizations: [
      { id: 'extra-jalapeno', name: 'Extra Pickled Jalapeños', price: 15 },
      { id: 'chipotle-dip', name: 'Smoky Chipotle Dip', price: 20 },
    ],
  },
  {
    id: 'paneer-tikka-burger',
    name: 'Paneer Tikka Burger',
    category: 'Burgers',
    price: 100,
    portion: 'Gourmet Burger',
    description: 'Grilled tandoori marinated cottage cheese slab layered with fresh coriander mint spread, pickled onions, and crisp greens in soft brioche.',
    image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80',
    isPopular: true,
    isVeg: true,
    spiceLevel: 'Medium',
    prepTime: '12-14 mins',
    pairingIds: ['mojito', 'coke'],
    customizations: [
      { id: 'cheese-slice', name: 'Cheese Slice', price: 20 },
      { id: 'tandoori-mayo', name: 'Extra Tandoori Mayo', price: 15 },
    ],
  },
  {
    id: 'loaded-nachos',
    name: 'Loaded Nachos',
    category: 'Mexican',
    price: 160,
    portion: 'Sharing Platter',
    description: 'Crispy salted Mexican corn tortilla chips piled high with warm melted cheddar cheese sauce, refried beans, pico de gallo, olives & jalapeños.',
    image: 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?auto=format&fit=crop&w=800&q=80',
    isPopular: true,
    isVeg: true,
    spiceLevel: 'Medium',
    prepTime: '10-12 mins',
    pairingIds: ['cheese-dip', 'mojito', 'coke'],
    customizations: [
      { id: 'extra-cheese-dip', name: 'Creamy Warm Cheese Dip (Recommended!)', price: 30 },
      { id: 'salsa-bowl', name: 'Fresh Tangy Tomato Salsa', price: 25 },
    ],
  },
  {
    id: 'pasta',
    name: 'Pasta',
    category: 'Pasta',
    price: 60,
    portion: '1 Bowl (approx 350g)',
    description: 'Delicious al dente penne & rotini tossed in a rich, velvety Italian tomato-herb gravy garnished with grated parmesan and fresh basil leaves.',
    image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80',
    isPopular: true,
    isVeg: true,
    spiceLevel: 'Mild',
    prepTime: '10-15 mins',
    pairingIds: ['mojito', 'coke'],
    customizations: [
      { id: 'extra-cheese', name: 'Extra Grated Cheese', price: 20 },
      { id: 'garlic-toast', name: 'Toasted Garlic Bread (2 pcs)', price: 35 },
    ],
  },
  {
    id: 'chai',
    name: 'Chai',
    category: 'Beverages',
    price: 20,
    portion: '1 Glass / Kulhad',
    description: 'Freshly brewed authentic Indian cutting masala chai simmered with crushed ginger, green cardamom, cloves, and full-cream milk.',
    image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80',
    isPopular: true,
    isVeg: true,
    spiceLevel: 'Mild',
    prepTime: '4-6 mins',
    pairingIds: ['samosa', 'puff'],
  },
  {
    id: 'water-bottle',
    name: 'Water Bottle',
    category: 'Beverages',
    price: 20,
    portion: '500 ml Chilled Bottle',
    description: 'Clear, chilled packaged drinking mineral water with balanced essential minerals, sealed for purity.',
    image: 'https://images.unsplash.com/photo-1523362628745-0c100150b504?auto=format&fit=crop&w=800&q=80',
    isPopular: false,
    isVeg: true,
    prepTime: 'Instant',
  },
];

// Recommended pairings catalog with fast add capability
export const PAIRINGS = [
  {
    id: 'cheese-dip',
    name: 'Creamy Cheese Dip',
    price: 30,
    category: 'Addons',
    description: 'Rich, smooth warm cheese sauce — highly recommended with Loaded Nachos & Samosas!',
    image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=400&q=80',
    tag: 'Best with Nachos',
  },
  {
    id: 'coke',
    name: 'Chilled Coca-Cola',
    price: 40,
    category: 'Beverages',
    description: '330ml chilled can of classic crisp refreshing Coca-Cola.',
    image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=400&q=80',
    tag: 'Classic Soda',
  },
  {
    id: 'fresh-lime-soda',
    name: 'Fresh Lime Soda',
    price: 40,
    category: 'Beverages',
    description: 'Sparkling sweet & salted fresh lime soda with muddled mint and ice.',
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=400&q=80',
    tag: 'Zesty Refresher',
  },
  {
    id: 'mojito',
    name: 'Virgin Mint Mojito',
    price: 50,
    category: 'Beverages',
    description: 'Sparkling refreshing cooler crafted with muddled garden mint, zesty lime, and crushed ice.',
    image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=400&q=80',
    tag: 'Chilled Cooler',
  },
];

export const CATEGORIES = [
  'All Items',
  'Snacks',
  'Momos',
  'Pizza',
  'Burgers',
  'Mexican',
  'Pasta',
  'Beverages',
] as const;

export type CategoryName = typeof CATEGORIES[number];
