import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { notifyAdminsOfOrder } from "@/lib/server/push";

type Body = {
  items: { product_id: string; qty: number }[];
  payment_mode: "online" | "cod" | "upi" | "wallet";
  name: string;
  phone: string;
  address: string;
  landmark?: string;
  pincode?: string;
  note?: string;
  coupon?: string;
};

/** Places an order. All prices and stock checks happen inside the place_order() database function. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first" }, { status: 401 });

  let body: Body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json({ error: "Your cart is empty" }, { status: 400 });
  }

  const { data: orderId, error } = await supabase.rpc("place_order", {
    p_items: body.items.map((i) => ({ product_id: i.product_id, qty: Math.floor(Number(i.qty)) })),
    p_payment_mode: body.payment_mode,
    p_name: body.name,
    p_phone: body.phone,
    p_address: body.address,
    p_landmark: body.landmark || null,
    p_pincode: body.pincode || null,
    p_note: body.note || null,
    p_offer_code: body.coupon || null,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  revalidatePath("/"); // stock changed: refresh the cached shop page
  // Online (Razorpay) orders ring the shop only after payment is confirmed.
  if (body.payment_mode !== "online") await notifyAdminsOfOrder(orderId as string);
  return NextResponse.json({ orderId });
}
