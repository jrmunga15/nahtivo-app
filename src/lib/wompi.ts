import { createHmac, timingSafeEqual } from "node:crypto";

const TOKEN_URL = "https://id.wompi.sv/connect/token";
const API_URL = "https://api.wompi.sv";

let cachedToken: { value: string; expiresAt: number } | null = null;

function getCredentials() {
  const appId = process.env.WOMPI_APP_ID;
  const apiSecret = process.env.WOMPI_API_SECRET;

  if (!appId || !apiSecret) {
    throw new Error("Missing WOMPI_APP_ID or WOMPI_API_SECRET");
  }

  return { appId, apiSecret };
}

async function getAccessToken() {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.value;
  }

  const { appId, apiSecret } = getCredentials();

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      audience: "wompi_api",
      client_id: appId,
      client_secret: apiSecret,
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Wompi token request failed (${res.status})`);
  }

  const data = (await res.json()) as {
    access_token: string;
    expires_in: number;
  };

  cachedToken = {
    value: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };

  return cachedToken.value;
}

export type PaymentLink = {
  linkId: number;
  url: string;
  isProduction: boolean;
};

export async function createPaymentLink({
  reference,
  amountUSD,
  productName,
  description,
  redirectUrl,
  webhookUrl,
  notifyEmails,
}: {
  reference: string;
  amountUSD: number;
  productName: string;
  description: string;
  redirectUrl: string;
  webhookUrl: string;
  notifyEmails?: string;
}): Promise<PaymentLink> {
  const token = await getAccessToken();

  const res = await fetch(`${API_URL}/EnlacePago`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      identificadorEnlaceComercio: reference,
      monto: amountUSD,
      nombreProducto: productName,
      infoProducto: { descripcionProducto: description },
      configuracion: {
        urlRedirect: redirectUrl,
        urlWebhook: webhookUrl,
        ...(notifyEmails ? { emailsNotificacion: notifyEmails } : {}),
        notificarTransaccionCliente: true,
      },
      limitesDeUso: { cantidadMaximaPagosExitosos: 1 },
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `Wompi createPaymentLink failed (${res.status}): ${detail.slice(0, 300)}`,
    );
  }

  const data = (await res.json()) as {
    idEnlace: number;
    urlEnlace: string;
    estaProductivo: boolean;
  };

  return {
    linkId: data.idEnlace,
    url: data.urlEnlace,
    isProduction: data.estaProductivo === true,
  };
}

export function isValidWebhookSignature(rawBody: string, signature: string) {
  const { apiSecret } = getCredentials();

  const expected = createHmac("sha256", apiSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  const received = Buffer.from(signature.trim().toLowerCase(), "utf8");
  const wanted = Buffer.from(expected, "utf8");

  return received.length === wanted.length && timingSafeEqual(received, wanted);
}

export type WompiWebhookPayload = {
  Monto?: number;
  IdTransaccion?: string;
  ResultadoTransaccion?: string;
  EsProductiva?: boolean;
  EnlacePago?: {
    Id?: number;
    IdentificadorEnlaceComercio?: string;
  };
};
