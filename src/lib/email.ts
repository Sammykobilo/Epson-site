import { Resend } from "resend";
import { env } from "./env";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

export async function sendDigitalProductEmail(input: {
  email: string;
  orderNumber: string;
  lines: { productName: string; url: string }[];
  totalCents: number;
}) {
  if (!resend || !env.EMAIL_FROM) throw new Error("Email service is not configured");
  const links = input.lines.map((line) => `<li><strong>${escapeHtml(line.productName)}</strong><br><a href="${escapeHtml(line.url)}">Download Your Program</a></li>`).join("");
  const result = await resend.emails.send({
    from: env.EMAIL_FROM,
    to: input.email,
    subject: `Your Epson Centre Order – ${input.lines[0]?.productName ?? input.orderNumber}`,
    html: `<p>Hello,</p><p>Thank you for your purchase from Epson Centre.</p><p>Your digital program is ready. Order <strong>${escapeHtml(input.orderNumber)}</strong>.</p><ul>${links}</ul><p>Download the ZIP file, extract it, read the included instructions, and follow the steps for your printer model.</p><p>Please keep this link private. For support, contact Epson Centre and include your order number.</p><p>Epson Centre is an independent website and is not affiliated with Epson Corporation.</p>`,
  });
  if (result.error) throw new Error(`Email provider error: ${result.error.message}`);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]!);
}
