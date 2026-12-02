import { NextResponse } from "next/server";
import { getUserAndProfile } from "@/lib/supabase/server";
import { RANGES, istDate, istDayStart, type RangeKey } from "@/lib/server/reportRange";
import type { Order } from "@/lib/types";

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Orders as a CSV file that opens in Excel / Google Sheets. Admin only. */
export async function GET(request: Request) {
  const { supabase, profile } = await getUserAndProfile();
  if (profile?.role !== "admin" && profile?.role !== "super_admin") return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const r = new URL(request.url).searchParams.get("range") ?? "30d";
  const range: RangeKey = r in RANGES ? (r as RangeKey) : "30d";
  const { data } = await supabase
    .from("orders")
    .select("*, order_items(name, unit, qty, price)")
    .gte("created_at", istDayStart(RANGES[range]))
    .order("created_at", { ascending: true })
    .returns<Order[]>();

  const header = ["Order no", "Date", "Customer", "Phone", "Address", "Items", "Subtotal", "Discount", "Delivery fee", "Total", "Payment", "Payment status", "Status"];
  const lines = (data ?? []).map((o) =>
    [
      o.order_no,
      istDate(o.created_at),
      o.customer_name,
      o.customer_phone,
      `${o.address}${o.landmark ? ", " + o.landmark : ""} ${o.pincode ?? ""}`.trim(),
      (o.order_items ?? []).map((i) => `${i.qty} x ${i.name} (${i.unit})`).join("; "),
      o.subtotal,
      o.discount,
      o.delivery_fee,
      o.total,
      o.payment_mode,
      o.payment_status,
      o.status,
    ]
      .map(cell)
      .join(","),
  );
  const csv = "﻿" + [header.join(","), ...lines].join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ssd-orders-${range}-${istDate(new Date().toISOString())}.csv"`,
    },
  });
}
