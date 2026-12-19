import { createHmac, timingSafeEqual } from "node:crypto";
import Stripe from "stripe";
import { env, requireConfiguration } from "./env";

export type PaymentProvider = "stripe" | "paystack" | "mpesa" | "nowpayments";

export function getAvailablePaymentProviders(): PaymentProvider[] {
  const providers: PaymentProvider[] = [];
  if (env.STRIPE_SECRET_KEY) providers.push("stripe");
  if (env.PAYSTACK_SECRET_KEY) providers.push("paystack");
  if (
    env.MPESA_CONSUMER_KEY &&
    env.MPESA_CONSUMER_SECRET &&
    env.MPESA_SHORTCODE &&
    env.MPESA_PASSKEY
  ) providers.push("mpesa");
  if (env.NOWPAYMENTS_API_KEY && env.NOWPAYMENTS_IPN_SECRET) providers.push("nowpayments");
  return providers;
}

export function getStripe() {
  requireConfiguration("STRIPE_SECRET_KEY");
  return new Stripe(env.STRIPE_SECRET_KEY!);
}

export async function initializePaystackTransaction(input: {
  email: string;
  reference: string;
  amountCents: number;
  orderNumber: string;
  callbackUrl: string;
}) {
  requireConfiguration("PAYSTACK_SECRET_KEY");
  if (!Number.isSafeInteger(input.amountCents) || input.amountCents <= 0) {
    throw new Error("The USD amount for Paystack checkout is invalid.");
  }
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: input.email,
      amount: input.amountCents,
      currency: "USD",
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: { order_number: input.orderNumber },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const result = await response.json() as {
    status?: boolean;
    message?: string;
    data?: { authorization_url?: string; reference?: string };
  };
  if (
    !response.ok ||
    result.status !== true ||
    !result.data?.authorization_url ||
    result.data.reference !== input.reference
  ) {
    throw new Error(`Paystack could not initialize the transaction: ${result.message ?? response.statusText}`);
  }
  return result.data;
}

export type PaystackTransaction = {
  id: number;
  status: string;
  reference: string;
  amount: number;
  currency: string;
};

export async function verifyPaystackTransaction(reference: string): Promise<PaystackTransaction> {
  requireConfiguration("PAYSTACK_SECRET_KEY");
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}` },
      signal: AbortSignal.timeout(15_000),
    },
  );
  const result = await response.json() as {
    status?: boolean;
    message?: string;
    data?: Partial<PaystackTransaction>;
  };
  const transaction = result.data;
  if (
    !response.ok ||
    result.status !== true ||
    !transaction ||
    typeof transaction.id !== "number" ||
    !Number.isSafeInteger(transaction.id) ||
    typeof transaction.status !== "string" ||
    typeof transaction.reference !== "string" ||
    typeof transaction.amount !== "number" ||
    !Number.isSafeInteger(transaction.amount) ||
    typeof transaction.currency !== "string"
  ) {
    throw new Error(`Paystack could not verify the transaction: ${result.message ?? response.statusText}`);
  }
  return {
    id: transaction.id,
    status: transaction.status,
    reference: transaction.reference,
    amount: transaction.amount,
    currency: transaction.currency,
  };
}

export function verifyPaystackWebhookSignature(rawBody: string, signature: string, secret: string) {
  if (!/^[\da-f]{128}$/i.test(signature)) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

function getMpesaBaseUrl() {
  return env.MPESA_ENVIRONMENT === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
}

export function normalizeMpesaPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^[17]\d{8}$/.test(digits)) return `254${digits}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return null;
}

export async function getMpesaPaymentQuote(amountCents: number) {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    throw new Error("The USD amount for M-Pesa conversion is invalid.");
  }
  const response = await fetch("https://open.er-api.com/v6/latest/USD", {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const result = await response.json() as {
    result?: string;
    time_last_update_unix?: number;
    rates?: { KES?: number };
  };
  const updatedAt = result.time_last_update_unix;
  const rate = result.rates?.KES;
  const maxAgeSeconds = 48 * 60 * 60;
  const nowSeconds = Date.now() / 1000;
  if (
    !response.ok ||
    result.result !== "success" ||
    !Number.isSafeInteger(updatedAt) ||
    !updatedAt ||
    nowSeconds - updatedAt > maxAgeSeconds ||
    updatedAt > nowSeconds + 5 * 60 ||
    !Number.isFinite(rate) ||
    !rate ||
    rate <= 0
  ) {
    throw new Error("A current USD-to-KES exchange rate is unavailable.");
  }
  const amount = Math.round((amountCents / 100) * rate);
  if (!Number.isSafeInteger(amount) || amount < 1) throw new Error("The converted M-Pesa amount is invalid.");
  return { amount, rate };
}

async function getMpesaAccessToken() {
  requireConfiguration("MPESA_CONSUMER_KEY", "MPESA_CONSUMER_SECRET");
  const credentials = Buffer.from(`${env.MPESA_CONSUMER_KEY}:${env.MPESA_CONSUMER_SECRET}`).toString("base64");
  const response = await fetch(`${getMpesaBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${credentials}` },
    signal: AbortSignal.timeout(15_000),
  });
  const result = await response.json() as { access_token?: string; errorMessage?: string };
  if (!response.ok || !result.access_token) {
    throw new Error(`M-Pesa authentication failed: ${result.errorMessage ?? response.statusText}`);
  }
  return result.access_token;
}

