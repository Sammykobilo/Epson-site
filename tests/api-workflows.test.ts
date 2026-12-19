import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  env: {
    DATABASE_URL: "postgresql://test" as string | undefined,
    STRIPE_SECRET_KEY: "sk_test" as string | undefined,
    STRIPE_WEBHOOK_SECRET: "whsec_test" as string | undefined,
    PAYSTACK_SECRET_KEY: undefined as string | undefined,
    MPESA_CONSUMER_KEY: undefined as string | undefined,
    MPESA_CONSUMER_SECRET: undefined as string | undefined,
    MPESA_SHORTCODE: undefined as string | undefined,
    MPESA_PASSKEY: undefined as string | undefined,
    NOWPAYMENTS_API_KEY: undefined as string | undefined,
    NOWPAYMENTS_PUBLIC_KEY: undefined as string | undefined,
    NOWPAYMENTS_IPN_SECRET: undefined as string | undefined,
  },
  prisma: {
    product: { findMany: vi.fn(), count: vi.fn() },
    order: { create: vi.fn(), findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    payment: { create: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
    $transaction: vi.fn(),
  },
  createPaymentSession: vi.fn(),
  initializePaystackTransaction: vi.fn(),
  verifyPaystackTransaction: vi.fn(),
  verifyPaystackWebhookSignature: vi.fn(),
  createMpesaStkPush: vi.fn(),
  createNowPaymentsInvoice: vi.fn(),
  getAvailablePaymentProviders: vi.fn(),
  getMpesaPaymentQuote: vi.fn(),
  normalizeMpesaPhone: vi.fn(),
  verifyNowPaymentsSignature: vi.fn(),
  verifyPayment: vi.fn(),
  confirmExternalPayment: vi.fn(),
  failPendingPayment: vi.fn(),
  sendDigitalProductEmail: vi.fn(),
  createDownloadLinks: vi.fn(),
  getAuthorizedDownload: vi.fn(),
  getFileMetadata: vi.fn(),
}));

vi.mock("@/lib/env", () => ({ env: mocks.env }));
vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/payments", () => ({
  createPaymentSession: mocks.createPaymentSession,
  initializePaystackTransaction: mocks.initializePaystackTransaction,
  verifyPaystackTransaction: mocks.verifyPaystackTransaction,
  verifyPaystackWebhookSignature: mocks.verifyPaystackWebhookSignature,
  createMpesaStkPush: mocks.createMpesaStkPush,
  createNowPaymentsInvoice: mocks.createNowPaymentsInvoice,
  getAvailablePaymentProviders: mocks.getAvailablePaymentProviders,
  getMpesaPaymentQuote: mocks.getMpesaPaymentQuote,
  normalizeMpesaPhone: mocks.normalizeMpesaPhone,
  verifyNowPaymentsSignature: mocks.verifyNowPaymentsSignature,
  verifyPayment: mocks.verifyPayment,
}));
vi.mock("@/lib/payment-confirmation", () => ({
  confirmExternalPayment: mocks.confirmExternalPayment,
  failPendingPayment: mocks.failPendingPayment,
}));
vi.mock("@/lib/email", () => ({ sendDigitalProductEmail: mocks.sendDigitalProductEmail }));
vi.mock("@/lib/downloads", () => ({
  createDownloadLinks: mocks.createDownloadLinks,
  getAuthorizedDownload: mocks.getAuthorizedDownload,
}));
vi.mock("@/lib/storage", () => ({ getFileMetadata: mocks.getFileMetadata }));

import { POST as checkout } from "@/app/api/checkout/route";
import { GET as download } from "@/app/api/download/[token]/route";
import { POST as webhook } from "@/app/api/payments/webhook/route";
import { POST as mpesaCallback } from "@/app/api/payments/mpesa/callback/[token]/route";
import { POST as nowPaymentsIpn } from "@/app/api/payments/nowpayments/ipn/route";
import { POST as paystackWebhook } from "@/app/api/payments/paystack/webhook/route";

