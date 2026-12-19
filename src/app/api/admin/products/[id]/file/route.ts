import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { uploadDigitalFile } from "@/lib/storage";

export const runtime = "nodejs";
export const maxDuration = 60;
const MAX_FILE_SIZE = 100 * 1024 * 1024;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const { id } = await context.params;
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose a ZIP file." }, { status: 400 });
    if (!file.name.toLowerCase().endsWith(".zip") || file.size < 4 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Upload a ZIP file no larger than 100 MB." }, { status: 400 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) return NextResponse.json({ error: "The uploaded file is not a valid ZIP archive." }, { status: 400 });
    const key = `products/${product.id}/${randomUUID()}.zip`;
    await uploadDigitalFile(key, bytes, "application/zip");
    await prisma.product.update({
      where: { id: product.id },
      data: { digitalFileKey: key, digitalFileName: file.name.replace(/[^a-zA-Z0-9._-]/g, "_"), digitalFileSize: BigInt(file.size) },
    });
    return NextResponse.json({ message: "Digital file uploaded securely." });
  } catch (error) {
    console.error("Admin digital file upload failed:", error);
    return NextResponse.json({ error: "The file could not be uploaded. Check private storage configuration." }, { status: 500 });
  }
}
