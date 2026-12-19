import type { Metadata } from "next";

export const metadata: Metadata = { title: "Disclaimer", description: "Epson Centre's independent website and product information disclaimer.", alternates: { canonical: "/disclaimer" } };

export default function DisclaimerPage() {
  return <div className="page-shell"><section className="page-hero"><div className="container"><p className="eyebrow">Legal information</p><h1>Disclaimer</h1></div></section><section className="section"><article className="container policy-content"><h2>Independent website</h2><p>Epson Centre is an independent website and is not affiliated with, endorsed by, or sponsored by Epson Corporation. Epson and its product names are trademarks of their respective owner.</p><h2>Product and maintenance information</h2><p>Descriptions and guides are provided for informational purposes. Available utility functions and compatibility depend on product version and printer model. Always verify the model and review the instructions supplied with the utility. A software counter reset does not physically service printer components.</p><h2>No official support claim</h2><p>Epson Centre is not an official Epson service, does not represent Epson Corporation, and does not replace manufacturer or qualified service support.</p></article></section></div>;
}