const product = {
  id: "product-1",
  slug: "epson-l3110-resetter",
  name: "Epson L3110 Resetter",
  priceCents: 1000,
  digitalFileKey: "private/l3110.zip",
  digitalFileName: "l3110.zip",
};

const paidOrder = {
  id: "order-1",
  orderNumber: "EC1234567ABCD",
  customerEmail: "customer@example.com",
  totalCents: 1000,
  currency: "USD",
  paymentStatus: "PENDING",
  paymentReference: "cs_test_1",
};

function request(body: unknown, url = "http://localhost/api/checkout") {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function webhookRequest() {
  return new Request("http://localhost/api/payments/webhook", {
    method: "POST",
    headers: { "stripe-signature": "sig_test" },
    body: "signed-payload",
  });
}

describe("checkout route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(mocks.env, {
      DATABASE_URL: "postgresql://test",
      STRIPE_SECRET_KEY: "sk_test",
      STRIPE_WEBHOOK_SECRET: "whsec_test",
      PAYSTACK_SECRET_KEY: undefined,
      MPESA_CONSUMER_KEY: undefined,
      MPESA_CONSUMER_SECRET: undefined,
      MPESA_SHORTCODE: undefined,
      MPESA_PASSKEY: undefined,
      NOWPAYMENTS_API_KEY: undefined,
      NOWPAYMENTS_PUBLIC_KEY: undefined,
      NOWPAYMENTS_IPN_SECRET: undefined,
    });
    mocks.getAvailablePaymentProviders.mockReturnValue(["stripe"]);
    mocks.normalizeMpesaPhone.mockImplementation((phone: string) => phone === "0712345678" ? "254712345678" : null);
  });

  it("rejects requests when checkout is not configured", async () => {
    mocks.env.DATABASE_URL = undefined as never;

    const response = await checkout(request({ email: "customer@example.com", items: [{ slug: product.slug, quantity: 1 }] }));

    expect(response.status).toBe(503);
    expect(mocks.prisma.product.findMany).not.toHaveBeenCalled();
  });

  it("rejects invalid email and empty carts before database access", async () => {
    const response = await checkout(request({ email: "not-an-email", items: [] }));

    expect(response.status).toBe(400);
    expect(mocks.prisma.product.findMany).not.toHaveBeenCalled();
  });

  it("rejects repeated cart lines whose combined quantity exceeds the limit", async () => {
    const response = await checkout(request({
      email: "customer@example.com",
      items: [{ slug: product.slug, quantity: 11 }, { slug: product.slug, quantity: 10 }],
    }));

    expect(response.status).toBe(400);
    expect(mocks.prisma.product.findMany).not.toHaveBeenCalled();
  });

  it("rejects unpublished or unknown products", async () => {
    mocks.prisma.product.findMany.mockResolvedValue([]);

    const response = await checkout(request({ email: "customer@example.com", items: [{ slug: product.slug, quantity: 1 }] }));

    expect(response.status).toBe(400);
    expect(mocks.createPaymentSession).not.toHaveBeenCalled();
  });

  it("does not allow checkout when a product has no configured private file", async () => {
    mocks.prisma.product.findMany.mockResolvedValue([{ ...product, digitalFileKey: null }]);

    const response = await checkout(request({ email: "customer@example.com", items: [{ slug: product.slug, quantity: 1 }] }));

    expect(response.status).toBe(409);
    expect(mocks.getFileMetadata).not.toHaveBeenCalled();
    expect(mocks.createPaymentSession).not.toHaveBeenCalled();
  });

  it("keeps checkout closed when private storage cannot verify a product file", async () => {
    mocks.prisma.product.findMany.mockResolvedValue([product]);
    mocks.getFileMetadata.mockRejectedValue(new Error("private storage unavailable"));

    const response = await checkout(request({ email: "customer@example.com", items: [{ slug: product.slug, quantity: 1 }] }));

    expect(response.status).toBe(409);
    expect(mocks.prisma.order.create).not.toHaveBeenCalled();
    expect(mocks.createPaymentSession).not.toHaveBeenCalled();
  });

  it("creates an order using server product pricing after private-file verification", async () => {
    mocks.prisma.product.findMany.mockResolvedValue([product]);
    mocks.getFileMetadata.mockResolvedValue({ size: 128 });
    mocks.prisma.$transaction.mockResolvedValue([1]);
    mocks.prisma.order.create.mockResolvedValue({ ...paidOrder, customerEmail: "customer@example.com" });
    mocks.createPaymentSession.mockResolvedValue({ id: "cs_test_1", url: "https://checkout.stripe.test/session" });

    const response = await checkout(request({
      email: "Customer@Example.com",
      items: [{ slug: product.slug, quantity: 2, priceCents: 1 }],
    }));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ url: "https://checkout.stripe.test/session" });
    expect(mocks.prisma.order.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        customerEmail: "customer@example.com",
        totalCents: 2000,
      }),
    }));
    expect(mocks.createPaymentSession).toHaveBeenCalledWith(expect.objectContaining({
      email: "customer@example.com",
      items: [{ name: product.name, quantity: 2, unitAmount: 1000 }],
    }));
    expect(mocks.prisma.payment.create).toHaveBeenCalled();
  });

  it("starts an M-Pesa request using the server-calculated total and a private callback reference", async () => {
    mocks.getAvailablePaymentProviders.mockReturnValue(["mpesa"]);
    mocks.prisma.product.findMany.mockResolvedValue([product]);
    mocks.getFileMetadata.mockResolvedValue({ size: 128 });
    mocks.prisma.$transaction.mockResolvedValue([1]);
    mocks.prisma.order.create.mockResolvedValue({ ...paidOrder, customerEmail: "customer@example.com" });
    mocks.getMpesaPaymentQuote.mockResolvedValue({ amount: 1300, rate: 130 });
    mocks.createMpesaStkPush.mockResolvedValue({ CheckoutRequestID: "ws_CO_test" });

    const response = await checkout(request({
      email: "customer@example.com",
      provider: "mpesa",
      phone: "0712345678",
      items: [{ slug: product.slug, quantity: 1 }],
    }));

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ status: "pending", message: expect.stringContaining("KES 1,300") });
    expect(mocks.createMpesaStkPush).toHaveBeenCalledWith(expect.objectContaining({
      phone: "254712345678",
      amount: 1300,
      callbackUrl: expect.stringMatching(/\/api\/payments\/mpesa\/callback\/[\da-f]{64}$/),
    }));
    expect(mocks.prisma.payment.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        provider: "mpesa",
        amountCents: 1000,
        currency: "USD",
        providerAmount: 1300,
        providerCurrency: "KES",
      }),
    }));
  });

  it("starts a NOWPayments invoice with a signed callback correlation reference", async () => {
    mocks.getAvailablePaymentProviders.mockReturnValue(["nowpayments"]);
    mocks.prisma.product.findMany.mockResolvedValue([product]);
    mocks.getFileMetadata.mockResolvedValue({ size: 128 });
    mocks.prisma.$transaction.mockResolvedValue([1]);
    mocks.prisma.order.create.mockResolvedValue({ ...paidOrder, customerEmail: "customer@example.com" });
    mocks.createNowPaymentsInvoice.mockResolvedValue({ invoice_url: "https://nowpayments.example/invoice" });

    const response = await checkout(request({
      email: "customer@example.com",
      provider: "nowpayments",
      items: [{ slug: product.slug, quantity: 1 }],
    }));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ url: "https://nowpayments.example/invoice" });
    expect(mocks.createNowPaymentsInvoice).toHaveBeenCalledWith(expect.objectContaining({
      amountCents: 1000,
      callbackUrl: "http://localhost:3000/api/payments/nowpayments/ipn",
    }));
    expect(mocks.prisma.payment.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ provider: "nowpayments", amountCents: 1000, currency: "USD" }),
    }));
  });

  it("initializes Paystack with the server-calculated USD amount and order callback", async () => {
    mocks.getAvailablePaymentProviders.mockReturnValue(["paystack"]);
    mocks.env.PAYSTACK_SECRET_KEY = "sk_test_paystack";
    mocks.prisma.product.findMany.mockResolvedValue([product]);
    mocks.getFileMetadata.mockResolvedValue({ size: 128 });
    mocks.prisma.$transaction.mockResolvedValue([1]);
    mocks.prisma.order.create.mockResolvedValue({ ...paidOrder, customerEmail: "customer@example.com" });
    mocks.initializePaystackTransaction.mockResolvedValue({ authorization_url: "https://checkout.paystack.test/authorize" });

    const response = await checkout(request({
      email: "customer@example.com",
      provider: "paystack",
      items: [{ slug: product.slug, quantity: 1 }],
    }));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ url: "https://checkout.paystack.test/authorize" });
    expect(mocks.initializePaystackTransaction).toHaveBeenCalledWith(expect.objectContaining({
      email: "customer@example.com",
      amountCents: 1000,
      callbackUrl: expect.stringMatching(/\/order-success\?order=EC/),
    }));
    expect(mocks.prisma.payment.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ provider: "paystack", amountCents: 1000, currency: "USD" }),
    }));
  });
});

