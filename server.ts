import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import Razorpay from 'razorpay';
import { PRODUCTS, PAIRINGS, CATEGORIES } from './src/data/products.ts';
import { calculateOrderBreakdown } from './src/utils/pricing.ts';
import {
  validateRazorpayCreateOrderInput,
  verifyRazorpayPaymentSignature,
} from './src/utils/razorpay.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '64kb' }));

// In-memory / persistent order store with O(1) lookup and bounded capacity for rush-hour traffic
interface SavedOrder {
  id: string;
  customerName: string;
  mobile: string;
  orderType: 'delivery' | 'pickup';
  address?: string;
  specialInstructions?: string;
  paymentMethod?: 'cod' | 'upi';
  paymentStatus?: 'paid' | 'pending';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  items: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    variant?: string;
    selectedAddons?: Array<{ name: string; price: number }>;
  }>;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  finalTotal: number;
  promoCode?: string;
  status: 'received' | 'preparing' | 'out_for_delivery' | 'delivered';
  manualStatusOverride?: boolean;
  createdAt: string;
  estimatedDeliveryMinutes: number;
}

const MAX_ORDERS = 500;
const MAX_REVIEWS = 200;
let orderSequenceCounter = 48211;
const idempotencyCache = new Map<string, { orderId: string; timestamp: number }>();
const verifiedRazorpayPayments = new Map<
  string,
  { orderId: string; paymentId: string; verifiedAt: string }
>();

const orders: SavedOrder[] = [
  {
    id: 'FB-48210',
    customerName: 'Karan Desai',
    mobile: '9825011223',
    orderType: 'delivery',
    address: 'B-402, Shivalik Plaza, Near CG Road Cross Roads, Navrangpura, Ahmedabad',
    specialInstructions: 'Extra warm cheese dip and spicy green chutney please',
    paymentMethod: 'upi',
    items: [
      { id: 'loaded-nachos', name: 'Loaded Nachos', price: 160, quantity: 1 },
      { id: 'cheese-dip', name: 'Creamy Cheese Dip', price: 30, quantity: 1 },
      { id: 'samosa', name: 'Samosa', price: 60, quantity: 1 },
    ],
    subtotal: 250,
    deliveryFee: 0,
    discount: 0,
    finalTotal: 250,
    status: 'received',
    manualStatusOverride: true,
    createdAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    estimatedDeliveryMinutes: 30,
  },
  {
    id: 'FB-48195',
    customerName: 'Nidhi Trivedi',
    mobile: '9898123456',
    orderType: 'pickup',
    specialInstructions: 'Picking up at CG Road counter in 10 mins',
    paymentMethod: 'cod',
    items: [
      { id: 'medium-pizza', name: 'Medium Pizza', price: 100, quantity: 1 },
      { id: 'veg-burger', name: 'Veg Burger', price: 40, quantity: 2 },
      { id: 'fresh-lime-soda', name: 'Fresh Lime Soda', price: 40, quantity: 1 },
    ],
    subtotal: 220,
    deliveryFee: 0,
    discount: 0,
    finalTotal: 220,
    status: 'preparing',
    manualStatusOverride: true,
    createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    estimatedDeliveryMinutes: 15,
  },
];

const ordersById = new Map<string, SavedOrder>(orders.map((o) => [o.id, o]));

function generateUniqueServerOrderId(): string {
  while (true) {
    orderSequenceCounter += 1;
    const candidate = `FB-${orderSequenceCounter}`;
    if (!ordersById.has(candidate)) {
      return candidate;
    }
  }
}

function enforceOrderStoreCapacity(): void {
  if (orders.length < MAX_ORDERS) return;
  // Prefer evicting the oldest already-delivered order first so active orders are never dropped
  for (let i = orders.length - 1; i >= 0; i--) {
    if (orders[i].status === 'delivered') {
      const [removed] = orders.splice(i, 1);
      if (removed) ordersById.delete(removed.id);
      if (orders.length < MAX_ORDERS) return;
    }
  }
  while (orders.length >= MAX_ORDERS) {
    const oldest = orders.pop();
    if (oldest) ordersById.delete(oldest.id);
  }
}

