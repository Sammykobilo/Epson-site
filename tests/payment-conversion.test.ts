import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";

vi.mock("@/lib/env", () => ({
  env: { PAYSTACK_SECRET_KEY: "sk_test" },
  requireConfiguration: vi.fn(),
}));

import {
  getMpesaPaymentQuote,
  initializePaystackTransaction,
  verifyPaystackTransaction,
  verifyPaystackWebhookSignature,
} from "@/lib/payments";

describe("M-Pesa exchange-rate quote", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe("Paystack payments", () => {
    beforeEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    it("initializes a USD transaction using the exact order amount and reference", async () => {
      const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
        status: true,
        data: {
          authorization_url: "https://checkout.paystack.test/authorize",
          reference: "order-reference",
        },
      }), { status: 200 }));
      vi.stubGlobal("fetch", fetchMock);

      await expect(initializePaystackTransaction({
        email: "customer@example.com",
        reference: "order-reference",
        amountCents: 1250,
        orderNumber: "EC1234567ABCD",
        callbackUrl: "https://shop.example/order-success?order=EC1234567ABCD",
      })).resolves.toMatchObject({ authorization_url: "https://checkout.paystack.test/authorize" });

      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.paystack.co/transaction/initialize",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({ Authorization: "Bearer sk_test" }),
          body: JSON.stringify({
            email: "customer@example.com",
            amount: 1250,
            currency: "USD",
            reference: "order-reference",
            callback_url: "https://shop.example/order-success?order=EC1234567ABCD",
            metadata: { order_number: "EC1234567ABCD" },
          }),
        }),
      );
    });

    it("checks Paystack webhook signatures against the raw request body", () => {
      const rawBody = '{"event":"charge.success"}';
      const signature = createHmac("sha512", "sk_test").update(rawBody).digest("hex");

      expect(verifyPaystackWebhookSignature(rawBody, signature, "sk_test")).toBe(true);
      expect(verifyPaystackWebhookSignature(`${rawBody} `, signature, "sk_test")).toBe(false);
      expect(verifyPaystackWebhookSignature(rawBody, "invalid", "sk_test")).toBe(false);
    });

    it("verifies a Paystack reference using the server secret", async () => {
      const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
        status: true,
        data: { id: 12345, status: "success", reference: "order/reference", amount: 1250, currency: "USD" },
      }), { status: 200 }));
      vi.stubGlobal("fetch", fetchMock);

      await expect(verifyPaystackTransaction("order/reference")).resolves.toEqual({
        id: 12345,
        status: "success",
        reference: "order/reference",
        amount: 1250,
        currency: "USD",
      });
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.paystack.co/transaction/verify/order%2Freference",
        expect.objectContaining({ headers: { Authorization: "Bearer sk_test" } }),
      );
    });
  });

  it("uses the current USD/KES rate and rounds to whole Kenyan shillings", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      result: "success",
      time_last_update_unix: Math.floor(Date.now() / 1000),
      rates: { KES: 130.25 },
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getMpesaPaymentQuote(1000)).resolves.toEqual({ amount: 1303, rate: 130.25 });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://open.er-api.com/v6/latest/USD",
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("fails closed when the provider rate is stale", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      result: "success",
      time_last_update_unix: Math.floor(Date.now() / 1000) - 49 * 60 * 60,
      rates: { KES: 130 },
    }), { status: 200 })));

    await expect(getMpesaPaymentQuote(1000)).rejects.toThrow("A current USD-to-KES exchange rate is unavailable.");
  });

  it("fails closed when the exchange-rate service is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("unavailable", { status: 503 })));

    await expect(getMpesaPaymentQuote(1000)).rejects.toThrow();
  });
});
