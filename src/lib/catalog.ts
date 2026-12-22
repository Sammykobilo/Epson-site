export type Product = {
  model: string;
  series: "L" | "SX" | "TX" | "PX";
  slug: string;
  summary: string;
  priceCents?: number;
  available?: boolean;
};

export const products: Product[] = [
  { model: "TX550W", series: "TX", slug: "epson-tx550w-resetter", summary: "Reset and adjustment support for Epson TX550W maintenance issues." },
  { model: "SX510W", series: "SX", slug: "epson-sx510w-resetter", summary: "A model-specific resetter for Epson SX510W printer maintenance." },
  { model: "L3111", series: "L", slug: "epson-l3111-resetter", summary: "Epson L3111 resetter and adjustment program for supported maintenance tasks." },
  { model: "L3110", series: "L", slug: "epson-l3110-resetter", summary: "Epson L3110 adjustment program and guidance for waste ink counter maintenance." },
  { model: "L3150", series: "L", slug: "epson-l3150-resetter", summary: "Epson L3150 resetter support for common maintenance and counter issues." },
  { model: "L3315", series: "L", slug: "epson-l3315-resetter", summary: "Adjustment program information and reset support for the Epson L3315." },
  { model: "L3116", series: "L", slug: "epson-l3116-resetter", summary: "Model-specific Epson L3116 resetter and maintenance guidance." },
  { model: "L130", series: "L", slug: "epson-l130-resetter", summary: "Epson L130 adjustment program support for compatible maintenance tasks." },
  { model: "L220", series: "L", slug: "epson-l220-resetter", summary: "Resetter and adjustment program information for Epson L220 printers." },
  { model: "L310", series: "L", slug: "epson-l310-resetter", summary: "Epson L310 reset support and adjustment program for printer maintenance." },
  { model: "L360", series: "L", slug: "epson-l360-resetter", summary: "An Epson L360 resetter product with model-specific instructions." },
  { model: "L365", series: "L", slug: "epson-l365-resetter", summary: "Epson L365 adjustment program and waste ink counter reset information." },
  { model: "L375", series: "L", slug: "epson-l375-resetter", summary: "Epson L375 resetter with helpful maintenance guidance." },
  { model: "L200", series: "L", slug: "epson-l200-resetter", summary: "Epson L200 adjustment program support for compatible maintenance needs." },
  { model: "L380", series: "L", slug: "epson-l380-resetter", summary: "Epson L380 resetter and waste ink pad counter guidance." },
  { model: "L381", series: "L", slug: "epson-l381-resetter", summary: "Adjustment program information for Epson L381 printer maintenance." },
  { model: "L382", series: "L", slug: "epson-l382-resetter", summary: "Model-specific resetter support for Epson L382 printers." },
  { model: "L383", series: "L", slug: "epson-l383-resetter", summary: "Epson L383 resetter and maintenance counter support." },
  { model: "L385", series: "L", slug: "epson-l385-resetter", summary: "Epson L385 adjustment program support with practical reset guidance." },
  { model: "L485", series: "L", slug: "epson-l485-resetter", summary: "Epson L485 resetter product and model-specific maintenance information." },
  { model: "PX660", series: "PX", slug: "epson-px660-resetter", summary: "Epson PX660 adjustment program for supported printer maintenance tasks." },
];

export const productBySlug = (slug: string) =>
  products.find((product) => product.slug === slug);

export const productTitle = (product: Product) =>
  `Epson ${product.model} Resetter Adjustment Program`;

export const productPriceCents = 1000;

export const guideSlugs = [
  "how-to-reset-epson-l3110",
  "epson-l3150-adjustment-program-guide",
  "epson-waste-ink-pad-counter-explained",
];
