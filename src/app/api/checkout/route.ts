import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createMpesaStkPush,
  createNowPaymentsInvoice,
  createPaymentSession,
  initializePaystackTransaction,
  getAvailablePaymentProviders,
  getMpesaPaymentQuote,
  normalizeMpesaPhone,
  type PaymentProvider,
} from "@/lib/payments";
import { env } from "@/lib/env";
import { getFileMetadata } from "@/lib/storage";

export const runtime = "nodejs";

const checkoutSchema = z.object({
  email: z.string().email().max(254),
  provider: z.enum(["stripe", "paystack", "mpesa", "nowpayments"]).default("stripe"),
  phone: z.string().max(30).optional(),
  items: z.array(z.object({
    slug: z.string().min(1).max(100),
    quantity: z.number().int().min(1).max(20),
  })).min(1).max(21),
});

export async function POST(request: Request) {
  try {
    if (!env.DATABASE_URL) return NextResponse.json({ error: "Secure checkout is not configured yet. Please try again later." }, { status: 503 });
    const parsed = checkoutSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Enter a valid email and choose at least one product." }, { status: 400 });
    const provider = parsed.data.provider as PaymentProvider;
    if (!getAvailablePaymentProviders().includes(provider)) {
      return NextResponse.json({ error: "That payment option is not configured. Please choose another option." }, { status: 503 });
    }
    const phone = provider === "mpesa" ? normalizeMpesaPhone(parsed.data.phone ?? "") : null;
    if (provider === "mpesa" && !phone) {
      return NextResponse.json({ error: "Enter a valid Kenyan M-Pesa phone number." }, { status: 400 });
    }
    const unique = new Map<string, number>();
    for (const item of parsed.data.items) unique.set(item.slug, (unique.get(item.slug) ?? 0) + item.quantity);
    const selected = [...unique].map(([slug, quantity]) => ({ slug, quantity }));
    if (selected.some((item) => item.quantity > 20)) return NextResponse.json({ error: "A product quantity cannot exceed 20." }, { status: 400 });

    const dbProducts = await prisma.product.findMany({
      where: { slug: { in: selected.map((item) => item.slug) }, isPublished: true },
    });
    if (dbProducts.length !== selected.length) return NextResponse.json({ error: "One or more products are unavailable." }, { status: 400 });
    const fileKeys = dbProducts
      .map((product) => product.digitalFileKey)
      .filter((key): key is string => key !== null);
    if (fileKeys.length !== dbProducts.length || dbProducts.some((product) => !product.digitalFileName)) {
      return NextResponse.json({ error: "A selected product is temporarily unavailable. Please choose another product." }, { status: 409 });
    }
    try {
      await Promise.all(fileKeys.map((key) => getFileMetadata(key)));
    } catch (storageError) {
      console.error("Checkout product file could not be verified in private storage:", storageError);
      return NextResponse.json({ error: "A selected product is temporarily unavailable. Please choose another product." }, { status: 409 });
    }
    const productIds = dbProducts.map((product) => product.id);
    const configuredCount = await prisma.$transaction(
      productIds.map((id) => prisma.product.count({ where: { id, digitalFileKey: { not: null }, digitalFileName: { not: null }, isPublished: true } })),
    );
    if (configuredCount.some((count) => count !== 1)) {
      return NextResponse.json({ error: "A selected product is temporarily unavailable. Please choose another product." }, { status: 409 });
    }

    const rows = selected.map((item) => {
      const product = dbProducts.find((candidate) => candidate.slug === item.slug)!;
      return { product, quantity: item.quantity };
    });
    const totalCents = rows.reduce((total, row) => total + row.product.priceCents * row.quantity, 0);
    if (!Number.isSafeInteger(totalCents) || totalCents <= 0) return NextResponse.json({ error: "Invalid order total." }, { status: 400 });
    const mpesaQuote = provider === "mpesa" ? await getMpesaPaymentQuote(totalCents) : null;
    const orderNumber = `EC${Date.now().toString().slice(-7)}${randomBytes(2).toString("hex").toUpperCase()}`;
    const order = await prisma.order.create({
      data: {
        orderNumber,
        customerEmail: parsed.data.email.toLowerCase(),
        totalCents,
        currency: "USD",
        items: { create: rows.map(({ product, quantity }) => ({ productId: product.id, quantity, unitPriceCents: product.priceCents })) },
      },
    });
    if (provider === "stripe") {
      const session = await createPaymentSession({
        orderId: order.id,
        orderNumber,
        email: order.customerEmail,
        items: rows.map(({ product, quantity }) => ({ name: product.name, quantity, unitAmount: product.priceCents })),
      });
      if (!session.url) throw new Error("Payment provider did not return a checkout URL");
      await prisma.$transaction([
        prisma.payment.create({
          data: { orderId: order.id, provider, reference: session.id, amountCents: totalCents, currency: "USD" },
        }),
        prisma.order.update({ where: { id: order.id }, data: { paymentReference: session.id } }),
      ]);
      return NextResponse.json({ url: session.url }, { status: 201 });
    }

    const reference = randomBytes(32).toString("hex");
    const amountKes = mpesaQuote?.amount;
    await prisma.$transaction([
      prisma.payment.create({
        data: {
          orderId: order.id,
          provider,
          reference,
          amountCents: totalCents,
          currency: "USD",
          ...(mpesaQuote ? { providerAmount: mpesaQuote.amount, providerCurrency: "KES" } : {}),
        },
      }),
      prisma.order.update({ where: { id: order.id }, data: { paymentReference: reference } }),
    ]);

    if (provider === "mpesa") {
      if (!amountKes) throw new Error("M-Pesa exchange rate was not available.");
      const siteUrl = env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
      await createMpesaStkPush({
        phone: phone!,
        amount: amountKes,
        orderNumber,
        callbackUrl: `${siteUrl}/api/payments/mpesa/callback/${reference}`,
      });
      return NextResponse.json({
        status: "pending",
        orderNumber,
        message: `An M-Pesa payment request for KES ${amountKes.toLocaleString("en-KE")} was sent to ${phone}. Approve it on your phone to complete your order.`,
      }, { status: 201 });
    }

    const siteUrl = env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    if (provider === "paystack") {
      const transaction = await initializePaystackTransaction({
        email: order.customerEmail,
        reference,
        amountCents: totalCents,
        orderNumber,
        callbackUrl: `${siteUrl}/order-success?order=${encodeURIComponent(orderNumber)}`,
      });
      return NextResponse.json({ url: transaction.authorization_url }, { status: 201 });
    }

    const invoice = await createNowPaymentsInvoice({
      reference,
      orderNumber,
      amountCents: totalCents,
      callbackUrl: `${siteUrl}/api/payments/nowpayments/ipn`,
    });
    return NextResponse.json({ url: invoice.invoice_url }, { status: 201 });
  } catch (error) {
    console.error("Checkout initialization failed:", error);
    return NextResponse.json({ error: "We could not start checkout. Please try again." }, { status: 500 });
  }
}
