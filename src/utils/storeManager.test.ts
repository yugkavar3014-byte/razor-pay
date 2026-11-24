import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isAuthorizedStoreManager,
  getNextOrderStatus,
  calculateStoreAnalytics,
  formatItemsSummary,
  buildWhatsAppOrderTicketUrl,
  formatPrintableOrderReceipt,
  detectNewIncomingOrders,
  RINGTONE_PRESETS,
  toggleBulkOrderSelection,
  toggleSelectAllVisibleOrders,
  formatManagerTableRow,
  generateCollisionFreeOrderId,
  sanitizeOrderItemsPayload,
  paginateOrders,
  ManagerOrderView,
} from './storeManager.ts';

describe('Store Manager Access Control & Order Operations', () => {
  it('strictly grants access ONLY to verified yugkavar3014@gmail.com and denies all others', () => {
    assert.equal(
      isAuthorizedStoreManager({
        uid: 'mgr-1',
        email: 'yugkavar3014@gmail.com',
        emailVerified: true,
      }),
      true
    );

    // Case-insensitive match with verified email
    assert.equal(
      isAuthorizedStoreManager({
        uid: 'mgr-1',
        email: 'YugKavar3014@gmail.com ',
        emailVerified: true,
      }),
      true
    );

    // Unverified spoof attempt must be denied
    assert.equal(
      isAuthorizedStoreManager({
        uid: 'spoof-1',
        email: 'yugkavar3014@gmail.com',
        emailVerified: false,
      }),
      false
    );

    // Different verified Google user must be denied
    assert.equal(
      isAuthorizedStoreManager({
        uid: 'cust-1',
        email: 'customer@gmail.com',
        emailVerified: true,
      }),
      false
    );

    // Null or anonymous user must be denied
    assert.equal(isAuthorizedStoreManager(null), false);
    assert.equal(isAuthorizedStoreManager({ uid: 'anon', email: null, emailVerified: false }), false);
  });

  it('transitions order status sequentially through the 4-stage kitchen pipeline', () => {
    assert.equal(getNextOrderStatus('received'), 'preparing');
    assert.equal(getNextOrderStatus('preparing'), 'out_for_delivery');
    assert.equal(getNextOrderStatus('out_for_delivery'), 'delivered');
    assert.equal(getNextOrderStatus('delivered'), null);
  });

  it('computes accurate store analytics and kitchen counts across orders', () => {
    const sampleOrders: ManagerOrderView[] = [
      {
        id: 'FB-10001',
        customerName: 'Aarav',
        mobile: '9876543210',
        orderType: 'delivery',
        address: 'CG Road, Ahmedabad',
        items: [{ id: 'loaded-nachos', name: 'Loaded Nachos', price: 160, quantity: 1 }],
        subtotal: 160,
        deliveryFee: 35,
        discount: 0,
        finalTotal: 195,
        status: 'received',
        createdAt: new Date().toISOString(),
        estimatedDeliveryMinutes: 30,
      },
      {
        id: 'FB-10002',
        customerName: 'Pooja',
        mobile: '9876543211',
        orderType: 'pickup',
        items: [{ id: 'medium-pizza', name: 'Medium Pizza', price: 100, quantity: 2 }],
        subtotal: 200,
        deliveryFee: 0,
        discount: 0,
        finalTotal: 200,
        status: 'preparing',
        createdAt: new Date().toISOString(),
        estimatedDeliveryMinutes: 15,
      },
      {
        id: 'FB-10003',
        customerName: 'Harshil',
        mobile: '9876543212',
        orderType: 'delivery',
        address: 'SG Highway',
        items: [{ id: 'samosa', name: 'Samosa', price: 60, quantity: 1 }],
        subtotal: 60,
        deliveryFee: 35,
        discount: 0,
        finalTotal: 95,
        status: 'delivered',
        createdAt: new Date().toISOString(),
        estimatedDeliveryMinutes: 30,
      },
    ];

    const stats = calculateStoreAnalytics(sampleOrders);
    assert.equal(stats.totalOrders, 3);
    assert.equal(stats.newOrdersCount, 1);
    assert.equal(stats.preparingCount, 1);
    assert.equal(stats.outForDeliveryCount, 0);
    assert.equal(stats.completedCount, 1);
    assert.equal(stats.totalRevenue, 490);
    assert.equal(stats.deliveryOrdersCount, 2);
    assert.equal(stats.pickupOrdersCount, 1);
  });

  it('formats itemsSummary within blueprint volumetric bounds and builds WhatsApp ticket URL', () => {
    const summary = formatItemsSummary([
      { id: 'loaded-nachos', name: 'Loaded Nachos', price: 160, quantity: 1 },
      { id: 'cheese-dip', name: 'Creamy Cheese Dip', price: 30, quantity: 2 },
    ]);
    assert.equal(summary, '1x Loaded Nachos • 2x Creamy Cheese Dip');
    assert.ok(summary.length >= 1 && summary.length <= 1000);

    const url = buildWhatsAppOrderTicketUrl({
      id: 'FB-99999',
      customerName: 'Rahul Sharma',
      mobile: '9879840008',
      orderType: 'delivery',
      address: 'Navrangpura, Ahmedabad',
      items: [{ id: 'loaded-nachos', name: 'Loaded Nachos', price: 160, quantity: 1 }],
      subtotal: 160,
      deliveryFee: 35,
      discount: 0,
      finalTotal: 195,
      status: 'received',
      createdAt: new Date().toISOString(),
      estimatedDeliveryMinutes: 30,
    });
    assert.ok(url.startsWith('https://wa.me/919879840008?text='));
    assert.ok(decodeURIComponent(url).includes('FB-99999'));
    assert.ok(decodeURIComponent(url).includes('Loaded Nachos'));
  });

  it('formats a structured PrintableOrderReceipt for thermal/browser printing', () => {
    const receipt = formatPrintableOrderReceipt({
      id: 'FB-48210',
      customerName: 'Karan Desai',
      mobile: '9825011223',
      orderType: 'delivery',
      address: 'B-402, Shivalik Plaza, CG Road, Ahmedabad',
      specialInstructions: 'Extra warm cheese dip',
      paymentMethod: 'upi',
      items: [
        { id: 'loaded-nachos', name: 'Loaded Nachos', price: 160, quantity: 1 },
        { id: 'cheese-dip', name: 'Creamy Cheese Dip', price: 30, quantity: 2 },
      ],
      subtotal: 220,
      deliveryFee: 0,
      discount: 20,
      finalTotal: 200,
      status: 'preparing',
      createdAt: '2026-11-08T10:00:00.000Z',
      estimatedDeliveryMinutes: 30,
    });

    assert.equal(receipt.orderId, '#FB-48210');
    assert.equal(receipt.fulfillmentBadge, 'DOORSTEP DELIVERY');
    assert.equal(receipt.paymentMethodBadge, 'UPI');
    assert.equal(receipt.customerName, 'Karan Desai');
    assert.equal(receipt.customerPhone, '+91 9825011223');
    assert.equal(receipt.lineItems.length, 2);
    assert.equal(receipt.lineItems[0].lineTotal, 160);
    assert.equal(receipt.lineItems[1].lineTotal, 60);
    assert.equal(receipt.finalTotal, 200);
  });

  it('detects new incoming orders for ringtone notification even from zero previous orders and stops when silenced or accepted', () => {
    assert.equal(RINGTONE_PRESETS.length, 3);

    const newOrder1: ManagerOrderView = {
      id: 'FB-50001',
      customerName: 'Neha Patel',
      mobile: '9879840008',
      orderType: 'delivery',
      address: 'Law Garden, Ahmedabad',
      items: [{ id: 'samosa', name: 'Samosa', price: 60, quantity: 2 }],
      subtotal: 120,
      deliveryFee: 35,
      discount: 0,
      finalTotal: 155,
      status: 'received',
      createdAt: new Date().toISOString(),
      estimatedDeliveryMinutes: 30,
    };

    // 1. First new order arrives when knownOrderIds is empty -> shouldRing = true
    const state1 = detectNewIncomingOrders([newOrder1], new Set(), new Set());
    assert.equal(state1.newlyArrivedOrders.length, 1);
    assert.equal(state1.unacknowledgedReceivedOrders.length, 1);
    assert.equal(state1.shouldRing, true);

    // 2. Manager silences/acknowledges FB-50001 -> shouldRing = false
    const state2 = detectNewIncomingOrders(
      [newOrder1],
      new Set(['FB-50001']),
      new Set(['FB-50001'])
    );
    assert.equal(state2.newlyArrivedOrders.length, 0);
    assert.equal(state2.unacknowledgedReceivedOrders.length, 0);
    assert.equal(state2.shouldRing, false);

    // 3. Another new order FB-50002 arrives -> shouldRing = true again immediately
    const newOrder2: ManagerOrderView = {
      ...newOrder1,
      id: 'FB-50002',
      customerName: 'Vikram Shah',
    };
    const state3 = detectNewIncomingOrders(
      [newOrder1, newOrder2],
      new Set(['FB-50001']),
      new Set(['FB-50001'])
    );
    assert.equal(state3.newlyArrivedOrders.length, 1);
    assert.equal(state3.newlyArrivedOrders[0].id, 'FB-50002');
    assert.equal(state3.unacknowledgedReceivedOrders.length, 1);
    assert.equal(state3.shouldRing, true);

    // 4. When FB-50002 is accepted (moved to 'preparing'), shouldRing becomes false automatically
    const acceptedOrder2: ManagerOrderView = {
      ...newOrder2,
      status: 'preparing',
    };
    const state4 = detectNewIncomingOrders(
      [newOrder1, acceptedOrder2],
      new Set(['FB-50001', 'FB-50002']),
      new Set(['FB-50001'])
    );
    assert.equal(state4.shouldRing, false);
  });

  it('supports table row formatting and bulk order selection toggling for table-based management', () => {
    const orderA: ManagerOrderView = {
      id: 'FB-60001',
      customerName: 'Rohan Mehta',
      mobile: '9879840008',
      orderType: 'delivery',
      address: 'CG Road, Ahmedabad',
      specialInstructions: 'Ring bell twice',
      paymentMethod: 'upi',
      items: [
        { id: 'samosa', name: 'Samosa', price: 60, quantity: 2 },
        { id: 'chai', name: 'Chai', price: 20, quantity: 2 },
      ],
      subtotal: 160,
      deliveryFee: 35,
      discount: 0,
      finalTotal: 195,
      status: 'received',
      createdAt: '2026-11-11T10:30:00.000Z',
      estimatedDeliveryMinutes: 30,
    };

    const orderB: ManagerOrderView = {
      ...orderA,
      id: 'FB-60002',
      customerName: 'Priya Shah',
      orderType: 'pickup',
      status: 'preparing',
    };

    const row = formatManagerTableRow(orderA);
    assert.equal(row.id, 'FB-60001');
    assert.equal(row.totalItemCount, 4);
    assert.equal(row.itemsText, '2x Samosa • 2x Chai');
    assert.equal(row.orderTypeLabel, 'Delivery');
    assert.equal(row.paymentMethod, 'UPI');
    assert.equal(row.nextStatus, 'preparing');

    // Toggle individual order selection
    const sel1 = toggleBulkOrderSelection([], 'FB-60001');
    assert.deepEqual(sel1, ['FB-60001']);
    const sel2 = toggleBulkOrderSelection(sel1, 'FB-60001');
    assert.deepEqual(sel2, []);

    // Select all visible orders then toggle off
    const allSel = toggleSelectAllVisibleOrders([], [orderA, orderB]);
    assert.deepEqual(allSel, ['FB-60001', 'FB-60002']);
    const noneSel = toggleSelectAllVisibleOrders(allSel, [orderA, orderB]);
    assert.deepEqual(noneSel, []);
  });

  it('handles 200 concurrent rush-hour orders with zero ID collisions, sanitized payloads, and fast pagination', () => {
    const existingIds = new Set<string>(['FB-48210', 'FB-48195']);
    for (let i = 0; i < 200; i++) {
      // Simulate even identical sequence numbers arriving in the same millisecond
      const id = generateCollisionFreeOrderId(existingIds, 50000 + Math.floor(i / 3));
      assert.equal(existingIds.has(id), false, `Duplicate ID generated at index ${i}: ${id}`);
      existingIds.add(id);
    }
    assert.equal(existingIds.size, 202);

    // Payload sanitization bounds extreme quantities and strips invalid items
    const sanitized = sanitizeOrderItemsPayload([
      { id: 'loaded-nachos', name: 'Loaded Nachos', price: 160, quantity: 500 },
      { id: '', name: 'Invalid Item', price: -50, quantity: 0 },
      null,
    ]);
    assert.equal(sanitized.length, 1);
    assert.equal(sanitized[0].quantity, 99);
    assert.equal(sanitized[0].price, 160);

    // Pagination slices 200 orders into fast 50-item pages
    const mock200 = Array.from({ length: 200 }, (_, idx) => `FB-${idx + 1}`);
    const page1 = paginateOrders(mock200, 1, 50);
    assert.equal(page1.pagedItems.length, 50);
    assert.equal(page1.totalPages, 4);
    assert.equal(page1.startIndex, 0);
    assert.equal(page1.endIndex, 50);

    const page4 = paginateOrders(mock200, 99, 50); // out-of-range page clamps to last page
    assert.equal(page4.safePage, 4);
    assert.equal(page4.pagedItems.length, 50);
    assert.equal(page4.pagedItems[49], 'FB-200');
  });
});


