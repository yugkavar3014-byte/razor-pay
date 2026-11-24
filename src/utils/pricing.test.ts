import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateItemTotal,
  calculateOrderBreakdown,
  FREE_DELIVERY_THRESHOLD,
  STANDARD_DELIVERY_FEE,
} from './pricing';

test('calculateItemTotal computes base and addons correctly', () => {
  const itemWithoutAddons = {
    id: 'samosa-1',
    name: 'Samosa',
    price: 60,
    quantity: 2,
  };
  assert.equal(calculateItemTotal(itemWithoutAddons), 120);

  const itemWithAddons = {
    id: 'nachos-1',
    name: 'Loaded Nachos',
    price: 160,
    quantity: 1,
    selectedAddons: [
      { name: 'Creamy Cheese Dip', price: 30 },
      { name: 'Extra Jalapeños', price: 15 },
    ],
  };
  assert.equal(calculateItemTotal(itemWithAddons), 205);
});

test('calculateOrderBreakdown applies ₹35 delivery fee under ₹200 threshold', () => {
  const items = [
    { id: 'samosa', name: 'Samosa', price: 60, quantity: 1 },
    { id: 'chai', name: 'Chai', price: 20, quantity: 2 },
  ]; // Subtotal = 100 (< 200)

  const breakdown = calculateOrderBreakdown(items, undefined, 'delivery');
  assert.equal(breakdown.subtotal, 100);
  assert.equal(breakdown.deliveryFee, STANDARD_DELIVERY_FEE); // 35
  assert.equal(breakdown.isFreeDelivery, false);
  assert.equal(breakdown.freeDeliveryRemaining, 100);
  assert.equal(breakdown.finalTotal, 135);
});

test('calculateOrderBreakdown grants FREE delivery at or above ₹200', () => {
  const items = [
    { id: 'nachos', name: 'Loaded Nachos', price: 160, quantity: 1 },
    { id: 'burger', name: 'Veg Burger', price: 40, quantity: 1 },
  ]; // Subtotal = 200

  const breakdown = calculateOrderBreakdown(items, undefined, 'delivery');
  assert.equal(breakdown.subtotal, 200);
  assert.equal(breakdown.deliveryFee, 0); // FREE!
  assert.equal(breakdown.isFreeDelivery, true);
  assert.equal(breakdown.freeDeliveryRemaining, 0);
  assert.equal(breakdown.finalTotal, 200);
});

test('calculateOrderBreakdown handles pickup without delivery fee', () => {
  const items = [{ id: 'puff', name: 'Puff', price: 30, quantity: 1 }];
  const breakdown = calculateOrderBreakdown(items, undefined, 'pickup');
  assert.equal(breakdown.deliveryFee, 0);
  assert.equal(breakdown.finalTotal, 30);
});

test('calculateOrderBreakdown applies promo codes correctly', () => {
  const items = [{ id: 'nachos', name: 'Loaded Nachos', price: 160, quantity: 2 }]; // 320
  const breakdown = calculateOrderBreakdown(items, 'FRESH10', 'delivery');
  assert.equal(breakdown.subtotal, 320);
  assert.equal(breakdown.discount, 32); // 10% of 320
  assert.equal(breakdown.deliveryFee, 0); // >= 200
  assert.equal(breakdown.finalTotal, 288);
});
