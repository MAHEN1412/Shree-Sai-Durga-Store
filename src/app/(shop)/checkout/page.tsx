import { redirect } from "next/navigation";
import { getUserAndProfile } from "@/lib/supabase/server";
import { CheckoutForm } from "@/components/CheckoutForm";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const { user, profile } = await getUserAndProfile();
  if (!user) redirect("/login?next=/checkout");
  const onlineEnabled = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

  return (
    <CheckoutForm
      onlineEnabled={onlineEnabled}
      initial={{
        name: profile?.full_name ?? "",
        phone: (profile?.phone ?? "").replace(/^91(?=\d{10}$)/, ""),
        address: profile?.address ?? "",
        landmark: profile?.landmark ?? "",
        pincode: profile?.pincode ?? "",
      }}
    />
  );
}
