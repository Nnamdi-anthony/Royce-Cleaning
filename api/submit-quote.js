// /api/submit-quote.js
// Vercel serverless function (Node.js runtime).
// Sends a confirmation email to the customer AND a notification email to you
// using the Resend API (https://resend.com).
//
// Required environment variables (set these in Vercel Project Settings > Environment Variables):
//   RESEND_API_KEY              - your Resend API key
//   BUSINESS_NOTIFICATION_EMAIL - the email address that should receive new booking alerts
//   FROM_EMAIL                  - the "from" address emails are sent as
//                                  (use onboarding@resend.dev for testing,
//                                   or a verified domain address for production)

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const RESEND_API_KEY = process.env.RESEND_API_KEY;
  const BUSINESS_EMAIL = process.env.BUSINESS_NOTIFICATION_EMAIL;
  const FROM_EMAIL = process.env.FROM_EMAIL || "onboarding@resend.dev";

  if (!RESEND_API_KEY || !BUSINESS_EMAIL) {
    console.error("Missing RESEND_API_KEY or BUSINESS_NOTIFICATION_EMAIL env vars");
    res.status(500).json({ error: "Server email configuration is incomplete" });
    return;
  }

  let data;
  try {
    data = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch (e) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const required = ["name", "email", "phone", "service", "address"];
  for (const field of required) {
    if (!data || !data[field]) {
      res.status(400).json({ error: `Missing required field: ${field}` });
      return;
    }
  }

  const refId = "CQ-" + Math.floor(100000 + Math.random() * 900000);

  try {
    const customerEmail = sendEmail({
      apiKey: RESEND_API_KEY,
      from: FROM_EMAIL,
      to: data.email,
      subject: `Your cleaning quote is confirmed — ${refId}`,
      html: buildCustomerEmail(data, refId),
    });

    const businessEmail = sendEmail({
      apiKey: RESEND_API_KEY,
      from: FROM_EMAIL,
      to: BUSINESS_EMAIL,
      subject: `New booking scheduled — ${refId}`,
      html: buildBusinessEmail(data, refId),
    });

    const [customerResult, businessResult] = await Promise.all([customerEmail, businessEmail]);

    if (!customerResult.ok || !businessResult.ok) {
      console.error("Resend error:", customerResult.body, businessResult.body);
      res.status(502).json({ error: "Failed to send one or more confirmation emails" });
      return;
    }

    res.status(200).json({ success: true, ref: refId });
  } catch (err) {
    console.error("Unexpected error sending emails:", err);
    res.status(500).json({ error: "Unexpected server error" });
  }
};

async function sendEmail({ apiKey, from, to, subject, html }) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to, subject, html }),
  });
  const body = await response.text();
  return { ok: response.ok, body };
}

function esc(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildCustomerEmail(data, refId) {
  return `
  <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#0f172a;">
    <h2 style="margin-bottom:4px;">Thanks, ${esc(data.name)}!</h2>
    <p style="color:#475569;">Your cleaning booking has been received. Here's a summary:</p>
    <table style="width:100%;border-collapse:collapse;margin-top:12px;">
      <tr><td style="padding:6px 0;color:#64748b;">Reference</td><td style="padding:6px 0;font-weight:bold;">${refId}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Service</td><td style="padding:6px 0;">${esc(data.service)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Address</td><td style="padding:6px 0;">${esc(data.address)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Date & time</td><td style="padding:6px 0;">${esc(data.date)} ${esc(data.time)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Estimated total</td><td style="padding:6px 0;font-weight:bold;">${esc(data.quoteRange)}</td></tr>
    </table>
    <p style="color:#475569;margin-top:18px;">We'll be in touch to confirm access arrangements before your clean. If anything above looks wrong, just reply to this email.</p>
  </div>`;
}

function buildBusinessEmail(data, refId) {
  return `
  <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#0f172a;">
    <h2 style="margin-bottom:4px;">New booking: ${refId}</h2>
    <table style="width:100%;border-collapse:collapse;margin-top:12px;">
      <tr><td style="padding:6px 0;color:#64748b;">Customer</td><td style="padding:6px 0;">${esc(data.name)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Email</td><td style="padding:6px 0;">${esc(data.email)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Phone</td><td style="padding:6px 0;">${esc(data.phone)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Service</td><td style="padding:6px 0;">${esc(data.service)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Property</td><td style="padding:6px 0;">${esc(data.propertyType)}, ${esc(data.bedrooms)} bed / ${esc(data.bathrooms)} bath</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Condition</td><td style="padding:6px 0;">${esc(data.condition)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Add-ons</td><td style="padding:6px 0;">${(data.addons && data.addons.length) ? esc(data.addons.join(", ")) : "None"}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Frequency</td><td style="padding:6px 0;">${esc(data.frequency)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Date & time</td><td style="padding:6px 0;">${esc(data.date)} ${esc(data.time)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Address</td><td style="padding:6px 0;">${esc(data.address)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Access</td><td style="padding:6px 0;">${esc(data.access)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Estimated total</td><td style="padding:6px 0;font-weight:bold;">${esc(data.quoteRange)}</td></tr>
    </table>
  </div>`;
}
