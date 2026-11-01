// WhatsApp Business Cloud API (official) — https://developers.facebook.com/docs/whatsapp/cloud-api
const GRAPH_URL = "https://graph.facebook.com/v21.0";

export function officialProvider() {
  const token = process.env.WA_CLOUD_TOKEN;
  const phoneNumberId = process.env.WA_CLOUD_PHONE_NUMBER_ID;

  return {
    name: "official",
    async send(to, message) {
      if (!token || !phoneNumberId) throw new Error("WA_CLOUD_TOKEN / WA_CLOUD_PHONE_NUMBER_ID belum di-set");
      const res = await fetch(`${GRAPH_URL}/${phoneNumberId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: { body: message },
        }),
      });
      if (!res.ok) throw new Error(`Cloud API ${res.status}: ${await res.text()}`);
    },
    async status() {
      return { provider: "official", configured: Boolean(token && phoneNumberId) };
    },
  };
}
