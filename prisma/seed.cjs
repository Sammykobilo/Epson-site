/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const models = [
  ["TX550W", "TX"], ["SX510W", "SX"], ["L3111", "L"], ["L3110", "L"],
  ["L3150", "L"], ["L3315", "L"], ["L3116", "L"], ["L130", "L"],
  ["L220", "L"], ["L310", "L"], ["L360", "L"], ["L365", "L"],
  ["L375", "L"], ["L200", "L"], ["L380", "L"], ["L381", "L"],
  ["L382", "L"], ["L383", "L"], ["L385", "L"], ["L485", "L"],
  ["PX660", "PX"],
];

async function main() {
  for (const [model, series] of models) {
    const slug = `epson-${model.toLowerCase()}-resetter`;
    const name = `Epson ${model} Resetter Adjustment Program`;
    await prisma.product.upsert({
      where: { printerModel: model },
      update: { name, slug, series, isPublished: true },
      create: {
        name,
        slug,
        printerModel: model,
        series,
        description: `Digital adjustment program listing for the Epson ${model}. Check compatibility and included instructions before purchase.`,
        shortDescription: `Model-specific Epson ${model} resetter and adjustment program information.`,
        priceCents: 1000,
        currency: "USD",
        downloadLimit: 3,
        downloadExpiryDays: 7,
        seoTitle: `Epson ${model} Resetter & Adjustment Program | Epson Centre`,
        seoDescription: `Review Epson ${model} resetter compatibility, maintenance guidance, and digital delivery details.`,
        isPublished: true,
      },
    });
  }
  console.log(`Seeded ${models.length} Epson Centre products. Digital ZIP files remain unset until uploaded by an administrator.`);
}

main()
  .catch((error) => {
    console.error("Product seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