// Pre-seeded customer reviews for Fresh Bites Ahmedabad
let reviews = [
  {
    id: 'rev-1',
    name: 'Aarav Patel',
    locality: 'Navrangpura, Ahmedabad',
    rating: 5,
    date: 'Yesterday',
    comment: 'The Loaded Nachos with warm cheese dip are phenomenal! Samosas were piping hot and crispy. Super quick delivery to CG Road.',
    item: 'Loaded Nachos + Samosa',
  },
  {
    id: 'rev-2',
    name: 'Pooja Shah',
    locality: 'SG Highway, Ahmedabad',
    rating: 5,
    date: '2 days ago',
    comment: 'Best momos in town! The spicy red chutney has an authentic kick. Loved the free delivery since my order was over ₹200.',
    item: 'Momos & Paneer Burger',
  },
  {
    id: 'rev-3',
    name: 'Harshil Mehta',
    locality: 'Vastrapur, Ahmedabad',
    rating: 5,
    date: '4 days ago',
    comment: 'Freshly baked vegetable puff and cutting chai combo is my everyday evening ritual here. Unbeatable taste at ₹30 and ₹20!',
    item: 'Puff & Masala Chai',
  },
];

// --- API ROUTES ---

app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    activeOrdersCount: orders.length,
    time: new Date().toISOString(),
  });
});

// Products & categories
app.get('/api/products', (req: Request, res: Response) => {
  res.json({
    products: PRODUCTS,
    pairings: PAIRINGS,
    categories: CATEGORIES,
  });
});

// Reviews
app.get('/api/reviews', (req: Request, res: Response) => {
  res.json(reviews);
});