describe("payment webhook route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(mocks.env, {
      DATABASE_URL: "postgresql://test",
      STRIPE_SECRET_KEY: "sk_test",
      STRIPE_WEBHOOK_SECRET: "whsec_test",
    });
  });

  it("rejects unsigned or unconfigured webhook requests", async () => {
    mocks.env.STRIPE_WEBHOOK_SECRET = undefined;

    const response = await webhook(webhookRequest());

    expect(response.status).toBe(503);
    expect(mocks.verifyPayment).not.toHaveBeenCalled();
  });

  it("rejects invalid webhook signatures", async () => {
    mocks.verifyPayment.mockImplementation(() => {
      throw new Error("invalid signature");
    });

    const response = await webhook(webhookRequest());

    expect(response.status).toBe(400);
    expect(mocks.prisma.order.findUnique).not.toHaveBeenCalled();
  });

  it("ignores unrelated event types", async () => {
    mocks.verifyPayment.mockReturnValue({
      id: "evt_unrelated",
      type: "customer.updated",
      data: { object: {} },
    });

    const response = await webhook(webhookRequest());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ received: true });
    expect(mocks.prisma.order.findUnique).not.toHaveBeenCalled();
  });

  it("requires the payment amount and currency to match the order", async () => {
    mocks.verifyPayment.mockReturnValue({
      id: "evt_paid",
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_1", payment_status: "paid", currency: "usd", amount_total: 999, metadata: { orderId: paidOrder.id } } },
    });
    mocks.prisma.order.findUnique.mockResolvedValue(paidOrder);

    const response = await webhook(webhookRequest());

    expect(response.status).toBe(400);
    expect(mocks.createDownloadLinks).not.toHaveBeenCalled();
    expect(mocks.sendDigitalProductEmail).not.toHaveBeenCalled();
  });

  it("fulfills a verified payment exactly once and emails secure download links", async () => {
    mocks.verifyPayment.mockReturnValue({
      id: "evt_paid",
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_1", payment_status: "paid", currency: "usd", amount_total: 1000, metadata: { orderId: paidOrder.id } } },
    });
    mocks.prisma.order.findUnique.mockResolvedValue(paidOrder);
    mocks.prisma.$transaction.mockImplementation(async (callback: (transaction: unknown) => Promise<unknown>) => {
      const transaction = {
        order: {
          findUnique: vi.fn().mockResolvedValue({ paymentStatus: "PENDING" }),
          updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        },
        payment: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      };
      return callback(transaction);
    });
    const links = [{ productName: product.name, url: "https://epson.example/api/download/secure-token" }];
    mocks.createDownloadLinks.mockResolvedValue(links);
    mocks.sendDigitalProductEmail.mockResolvedValue(undefined);
    mocks.prisma.order.update.mockResolvedValue({});

    const response = await webhook(webhookRequest());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ received: true });
    expect(mocks.createDownloadLinks).toHaveBeenCalledWith(paidOrder.id);
    expect(mocks.sendDigitalProductEmail).toHaveBeenCalledWith({
      email: paidOrder.customerEmail,
      orderNumber: paidOrder.orderNumber,
      lines: links,
      totalCents: paidOrder.totalCents,
    });
    expect(mocks.prisma.order.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ fulfillmentStatus: "DELIVERED" }),
    }));
  });

  it("does not deliver a duplicate successful payment event twice", async () => {
    mocks.verifyPayment.mockReturnValue({
      id: "evt_duplicate",
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_1", payment_status: "paid", currency: "usd", amount_total: 1000, metadata: { orderId: paidOrder.id } } },
    });
    mocks.prisma.order.findUnique.mockResolvedValue(paidOrder);
    mocks.prisma.$transaction.mockImplementation(async (callback: (transaction: unknown) => Promise<unknown>) => callback({
      order: { findUnique: vi.fn().mockResolvedValue({ paymentStatus: "PENDING" }), updateMany: vi.fn() },
      payment: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
    }));

    const response = await webhook(webhookRequest());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ received: true, duplicate: true });
    expect(mocks.createDownloadLinks).not.toHaveBeenCalled();
    expect(mocks.sendDigitalProductEmail).not.toHaveBeenCalled();
  });

  it("records an expired checkout as cancelled without fulfillment", async () => {
    mocks.verifyPayment.mockReturnValue({
      id: "evt_expired",
      type: "checkout.session.expired",
      data: { object: { id: "cs_test_1", metadata: { orderId: paidOrder.id } } },
    });
    mocks.prisma.order.findUnique.mockResolvedValue(paidOrder);
    const transactionOrderUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
    mocks.prisma.$transaction.mockImplementation(async (callback: (transaction: unknown) => Promise<unknown>) => callback({
      order: { updateMany: transactionOrderUpdateMany },
      payment: { findUnique: vi.fn().mockResolvedValue(null), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    }));

    const response = await webhook(webhookRequest());

    expect(response.status).toBe(200);
    expect(transactionOrderUpdateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: { paymentStatus: "CANCELLED" },
    }));
    expect(mocks.createDownloadLinks).not.toHaveBeenCalled();
  });

  it("records delivery failure for a paid order so an administrator can retry it", async () => {
    mocks.verifyPayment.mockReturnValue({
      id: "evt_paid_email_failure",
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_1", payment_status: "paid", currency: "usd", amount_total: 1000, metadata: { orderId: paidOrder.id } } },
    });
    mocks.prisma.order.findUnique.mockResolvedValue(paidOrder);
    mocks.prisma.$transaction.mockImplementation(async (callback: (transaction: unknown) => Promise<unknown>) => callback({
      order: {
        findUnique: vi.fn().mockResolvedValue({ paymentStatus: "PENDING" }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      payment: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    }));
    mocks.createDownloadLinks.mockResolvedValue([{ productName: product.name, url: "https://epson.example/api/download/secure-token" }]);
    mocks.sendDigitalProductEmail.mockRejectedValue(new Error("email provider unavailable"));
    mocks.prisma.order.update.mockResolvedValue({});

    const response = await webhook(webhookRequest());

    expect(response.status).toBe(200);
    expect(mocks.prisma.order.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { fulfillmentStatus: "EMAIL_FAILED" },
    }));
  });
});

