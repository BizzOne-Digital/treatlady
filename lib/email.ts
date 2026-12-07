import nodemailer from "nodemailer";
import type { QuoteInput } from "./validation";

/**
 * Sends quote requests to the owner by email.
 * Uses Gmail / Google Workspace SMTP with an App Password, configured only through
 * environment variables (set them in Vercel, never in code):
 *   SMTP_USER       sending account, e.g. info@treatladyevents.com
 *   SMTP_PASS       the 16-character Google App Password (spaces optional)
 *   QUOTE_TO_EMAIL  where requests are delivered (defaults to SMTP_USER)
 *   SMTP_HOST/PORT  optional, default smtp.gmail.com:465
 * Without SMTP_USER/SMTP_PASS the request is only logged on the server.
 */
export async function sendQuoteEmail(data: QuoteInput): Promise<void> {
  const rows: [string, string][] = [
    ["Name", data.fullName],
    ["Email", data.email],
    ["Phone", data.phone],
    ["Event type", data.eventType],
    ["Event date", data.eventDate],
    ["Service", data.service],
    ["Guests", String(data.guests)],
    ["Budget", data.budget],
    ["Location", data.location],
    ["Message", data.message || "-"],
  ];
  const text = `New quote request from the TreatLady website\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}`;

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS?.replace(/\s/g, "");
  if (!user || !pass) {
    console.info("[quote] Email not configured. Request received:\n" + text);
    return;
  }

  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const html = `<div style="font-family:Arial,sans-serif;color:#0d0d0d">
  <h2 style="color:#b96855;margin:0 0 12px">New Quote Request</h2>
  <table cellpadding="6" style="border-collapse:collapse;font-size:14px">
    ${rows.map(([k, v]) => `<tr><td style="font-weight:bold;vertical-align:top;white-space:nowrap">${k}</td><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`).join("")}
  </table>
  <p style="font-size:13px;color:#5e5552">Reply to this email to respond to the customer directly.</p>
</div>`;

  const port = Number(process.env.SMTP_PORT ?? 465);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `"TreatLady Website" <${user}>`,
    to: process.env.QUOTE_TO_EMAIL || user,
    replyTo: { name: data.fullName, address: data.email },
    subject: `New quote request - ${data.service} (${data.eventDate})`,
    text,
    html,
  });
}
