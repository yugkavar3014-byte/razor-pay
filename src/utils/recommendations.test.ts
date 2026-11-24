import test from 'node:test';
import assert from 'node:assert/strict';
import { getFrequentlyBoughtTogether } from './recommendations';

test('recommends Add Cheese Dip chip when Nachos is in cart', () => {
  const cart = [
    { id: 'loaded-nachos', name: 'Loaded Nachos', price: 160, quantity: 1 },
  ];
  const recs = getFrequentlyBoughtTogether(cart);
  assert.ok(recs.length > 0);
  assert.equal(recs[0].id, 'cheese-dip');
  assert.equal(recs[0].chipLabel, 'Add Cheese Dip');
  assert.equal(recs[0].isPrimaryChip, true);
  assert.equal(recs[0].triggeredBy, 'Nachos');
});

test('does not recommend Cheese Dip if already in cart', () => {
  const cart = [
    { id: 'loaded-nachos', name: 'Loaded Nachos', price: 160, quantity: 1 },
    { id: 'cheese-dip', name: 'Creamy Cheese Dip', price: 30, quantity: 1 },
  ];
  const recs = getFrequentlyBoughtTogether(cart);
  assert.equal(
    recs.some((r) => r.id === 'cheese-dip'),
    false
  );
});

test('recommends Coke and Fresh Lime Soda when Burgers or Pizzas are in cart', () => {
  const burgerCart = [
    { id: 'veg-burger', name: 'Veg Burger', price: 40, quantity: 1 },
  ];
  const burgerRecs = getFrequentlyBoughtTogether(burgerCart);
  const recIds = burgerRecs.map((r) => r.id);
  assert.ok(recIds.includes('coke'));
  assert.ok(recIds.includes('fresh-lime-soda'));

  const cokeRec = burgerRecs.find((r) => r.id === 'coke')!;
  const limeRec = burgerRecs.find((r) => r.id === 'fresh-lime-soda')!;
  assert.equal(cokeRec.name, 'Coke');
  assert.equal(limeRec.name, 'Fresh Lime Soda');
  assert.equal(cokeRec.isPrimaryChip, true);
  assert.equal(limeRec.isPrimaryChip, true);

  const pizzaCart = [
    { id: 'medium-pizza', name: 'Medium Pizza', price: 100, quantity: 1 },
  ];
  const pizzaRecs = getFrequentlyBoughtTogether(pizzaCart);
  assert.ok(pizzaRecs.some((r) => r.id === 'coke'));
  assert.ok(pizzaRecs.some((r) => r.id === 'fresh-lime-soda'));
});

test('combines Nachos and Burger/Pizza recommendations without duplicates', () => {
  const comboCart = [
    { id: 'loaded-nachos', name: 'Loaded Nachos', price: 160, quantity: 1 },
    { id: 'paneer-tikka-burger', name: 'Paneer Tikka Burger', price: 100, quantity: 1 },
  ];
  const recs = getFrequentlyBoughtTogether(comboCart);
  assert.equal(recs[0].id, 'cheese-dip');
  assert.equal(recs[1].id, 'coke');
  assert.equal(recs[2].id, 'fresh-lime-soda');
});