describe("external payment callbacks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(mocks.env, {
      DATABASE_URL: "postgresql://test",
      PAYSTACK_SECRET_KEY: undefined,
      NOWPAYMENTS_IPN_SECRET: "ipn_test_secret",
    });
  });

  it("accepts a matching M-Pesa payment callback for the pending order", async () => {
    mocks.prisma.payment.findUnique.mockResolvedValue({
      orderId: paidOrder.id,
      provider: "mpesa",
      amountCents: 1000,
      currency: "USD",
      providerAmount: 1300,
      providerCurrency: "KES",
      order: { paymentReference: "a".repeat(64) },
    });

    const response = await mpesaCallback(new Request("http://localhost/api/payments/mpesa/callback/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        Body: { stkCallback: {
          CheckoutRequestID: "ws_CO_test",
          ResultCode: 0,
          CallbackMetadata: { Item: [
            { Name: "Amount", Value: 1300 },
            { Name: "MpesaReceiptNumber", Value: "QWE123456" },
          ] },
        } },
      }),
    }), { params: Promise.resolve({ token: "a".repeat(64) }) });

    expect(response.status).toBe(200);
    expect(mocks.confirmExternalPayment).toHaveBeenCalledWith(expect.objectContaining({
      provider: "mpesa",
      eventId: "mpesa:QWE123456",
      amountCents: 1000,
    }));
  });

  it("verifies NOWPayments IPNs before confirming a payment", async () => {
    mocks.verifyNowPaymentsSignature.mockReturnValue(true);
    mocks.prisma.payment.findUnique.mockResolvedValue({
      orderId: paidOrder.id,
      provider: "nowpayments",
      amountCents: 1000,
      currency: "USD",
      order: { paymentReference: "invoice-reference" },
    });

    const response = await nowPaymentsIpn(new Request("http://localhost/api/payments/nowpayments/ipn", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-nowpayments-sig": "a".repeat(128) },
      body: JSON.stringify({
        order_id: "invoice-reference",
        payment_id: 12345,
        payment_status: "finished",
        price_amount: 10,
        price_currency: "USD",
      }),
    }));

    expect(response.status).toBe(200);
    expect(mocks.confirmExternalPayment).toHaveBeenCalledWith(expect.objectContaining({
      provider: "nowpayments",
      eventId: "nowpayments:12345:finished",
      amountCents: 1000,
      currency: "USD",
    }));
  });

  it("rejects an unsigned NOWPayments IPN", async () => {
    mocks.verifyNowPaymentsSignature.mockReturnValue(false);

    const response = await nowPaymentsIpn(new Request("http://localhost/api/payments/nowpayments/ipn", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-nowpayments-sig": "a".repeat(128) },
      body: JSON.stringify({ order_id: "invoice-reference", payment_status: "finished" }),
    }));

    expect(response.status).toBe(400);
    expect(mocks.prisma.payment.findUnique).not.toHaveBeenCalled();
  });

  it("verifies Paystack webhook and transaction details before confirming payment", async () => {
    mocks.env.PAYSTACK_SECRET_KEY = "sk_test_paystack";
    mocks.verifyPaystackWebhookSignature.mockReturnValue(true);
    mocks.verifyPaystackTransaction.mockResolvedValue({
      id: 12345,
      status: "success",
      reference: "paystack-reference",
      amount: 1000,
      currency: "USD",
    });
    mocks.prisma.payment.findUnique.mockResolvedValue({
      orderId: paidOrder.id,
      provider: "paystack",
      amountCents: 1000,
      currency: "USD",
      order: { paymentReference: "paystack-reference" },
    });

    const response = await paystackWebhook(new Request("http://localhost/api/payments/paystack/webhook", {
      method: "POST",
      headers: { "x-paystack-signature": "a".repeat(128) },
      body: JSON.stringify({
        event: "charge.success",
        data: { id: 12345, reference: "paystack-reference", amount: 1000, currency: "USD" },
      }),
    }));

    expect(response.status).toBe(200);
    expect(mocks.verifyPaystackTransaction).toHaveBeenCalledWith("paystack-reference");
    expect(mocks.confirmExternalPayment).toHaveBeenCalledWith({
      orderId: paidOrder.id,
      reference: "paystack-reference",
      provider: "paystack",
      eventId: "paystack:12345:success",
      amountCents: 1000,
      currency: "USD",
    });
  });

  it("rejects invalid Paystack signatures before looking up the order", async () => {
    mocks.env.PAYSTACK_SECRET_KEY = "sk_test_paystack";
    mocks.verifyPaystackWebhookSignature.mockReturnValue(false);

    const response = await paystackWebhook(new Request("http://localhost/api/payments/paystack/webhook", {
      method: "POST",
      headers: { "x-paystack-signature": "a".repeat(128) },
      body: JSON.stringify({ event: "charge.success", data: {} }),
    }));

    expect(response.status).toBe(400);
    expect(mocks.prisma.payment.findUnique).not.toHaveBeenCalled();
    expect(mocks.verifyPaystackTransaction).not.toHaveBeenCalled();
  });

  it("does not confirm a Paystack transaction when its amount differs from the order", async () => {
    mocks.env.PAYSTACK_SECRET_KEY = "sk_test_paystack";
    mocks.verifyPaystackWebhookSignature.mockReturnValue(true);
    mocks.prisma.payment.findUnique.mockResolvedValue({
      orderId: paidOrder.id,
      provider: "paystack",
      amountCents: 1000,
      currency: "USD",
      order: { paymentReference: "paystack-reference" },
    });

    const response = await paystackWebhook(new Request("http://localhost/api/payments/paystack/webhook", {
      method: "POST",
      headers: { "x-paystack-signature": "a".repeat(128) },
      body: JSON.stringify({
        event: "charge.success",
        data: { id: 12345, reference: "paystack-reference", amount: 999, currency: "USD" },
      }),
    }));

    expect(response.status).toBe(400);
    expect(mocks.verifyPaystackTransaction).not.toHaveBeenCalled();
    expect(mocks.confirmExternalPayment).not.toHaveBeenCalled();
  });
});

