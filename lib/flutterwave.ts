export interface FlwVerifyResult {
  ok: boolean;
  status?: string; // "successful" | "failed" | ...
  amount?: number;
  currency?: string;
  txRef?: string;
  raw?: any;
}

/**
 * Confirms a transaction directly with Flutterwave using the secret key.
 * Never trust the amount/status reported by the client - always re-check
 * here before marking an order as paid.
 */
export async function verifyFlutterwaveTransaction(
  transactionId: string | number
): Promise<FlwVerifyResult> {
  const secretKey = process.env.FLW_SECRET_KEY;
  if (!secretKey) throw new Error("FLW_SECRET_KEY is not set");

  const res = await fetch(
    `https://api.flutterwave.com/v3/transactions/${transactionId}/verify`,
    {
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    return { ok: false };
  }

  const json = await res.json();
  const data = json?.data;
  if (!data) return { ok: false, raw: json };

  return {
    ok: json.status === "success" && data.status === "successful",
    status: data.status,
    amount: data.amount,
    currency: data.currency,
    txRef: data.tx_ref,
    raw: data,
  };
}
