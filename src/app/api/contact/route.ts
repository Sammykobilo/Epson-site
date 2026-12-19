import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";

export const runtime = "nodejs";

const schema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  orderNumber: z.string().trim().max(80).optional(),
  subject: z.string().trim().min(1).max(120),
  message: z.string().trim().min(10).max(5000),
});

export async function POST(request: Request) {
  try {
    if (!env.DATABASE_URL) return NextResponse.json({ error: "Support messaging is temporarily unavailable." }, { status: 503 });
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Please check your contact details and message." }, { status: 400 });
    await prisma.contactMessage.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        orderReference: parsed.data.orderNumber || null,
        subject: parsed.data.subject,
        message: parsed.data.message,
      },
    });
    return NextResponse.json({ message: "Your message has been received." }, { status: 201 });
  } catch (error) {
    console.error("Could not save contact message:", error);
    return NextResponse.json({ error: "We could not send your message. Please try again later." }, { status: 500 });
  }
}
