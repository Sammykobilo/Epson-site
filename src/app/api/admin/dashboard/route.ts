import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const [paidOrders, pendingOrders, failedOrders, downloads, products, recentOrders, paidTotals] = await Promise.all([
      prisma.order.count({ where: { paymentStatus: "PAID" } }),
      prisma.order.count({ where: { paymentStatus: "PENDING" } }),
      prisma.order.count({ where: { paymentStatus: "FAILED" } }),
      prisma.download.count(),
      prisma.product.findMany({ select: { id: true, name: true, slug: true, printerModel: true, priceCents: true, digitalFileName: true, digitalFileSize: true, downloadLimit: true, downloadExpiryDays: true, isPublished: true }, orderBy: { printerModel: "asc" } }),
      prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 12, include: { items: { include: { product: { select: { name: true, printerModel: true } } } } } }),
      prisma.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { totalCents: true } }),
    ]);
    return NextResponse.json({
      stats: { paidOrders, pendingOrders, failedOrders, downloads, totalSalesCents: paidTotals._sum.totalCents ?? 0 },
      products,
      recentOrders,
    });
  } catch (error) {
    console.error("Admin dashboard query failed:", error);
    return NextResponse.json({ error: "Could not load dashboard data." }, { status: 500 });
  }
}
