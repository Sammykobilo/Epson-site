import { createHash, randomBytes } from "node:crypto";
import { prisma } from "./prisma";
import { env } from "./env";
import { generateSecureDownload } from "./storage";

export function hashDownloadToken(token: string) {
  const secret = env.DOWNLOAD_TOKEN_SECRET;
  if (!secret) throw new Error("DOWNLOAD_TOKEN_SECRET is not configured");
  return createHash("sha256").update(`${secret}:${token}`).digest("hex");
}

export async function createDownloadLinks(orderId: string, regenerate = false) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { product: true } }, downloads: true },
  });
  if (!order || order.paymentStatus !== "PAID") throw new Error("Only paid orders can be fulfilled");

  const downloads = [];
  for (const item of order.items) {
    const existing = order.downloads.find((download) => download.productId === item.productId);
    let rawToken: string;
    if (existing) {
      if (regenerate || existing.deliveryStatus === "REVOKED" || existing.expiresAt <= new Date() || existing.downloadCount >= existing.maxDownloads) {
        rawToken = randomBytes(32).toString("base64url");
        const expiresAt = new Date(Date.now() + item.product.downloadExpiryDays * 86400000);
        await prisma.download.update({
          where: { id: existing.id },
          data: { tokenHash: hashDownloadToken(rawToken), expiresAt, maxDownloads: item.product.downloadLimit, downloadCount: 0, deliveryStatus: "PENDING", lastDownloadedAt: null },
        });
      } else {
        throw new Error("Download links for this order have already been created");
      }
    } else {
      rawToken = randomBytes(32).toString("base64url");
      const expiresAt = new Date(Date.now() + item.product.downloadExpiryDays * 86400000);
      await prisma.download.create({
        data: {
          orderId,
          productId: item.productId,
          customerEmail: order.customerEmail,
          tokenHash: hashDownloadToken(rawToken),
          maxDownloads: item.product.downloadLimit || env.DOWNLOAD_LIMIT,
          expiresAt,
        },
      });
    }
    downloads.push({
      productName: item.product.name,
      url: `${env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/api/download/${rawToken}`,
    });
  }
  return downloads;
}

export async function getAuthorizedDownload(token: string) {
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return null;
  const tokenHash = hashDownloadToken(token);
  const download = await prisma.download.findUnique({
    where: { tokenHash },
    include: { order: true, product: true },
  });
  if (!download || download.order.paymentStatus !== "PAID" || download.deliveryStatus === "REVOKED") return null;
  if (download.expiresAt <= new Date() || download.downloadCount >= download.maxDownloads) return null;
  if (!download.product.digitalFileKey || !download.product.digitalFileName) return null;

  const url = await generateSecureDownload(download.product.digitalFileKey, download.product.digitalFileName);
  const now = new Date();
  const claimed = await prisma.$transaction(async (transaction) => {
    const updated = await transaction.download.updateMany({
      where: {
        id: download.id,
        order: { paymentStatus: "PAID" },
        deliveryStatus: { not: "REVOKED" },
        expiresAt: { gt: now },
        downloadCount: { lt: download.maxDownloads },
      },
      data: { downloadCount: { increment: 1 }, lastDownloadedAt: now, deliveryStatus: "DELIVERED" },
    });
    if (updated.count !== 1) return false;
    await transaction.downloadEvent.create({
      data: {
        downloadId: download.id,
        orderId: download.orderId,
        productId: download.productId,
        customerEmail: download.customerEmail,
        downloadedAt: now,
      },
    });
    return true;
  });
  if (!claimed) return null;
  return {
    url,
    fileName: download.product.digitalFileName,
  };
}
