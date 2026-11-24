import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateRazorpayCreateOrderInput,
  generateRazorpaySignature,
  verifyRazorpayPaymentSignature,
} from './razorpay.ts';

describe('Razorpay Standard Checkout Utilities', () => {
  it('validates amount >= 100 paise and rejects smaller or malformed amounts', () => {
    const valid = validateRazorpayCreateOrderInput({
      amount: 19500,
      currency: 'INR',
      receipt: 'rcpt_fb_101',
    });
    assert.equal(valid.valid, true);
    assert.equal(valid.amountPaise, 19500);
    assert.equal(valid.currency, 'INR');
    assert.equal(valid.receipt, 'rcpt_fb_101');

    const tooSmall = validateRazorpayCreateOrderInput({ amount: 99 });
    assert.equal(tooSmall.valid, false);
    assert.ok(tooSmall.error?.includes('100 paise'));

    const invalidBody = validateRazorpayCreateOrderInput(null);
    assert.equal(invalidBody.valid, false);
  });

  it('verifies matching HMAC-SHA256 signatures and rejects tampered or missing fields with 400', () => {
    const secret = 'test_secret_key_for_hmac';
    const orderId = 'order_P9xTest12345';
    const paymentId = 'pay_P9xPay67890';
    const validSig = generateRazorpaySignature(orderId, paymentId, secret);

    const okResult = verifyRazorpayPaymentSignature({
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: validSig,
      keySecret: secret,
    });
    assert.equal(okResult.valid, true);
    assert.equal(okResult.status, 200);

    const mismatchResult = verifyRazorpayPaymentSignature({
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: 'deadbeef1234567890',
      keySecret: secret,
    });
    assert.equal(mismatchResult.valid, false);
    assert.equal(mismatchResult.status, 400);

    const missingResult = verifyRazorpayPaymentSignature({
      razorpay_order_id: orderId,
      razorpay_payment_id: '',
      razorpay_signature: validSig,
      keySecret: secret,
    });
    assert.equal(missingResult.valid, false);
    assert.equal(missingResult.status, 400);
  });
});
