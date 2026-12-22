import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { detectProductArchiveFormat, getProductArchiveModels } from "@/lib/product-archives";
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
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose a ZIP or RAR archive." }, { status: 400 });
    if (file.size < 4 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Upload an archive no larger than 100 MB." }, { status: 400 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const format = detectProductArchiveFormat(file.name, bytes.subarray(0, 8));
    if (!format) return NextResponse.json({ error: "The file extension and ZIP/RAR archive signature must match." }, { status: 400 });
    const targetModels = getProductArchiveModels(file.name, product.printerModel);
    if (!targetModels.includes(product.printerModel)) {
      return NextResponse.json({ error: `This archive is mapped to ${targetModels.join(", ")}. Select one of those products to upload it.` }, { status: 400 });
    }
    const targetProducts = await prisma.product.findMany({
      where: { printerModel: { in: [...targetModels] } },
      select: { id: true, printerModel: true },
    });
    const missingModels = targetModels.filter((model) => !targetProducts.some((target) => target.printerModel === model));
    if (missingModels.length) {
      return NextResponse.json({ error: `Add these product records before uploading the shared archive: ${missingModels.join(", ")}.` }, { status: 409 });
    }
    const key = targetProducts.length > 1
      ? `products/shared/${randomUUID()}.${format}`
      : `products/${product.id}/${randomUUID()}.${format}`;
    await uploadDigitalFile(key, bytes, format === "zip" ? "application/zip" : "application/vnd.rar");
    await prisma.product.updateMany({
      where: { id: { in: targetProducts.map((target) => target.id) } },
      data: { digitalFileKey: key, digitalFileName: file.name.replace(/[^a-zA-Z0-9._-]/g, "_"), digitalFileSize: BigInt(file.size) },
    });
    return NextResponse.json({ message: `Archive uploaded securely for ${targetModels.map((model) => `Epson ${model}`).join(", ")}.` });
  } catch (error) {
    console.error("Admin digital file upload failed:", error);
    return NextResponse.json({ error: "The file could not be uploaded. Check private storage configuration." }, { status: 500 });
  }
}
