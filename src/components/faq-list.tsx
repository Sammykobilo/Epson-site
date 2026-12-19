"use client";

import { useState } from "react";
import { faqEntries } from "@/lib/faq";

export function FaqList() {
  const [open, setOpen] = useState<number | null>(0);
  return <div className="faq-list">{faqEntries.map(([question, answer], index) => (
    <section className={`faq-item${open === index ? " expanded" : ""}`} key={question}>
      <h3><button type="button" aria-expanded={open === index} onClick={() => setOpen(open === index ? null : index)}>{question}<span aria-hidden="true">{open === index ? "−" : "+"}</span></button></h3>
      <div className="faq-answer"><p>{answer}</p></div>
    </section>
  ))}</div>;
}