export async function createMpesaStkPush(input: {
  phone: string;
  amount: number;
  orderNumber: string;
  callbackUrl: string;
}) {
  requireConfiguration("MPESA_SHORTCODE", "MPESA_PASSKEY");
  const accessToken = await getMpesaAccessToken();
  const timestamp = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
  const password = Buffer.from(`${env.MPESA_SHORTCODE}${env.MPESA_PASSKEY}${timestamp}`).toString("base64");
  const response = await fetch(`${getMpesaBaseUrl()}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: env.MPESA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: env.MPESA_TRANSACTION_TYPE,
      Amount: input.amount,
      PartyA: input.phone,
      PartyB: env.MPESA_SHORTCODE,
      PhoneNumber: input.phone,
      CallBackURL: input.callbackUrl,
      AccountReference: input.orderNumber.slice(0, 12),
      TransactionDesc: "Epson Centre order",
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const result = await response.json() as {
    ResponseCode?: string;
    CheckoutRequestID?: string;
    ResponseDescription?: string;
    errorMessage?: string;
  };
  if (!response.ok || result.ResponseCode !== "0" || !result.CheckoutRequestID) {
    throw new Error(`M-Pesa could not start the payment: ${result.errorMessage ?? result.ResponseDescription ?? response.statusText}`);
  }
  return result;
}

export async function createNowPaymentsInvoice(input: {
  reference: string;
  orderNumber: string;
  amountCents: number;
  callbackUrl: string;
}) {
  requireConfiguration("NOWPAYMENTS_API_KEY");
  const siteUrl = env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const baseUrl = env.NOWPAYMENTS_ENVIRONMENT === "production"
    ? "https://api.nowpayments.io/v1"
    : "https://api-sandbox.nowpayments.io/v1";
  const response = await fetch(`${baseUrl}/invoice`, {
    method: "POST",
    headers: { "x-api-key": env.NOWPAYMENTS_API_KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({
      price_amount: input.amountCents / 100,
      price_currency: "usd",
      order_id: input.reference,
      order_description: `Epson Centre order ${input.orderNumber}`,
      ipn_callback_url: input.callbackUrl,
      success_url: `${siteUrl}/order-success?order=${encodeURIComponent(input.orderNumber)}`,
      cancel_url: `${siteUrl}/checkout?cancelled=1`,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const result = await response.json() as { invoice_url?: string; id?: string; message?: string };
  if (!response.ok || !result.invoice_url) {
    throw new Error(`NOWPayments could not create an invoice: ${result.message ?? response.statusText}`);
  }
  return result;
}

export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

function sortJson(value: JsonValue): JsonValue {
  if (Array.isArray(value)) return value.map(sortJson);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value).sort().map((key) => [key, sortJson(value[key])]),
    );
  }
  return value;
}

export function verifyNowPaymentsSignature(payload: JsonValue, signature: string) {
  requireConfiguration("NOWPAYMENTS_IPN_SECRET");
  if (!/^[\da-f]{128}$/i.test(signature)) return false;
  const expected = createHmac("sha512", env.NOWPAYMENTS_IPN_SECRET!)
    .update(JSON.stringify(sortJson(payload)))
    .digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function createPaymentSession(input: {
  orderId: string;
  orderNumber: string;
  email: string;
  items: { name: string; quantity: number; unitAmount: number }[];
}) {
  const stripe = getStripe();
  const siteUrl = env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: input.email,
    client_reference_id: input.orderId,
    metadata: { orderId: input.orderId, orderNumber: input.orderNumber },
    line_items: input.items.map((item) => ({
      quantity: item.quantity,
      price_data: {
        currency: "usd",
        unit_amount: item.unitAmount,
        product_data: { name: item.name },
      },
    })),
    success_url: `${siteUrl}/order-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/checkout?cancelled=1`,
  });
}

export function verifyPayment(rawBody: string, signature: string, secret: string) {
  return getStripe().webhooks.constructEvent(rawBody, signature, secret);
}

export async function getPaymentStatus(reference: string) {
  return getStripe().checkout.sessions.retrieve(reference);
}

export async function refundPayment(paymentIntentId: string, idempotencyKey: string) {
  return getStripe().refunds.create(
    { payment_intent: paymentIntentId },
    { idempotencyKey },
  );
}
