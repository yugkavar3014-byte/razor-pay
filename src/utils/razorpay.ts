import crypto from 'crypto';

export interface CreateOrderValidationResult {
  valid: boolean;
  amountPaise?: number;
  currency?: string;
  receipt?: string;
  error?: string;
}

/**
 * Validates and normalizes a Razorpay order creation request payload.
 * Enforces minimum amount >= 100 paise (₹1.00).
 */
export function validateRazorpayCreateOrderInput(body: unknown): CreateOrderValidationResult {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body is required.' };
  }

  const record = body as Record<string, unknown>;
  const rawAmount = Number(record.amount);

  if (!Number.isFinite(rawAmount) || Math.round(rawAmount) < 100) {
    return {
      valid: false,
      error: 'Order amount must be at least 100 paise (₹1.00).',
    };
  }

  const amountPaise = Math.round(rawAmount);
  const currency =
    typeof record.currency === 'string' && record.currency.trim()
      ? record.currency.trim().toUpperCase().slice(0, 10)
      : 'INR';
  const receipt =
    typeof record.receipt === 'string' && record.receipt.trim()
      ? record.receipt.trim().slice(0, 40)
      : `rcpt_${Date.now()}`;

  return {
    valid: true,
    amountPaise,
    currency,
    receipt,
  };
}

/**
 * Computes HMAC-SHA256(order_id + "|" + payment_id, secret) for Razorpay signature verification.
 */
export function generateRazorpaySignature(
  orderId: string,
  paymentId: string,
  keySecret: string
): string {
  return crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

/**
 * Timing-safe verification of Razorpay Standard Checkout signature.
 */
export function verifyRazorpayPaymentSignature(params: {
  razorpay_order_id?: unknown;
  razorpay_payment_id?: unknown;
  razorpay_signature?: unknown;
  keySecret?: string;
}): { valid: boolean; status: number; error?: string } {
  const orderId =
    typeof params.razorpay_order_id === 'string' ? params.razorpay_order_id.trim() : '';
  const paymentId =
    typeof params.razorpay_payment_id === 'string' ? params.razorpay_payment_id.trim() : '';
  const signature =
    typeof params.razorpay_signature === 'string' ? params.razorpay_signature.trim() : '';
  const secret = typeof params.keySecret === 'string' ? params.keySecret.trim() : '';

  if (!orderId || !paymentId || !signature) {
    return {
      valid: false,
      status: 400,
      error: 'Missing required fields: razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.',
    };
  }

  if (!secret) {
    return {
      valid: false,
      status: 401,
      error: 'Razorpay key secret is not configured.',
    };
  }

  const expectedSignature = generateRazorpaySignature(orderId, paymentId, secret);
  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const actualBuf = Buffer.from(signature, 'utf8');

  if (
    expectedBuf.length !== actualBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return {
      valid: false,
      status: 400,
      error: 'Invalid payment signature. Verification failed.',
    };
  }

  return { valid: true, status: 200 };
}
