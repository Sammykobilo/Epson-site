import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { createAdminSession } from "@/lib/admin-auth";
import { env } from "@/lib/env";

export const runtime = "nodejs";

const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !env.ADMIN_EMAIL || !env.ADMIN_PASSWORD_HASH) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }
  const email = parsed.data.email.toLowerCase();
  const expectedEmail = env.ADMIN_EMAIL.toLowerCase();
  const supplied = Buffer.from(email);
  const expected = Buffer.from(expectedEmail);
  const emailMatches = supplied.length === expected.length && timingSafeEqual(supplied, expected);
  let passwordMatches = false;
  try {
    passwordMatches = await bcrypt.compare(parsed.data.password, env.ADMIN_PASSWORD_HASH);
  } catch (error) {
    console.error("Admin password hash configuration is invalid:", error);
    return NextResponse.json({ error: "Admin login is not configured." }, { status: 503 });
  }
  if (!emailMatches || !passwordMatches) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }
  try {
    await createAdminSession(email);
    return NextResponse.json({ message: "Signed in." });
  } catch (error) {
    console.error("Could not create admin session:", error);
    return NextResponse.json({ error: "Admin login is not configured." }, { status: 503 });
  }
}
