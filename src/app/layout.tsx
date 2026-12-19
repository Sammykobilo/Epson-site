import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { Header } from "@/components/storefront";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "Epson Centre | Epson Resetter & Adjustment Programs",
    template: "%s | Epson Centre",
  },
  description:
    "Find Epson resetter and adjustment programs by printer model. Explore original Epson maintenance and troubleshooting guides.",
  openGraph: {
    type: "website",
    siteName: "Epson Centre",
    title: "Epson Centre | Epson Resetter & Adjustment Programs",
    description: "Find the right adjustment program for your Epson printer and get back to printing.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main>{children}</main>
        <footer className="site-footer">
          <div className="container footer-main">
            <div className="footer-brand-column">
              <Link className="brand footer-brand" href="/"><span className="brand-mark">EC</span><span>Epson Centre</span></Link>
              <p>Epson Resetter &amp; Adjustment Programs. Find your model, learn about printer maintenance, and get product support.</p>
              <p className="independent-note">Epson Centre is an independent website and is not affiliated with, endorsed by, or sponsored by Epson Corporation. Epson and its product names are trademarks of their respective owner.</p>
            </div>
            <div><h2>Explore</h2><Link href="/products">Epson Resetters</Link><Link href="/printer-models">Printer Models</Link><Link href="/how-to-reset-epson-printers">How to Reset</Link><Link href="/blog">Printer Guides</Link></div>
            <div><h2>Help</h2><Link href="/faq">FAQ</Link><Link href="/contact">Contact Support</Link><Link href="/about">About Epson Centre</Link><Link href="/cart">Shopping Cart</Link></div>
            <div><h2>Policies</h2><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms &amp; Conditions</Link><Link href="/refund-policy">Refund Policy</Link><Link href="/digital-delivery">Digital Delivery</Link><Link href="/disclaimer">Disclaimer</Link></div>
          </div>
          <div className="footer-bottom"><div className="container"><span>© {new Date().getFullYear()} Epson Centre. All rights reserved.</span><span>Independent printer support · Digital product store</span></div></div>
        </footer>
      </body>
    </html>
  );
}
