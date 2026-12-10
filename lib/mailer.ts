import nodemailer from "nodemailer";

interface DownloadItem {
  name: string;
  quantity: number;
  unitPrice: number;
  currency: string;
  downloadUrl: string;
}

function getTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD) {
    throw new Error("SMTP_* environment variables are not fully set");
  }
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  });
}

export async function sendOrderConfirmationEmail(
  toEmail: string,
  orderRef: string,
  items: DownloadItem[]
) {
  const transporter = getTransporter();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER!;

  const rows = items
    .map(
      (i) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #e5decb;">
          <div style="font-weight:600;color:#221708;">${i.name} ${
        i.quantity > 1 ? `× ${i.quantity}` : ""
      }</div>
          <a href="${i.downloadUrl}" style="color:#8f6a34;font-size:13px;">Download →</a>
        </td>
      </tr>`
    )
    .join("");

  const html = `
  <div style="background:#170f0a;padding:32px 0;font-family:Georgia,serif;">
    <div style="max-width:520px;margin:0 auto;background:#f5eddc;border-radius:6px;padding:32px;">
      <h1 style="font-size:22px;color:#221708;margin:0 0 6px;">Thanks for your order</h1>
      <p style="color:#4a3b26;font-size:13px;margin:0 0 24px;">Order ${orderRef}</p>
      <table style="width:100%;border-collapse:collapse;">${rows}</table>
      <p style="color:#4a3b26;font-size:12px;margin-top:24px;">
        These links are yours to keep — save this email. If a link ever stops working, just reply here.
      </p>
    </div>
  </div>`;

  await transporter.sendMail({
    from,
    to: toEmail,
    subject: `Your TableiT order (${orderRef}) — download links inside`,
    html,
  });
}