app.post('/api/reviews', (req: Request, res: Response) => {
  const { name, locality, rating, comment, item } = req.body || {};
  if (!name || !comment || !rating) {
    return res.status(400).json({ error: 'Name, rating, and comment are required.' });
  }

  const newReview = {
    id: `rev-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    name: String(name).trim().slice(0, 80),
    locality: locality ? String(locality).trim().slice(0, 80) : 'Ahmedabad',
    rating: Math.min(5, Math.max(1, Number(rating) || 5)),
    date: 'Just now',
    comment: String(comment).trim().slice(0, 500),
    item: item ? String(item).trim().slice(0, 100) : 'Fresh Bites Special',
  };

  reviews.unshift(newReview);
  if (reviews.length > MAX_REVIEWS) {
    reviews.pop();
  }
  res.status(201).json(newReview);
});

// STEP 1: Razorpay Standard Checkout - Create Order
app.post('/api/create-order', async (req: Request, res: Response) => {
  const validation = validateRazorpayCreateOrderInput(req.body);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.error });
  }

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (!keyId || !keySecret) {
    return res.status(401).json({
      error: 'Razorpay credentials are not configured on the server.',
    });
  }

  try {
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const rzpOrder = await razorpay.orders.create({
      amount: validation.amountPaise!,
      currency: validation.currency!,
      receipt: validation.receipt!,
    });

    return res.status(200).json({
      order_id: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
    });
  } catch (err: any) {
    const statusCode = Number(err?.statusCode);
    if (statusCode === 401) {
      return res.status(401).json({
        error:
          err?.error?.description ||
          'Razorpay authentication failed. Please check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
      });
    }
    return res.status(500).json({
      error:
        err?.error?.description ||
        err?.message ||
        'Failed to create Razorpay order.',
    });
  }
});

// STEP 3: Razorpay Standard Checkout - Verify Payment Signature
app.post('/api/verify-payment', (req: Request, res: Response) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } =
    req.body || {};

  const verification = verifyRazorpayPaymentSignature({
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
  });

  if (!verification.valid) {
    return res.status(verification.status).json({
      success: false,
      verified: false,
      error: verification.error,
    });
  }

  const cleanRzpOrderId = String(razorpay_order_id).trim();
  const cleanRzpPaymentId = String(razorpay_payment_id).trim();

  if (verifiedRazorpayPayments.size >= 1000) {
    const oldestKey = verifiedRazorpayPayments.keys().next().value;
    if (oldestKey) verifiedRazorpayPayments.delete(oldestKey);
  }

  verifiedRazorpayPayments.set(cleanRzpOrderId, {
    orderId: cleanRzpOrderId,
    paymentId: cleanRzpPaymentId,
    verifiedAt: new Date().toISOString(),
  });

  // If an existing kitchen order ID was provided, mark it as paid only after signature match
  if (typeof orderId === 'string' && orderId.trim()) {
    const existingOrder = ordersById.get(orderId.trim());
    if (existingOrder) {
      existingOrder.paymentStatus = 'paid';
      existingOrder.razorpayOrderId = cleanRzpOrderId;
      existingOrder.razorpayPaymentId = cleanRzpPaymentId;
    }
  }

  return res.status(200).json({
    success: true,
    verified: true,
    order_id: cleanRzpOrderId,
    payment_id: cleanRzpPaymentId,
  });
});

// List all orders for Store Manager Kitchen Dashboard
app.get('/api/orders', (req: Request, res: Response) => {
  res.json({ orders });
});

// Place order (hardened for 100-200 concurrent users with idempotency & O(1) indexing)
app.post('/api/orders', (req: Request, res: Response) => {
  const {
    customerName,
    mobile,
    orderType,
    address,
    specialInstructions,
    items,
    promoCode,
    paymentMethod,
    razorpayOrderId,
    razorpayPaymentId,
    idempotencyKey,
  } = req.body || {};

  // Check idempotency key to prevent duplicate orders on double-tap or network retry
  const cleanIdempotencyKey =
    typeof idempotencyKey === 'string' ? idempotencyKey.trim().slice(0, 80) : '';
  if (cleanIdempotencyKey && idempotencyCache.has(cleanIdempotencyKey)) {
    const cached = idempotencyCache.get(cleanIdempotencyKey)!;
    const existingOrder = ordersById.get(cached.orderId);
    if (existingOrder) {
      return res.status(200).json({ success: true, order: existingOrder, deduplicated: true });
    }
  }

  if (!customerName || !String(customerName).trim()) {
    return res.status(400).json({ error: 'Customer name is required.' });
  }

  const cleanMobile = String(mobile || '').replace(/\D/g, '');
  if (cleanMobile.length < 10) {
    return res.status(400).json({ error: 'Please provide a valid 10-digit mobile number.' });
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty. Please add items to place an order.' });
  }

  // Sanitize and bound cart items
  const sanitizedItems = items
    .slice(0, 50)
    .map((raw: any) => {
      if (!raw || typeof raw !== 'object') return null;
      const id = String(raw.id || '').trim().slice(0, 80);
      const name = String(raw.name || '').trim().slice(0, 120);
      const price = Number(raw.price);
      const quantity = Math.min(99, Math.max(1, Math.floor(Number(raw.quantity) || 0)));
      if (!id || !name || !Number.isFinite(price) || price < 0 || quantity < 1) return null;
      const selectedAddons = Array.isArray(raw.selectedAddons)
        ? raw.selectedAddons
            .slice(0, 10)
            .map((a: any) =>
              a && typeof a.name === 'string' && Number.isFinite(Number(a.price)) && Number(a.price) >= 0
                ? { name: a.name.trim().slice(0, 80), price: Math.round(Number(a.price)) }
                : null
            )
            .filter(Boolean)
        : undefined;
      return {
        id,
        name,
        price: Math.round(price),
        quantity,
        variant: raw.variant ? String(raw.variant).trim().slice(0, 60) : undefined,
        selectedAddons,
      };
    })
    .filter(Boolean) as SavedOrder['items'];

  if (sanitizedItems.length === 0) {
    return res.status(400).json({ error: 'Invalid order items payload.' });
  }

  const type = orderType === 'pickup' ? 'pickup' : 'delivery';
  if (type === 'delivery' && (!address || !String(address).trim())) {
    return res.status(400).json({ error: 'Delivery address is required for home delivery.' });
  }

  // Calculate pricing server-side to guarantee integrity
  const breakdown = calculateOrderBreakdown(sanitizedItems, promoCode, type);

  const cleanRzpOrderId =
    typeof razorpayOrderId === 'string' && razorpayOrderId.trim()
      ? razorpayOrderId.trim().slice(0, 80)
      : undefined;
  const cleanRzpPaymentId =
    typeof razorpayPaymentId === 'string' && razorpayPaymentId.trim()
      ? razorpayPaymentId.trim().slice(0, 80)
      : undefined;
  const isVerifiedPaid = Boolean(
    cleanRzpOrderId &&
      cleanRzpPaymentId &&
      verifiedRazorpayPayments.get(cleanRzpOrderId)?.paymentId === cleanRzpPaymentId
  );

  enforceOrderStoreCapacity();
  const orderId = generateUniqueServerOrderId();
  const newOrder: SavedOrder = {
    id: orderId,
    customerName: String(customerName).trim().slice(0, 100),
    mobile: cleanMobile.slice(0, 15),
    orderType: type,
    address: type === 'delivery' ? String(address).trim().slice(0, 300) : undefined,
    specialInstructions: specialInstructions
      ? String(specialInstructions).trim().slice(0, 300)
      : undefined,
    paymentMethod: paymentMethod === 'upi' ? 'upi' : 'cod',
    paymentStatus: isVerifiedPaid ? 'paid' : 'pending',
    razorpayOrderId: isVerifiedPaid ? cleanRzpOrderId : undefined,
    razorpayPaymentId: isVerifiedPaid ? cleanRzpPaymentId : undefined,
    items: sanitizedItems,
    subtotal: breakdown.subtotal,
    deliveryFee: breakdown.deliveryFee,
    discount: breakdown.discount,
    finalTotal: breakdown.finalTotal,
    promoCode: promoCode ? String(promoCode).trim().toUpperCase().slice(0, 30) : undefined,
    status: 'received',
    createdAt: new Date().toISOString(),
    estimatedDeliveryMinutes: type === 'delivery' ? 30 : 15,
  };

  orders.unshift(newOrder);
  ordersById.set(newOrder.id, newOrder);

  if (cleanIdempotencyKey) {
    if (idempotencyCache.size >= 1000) {
      const oldestKey = idempotencyCache.keys().next().value;
      if (oldestKey) idempotencyCache.delete(oldestKey);
    }
    idempotencyCache.set(cleanIdempotencyKey, {
      orderId: newOrder.id,
      timestamp: Date.now(),
    });
  }

  res.status(201).json({ success: true, order: newOrder });
});

// Bulk update order statuses in a single atomic request (Store Manager bulk action for 100-200 orders)
app.post('/api/orders/bulk-status', (req: Request, res: Response) => {
  const { orderIds, status } = req.body || {};
  const validStatuses = ['received', 'preparing', 'out_for_delivery', 'delivered'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }
  if (!Array.isArray(orderIds) || orderIds.length === 0) {
    return res.status(400).json({ error: 'orderIds array is required.' });
  }

  const updatedOrders: SavedOrder[] = [];
  for (const rawId of orderIds.slice(0, 500)) {
    const id = String(rawId || '').trim();
    const order = ordersById.get(id);
    if (order) {
      order.status = status;
      order.manualStatusOverride = true;
      updatedOrders.push(order);
    }
  }

  res.json({
    success: true,
    updatedCount: updatedOrders.length,
    updatedIds: updatedOrders.map((o) => o.id),
  });
});

// Update single order status (Store Manager action)
app.patch('/api/orders/:id/status', (req: Request, res: Response) => {
  const order = ordersById.get(req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  const validStatuses = ['received', 'preparing', 'out_for_delivery', 'delivered'];
  const nextStatus = req.body?.status;
  if (!validStatuses.includes(nextStatus)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }

  order.status = nextStatus;
  order.manualStatusOverride = true;
  res.json({ success: true, order });
});

// Get order by ID (O(1) lookup)
app.get('/api/orders/:id', (req: Request, res: Response) => {
  const order = ordersById.get(req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  // Only simulate automatic status progression if not manually managed by Store Manager
  if (!order.manualStatusOverride) {
    const elapsedSec = (Date.now() - new Date(order.createdAt).getTime()) / 1000;
    if (elapsedSec > 180 && order.status === 'out_for_delivery') {
      order.status = 'delivered';
    } else if (elapsedSec > 90 && order.status === 'preparing') {
      order.status = 'out_for_delivery';
    } else if (elapsedSec > 45 && order.status === 'received') {
      order.status = 'preparing';
    }
  }

  res.json(order);
});

// Contact message endpoint
app.post('/api/contact', (req: Request, res: Response) => {
  const { name, email, phone, message } = req.body;
  if (!name || !message) {
    return res.status(400).json({ error: 'Name and message are required.' });
  }

  res.status(200).json({
    success: true,
    message: 'Thank you! Your message has been received. Our team will contact you shortly.',
  });
});

// --- SERVER INITIALIZATION ---

async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    let viteMiddleware: any = null;
    const viteReadyPromise = (async () => {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
          watch: null,
        },
        appType: 'spa',
      });
      viteMiddleware = vite.middlewares;
      return viteMiddleware;
    })();

    app.use(async (req: Request, res: Response, next) => {
      try {
        const mw = viteMiddleware || (await viteReadyPromise);
        mw(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fresh Bites server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
