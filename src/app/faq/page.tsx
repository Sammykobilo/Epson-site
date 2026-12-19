import type { Metadata } from "next";
import { FaqList } from "@/components/faq-list";
import { faqEntries } from "@/lib/faq";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Answers to questions about Epson resetters, compatibility, checkout, digital delivery, and Epson Centre support.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqEntries.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
  return <div className="page-shell"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} /><section className="page-hero"><div className="container"><p className="eyebrow">Help centre</p><h1>Frequently asked questions</h1><p>Helpful information about products, compatibility, payment, and secure digital delivery.</p></div></section><section className="section"><div className="container faq-page-wrap"><FaqList /></div></section></div>;
}
