export function formatWhatsAppDigits(raw: string | null | undefined): string {
  const digits = String(raw || "918977355455").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits || "918977355455";
}

export function formatWhatsAppDisplay(raw: string | null | undefined): string {
  const digits = formatWhatsAppDigits(raw);
  if (digits.startsWith("91") && digits.length === 12) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

export function buildWhatsAppLink(phoneDigits: string, message: string): string {
  const clean = formatWhatsAppDigits(phoneDigits);
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export async function dispatchWhatsAppCloudMessage(params: {
  to: string;
  message: string;
}): Promise<{ dispatched: boolean; mode: "cloud_api" | "wa_me_fallback"; detail: string }> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    return {
      dispatched: true,
      mode: "wa_me_fallback",
      detail: `Prepared WhatsApp link for ${formatWhatsAppDigits(params.to)}`,
    };
  }

  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: formatWhatsAppDigits(params.to),
        type: "text",
        text: { body: params.message },
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      return {
        dispatched: false,
        mode: "cloud_api",
        detail: `WhatsApp API error ${res.status}: ${errText.slice(0, 200)}`,
      };
    }
    return {
      dispatched: true,
      mode: "cloud_api",
      detail: "Sent via Meta WhatsApp Business Cloud API",
    };
  } catch (err) {
    return {
      dispatched: false,
      mode: "cloud_api",
      detail: err instanceof Error ? err.message : "Network error",
    };
  }
}