describe("download route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(mocks.env, { DATABASE_URL: "postgresql://test" });
  });

  it("returns unavailable when database access is not configured", async () => {
    mocks.env.DATABASE_URL = undefined as never;

    const response = await download(new Request("http://localhost/api/download/token"), { params: Promise.resolve({ token: "token" }) });

    expect(response.status).toBe(503);
    expect(mocks.getAuthorizedDownload).not.toHaveBeenCalled();
  });

  it("rejects an invalid or expired token", async () => {
    mocks.getAuthorizedDownload.mockResolvedValue(null);

    const response = await download(new Request("http://localhost/api/download/invalid"), { params: Promise.resolve({ token: "invalid" }) });

    expect(response.status).toBe(404);
  });

  it("redirects authorized downloads to private storage without caching", async () => {
    mocks.getAuthorizedDownload.mockResolvedValue({
      url: "https://private-storage.example/signed",
      fileName: "l3110.zip",
    });

    const response = await download(
      new Request("http://localhost/api/download/valid-token"),
      { params: Promise.resolve({ token: "valid-token" }) },
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://private-storage.example/signed");
    expect(response.headers.get("cache-control")).toBe("no-store, private");
  });

  it("returns a visible server error when download authorization fails unexpectedly", async () => {
    mocks.getAuthorizedDownload.mockRejectedValue(new Error("storage unavailable"));

    const response = await download(
      new Request("http://localhost/api/download/valid-token"),
      { params: Promise.resolve({ token: "valid-token" }) },
    );

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "We could not process this download. Please contact support." });
  });
});
