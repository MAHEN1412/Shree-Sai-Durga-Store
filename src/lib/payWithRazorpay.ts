"use client";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (e: string, cb: () => void) => void };
  }
}

function loadScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load the payment page. Check your internet."));
    document.body.appendChild(s);
  });
}

/**
 * Opens Razorpay Checkout for an order that is waiting for payment.
 * Resolves "paid" after the server has verified the payment, "dismissed" if the
 * customer closed the payment window.
 */
export async function payWithRazorpay(orderId: string, shopName: string): Promise<"paid" | "dismissed"> {
  const res = await fetch("/api/payments/create", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Could not start payment");

  await loadScript();

  return new Promise((resolve, reject) => {
    const rz = new window.Razorpay!({
      key: data.key,
      order_id: data.razorpayOrderId,
      amount: data.amount,
      currency: data.currency,
      name: shopName,
      description: `Order #${data.orderNo}`,
      prefill: { name: data.name, contact: data.phone },
      theme: { color: "#15803d" },
      handler: async (r: RazorpayResponse) => {
        try {
          const v = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId, ...r }),
          });
          const vd = await v.json();
          if (!v.ok) throw new Error(vd.error ?? "Payment could not be verified");
          resolve("paid");
        } catch (e) {
          reject(e);
        }
      },
      modal: { ondismiss: () => resolve("dismissed") },
    });
    rz.open();
  });
}
