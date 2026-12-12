import axios from "axios";

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);

const receiptUrl = (donation) =>
  `${process.env.PUBLIC_SITE_URL.replace(/\/+$/, "")}/receipt/${donation.receiptToken}`;

const createReceiptHtml = (donation, designationName) => {
  const logo = process.env.ORGANIZATION_LOGO_URL;
  const logoMarkup = logo
    ? `<img src="${escapeHtml(logo)}" alt="${escapeHtml(process.env.ORGANIZATION_NAME || "Charity")}" style="max-width:180px;max-height:80px">`
    : "";
  const receiptLink = escapeHtml(receiptUrl(donation));

  return `
    <div style="font-family:Arial,sans-serif;color:#1c2a2b;max-width:600px;margin:auto">
      ${logoMarkup}
      <h1>Donation receipt</h1>
      <p>Thank you, ${escapeHtml(donation.donorName)}, for supporting our work.</p>
      <p><strong>Amount:</strong> ${escapeHtml(donation.amount)} ${escapeHtml(donation.currency)}</p>
      <p><strong>Reference:</strong> ${escapeHtml(donation.paymentReference)}</p>
      ${designationName ? `<p><strong>Supporting:</strong> ${escapeHtml(designationName)}</p>` : ""}
      <p><strong>Date:</strong> ${escapeHtml(new Date(donation.paidAt || Date.now()).toISOString().slice(0, 10))}</p>
      <p><a href="${receiptLink}">View or print your branded receipt</a></p>
    </div>`;
};

const sendEmailReceipt = async (donation, designationName) => {
  await axios.post("https://api.resend.com/emails", {
    from: process.env.RESEND_FROM_EMAIL,
    to: [donation.donorEmail],
    subject: "Your donation receipt",
    html: createReceiptHtml(donation, designationName),
  }, {
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
  });
};

const sendWhatsAppReceipt = async (donation, designationName) => {
  const version = process.env.WHATSAPP_GRAPH_API_VERSION;
  await axios.post(
    `https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: donation.donorPhone.replace(/^\+/, ""),
      type: "template",
      template: {
        name: process.env.WHATSAPP_RECEIPT_TEMPLATE_NAME,
        language: { code: process.env.WHATSAPP_RECEIPT_TEMPLATE_LANGUAGE },
        components: [{
          type: "body",
          parameters: [
            { type: "text", text: String(donation.amount) },
            { type: "text", text: donation.currency },
            { type: "text", text: designationName || process.env.ORGANIZATION_NAME || "Charity" },
            { type: "text", text: receiptUrl(donation) },
          ],
        }],
      },
    },
    {
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}` },
    }
  );
};

export const sendDonationReceipts = async (donation, designationName) => {
  const channels = Array.isArray(donation.receiptChannels) ? donation.receiptChannels : [];
  const results = await Promise.allSettled(
    channels.map((channel) => {
      if (channel === "email") return sendEmailReceipt(donation, designationName);
      if (channel === "whatsapp") return sendWhatsAppReceipt(donation, designationName);
      throw new Error(`Unsupported receipt channel: ${channel}`);
    })
  );
  const failures = results.filter((result) => result.status === "rejected");

  if (failures.length) {
    throw new AggregateError(
      failures.map((result) => result.reason),
      `${failures.length} donation receipt channel(s) failed`
    );
  }

  return channels.length ? "sent" : "not_requested";
};
