"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminAction, requireSuperAdminAction } from "@/lib/server/admin";
import { createServiceClient } from "@/lib/supabase/server";
import { isValidPin, loginEmail, normalizePhone, pinPassword } from "@/lib/phoneAuth";
import type { OrderStatus } from "@/lib/types";

export type ActionResult = { ok: true } | { error: string };

const done = (paths: string[]): ActionResult => {
  paths.forEach((p) => revalidatePath(p));
  return { ok: true };
};
const fail = (e: unknown): ActionResult => ({ error: e instanceof Error ? e.message : String(e) });

const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return s === "" ? null : Number(s);
};
const str = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return s === "" ? null : s;
};

// ------------------------------------------------------------------ orders

export async function setOrderStatus(orderId: string, status: OrderStatus, deliveryPerson?: string): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    if (status === "cancelled") throw new Error("Use cancel to cancel an order");
    const patch: Record<string, unknown> = { status };
    if (deliveryPerson !== undefined) patch.delivery_person = deliveryPerson.trim() || null;
    const { error } = await supabase.from("orders").update(patch).eq("id", orderId);
    if (error) throw error;
    return done(["/admin", "/admin/orders"]);
  } catch (e) {
    return fail(e);
  }
}

export async function cancelOrderAsAdmin(orderId: string, reason: string): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const { error } = await supabase.rpc("cancel_order", { p_order_id: orderId, p_reason: reason || "Cancelled by shop" });
    if (error) throw error;
    return done(["/", "/admin", "/admin/orders", "/admin/inventory"]);
  } catch (e) {
    return fail(e);
  }
}

/** Pay-on-delivery money received by the shop (cash or UPI). */
export async function markPaymentCollected(orderId: string, method: "cash" | "upi"): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const { error } = await supabase
      .from("orders")
      .update({ payment_status: "paid", payment_method: method })
      .eq("id", orderId)
      .neq("payment_mode", "online");
    if (error) throw error;
    return done(["/admin", "/admin/orders"]);
  } catch (e) {
    return fail(e);
  }
}

export async function markRefunded(orderId: string): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const { error } = await supabase
      .from("orders")
      .update({ payment_status: "refunded" })
      .eq("id", orderId)
      .eq("payment_status", "refund_due");
    if (error) throw error;
    return done(["/admin/orders"]);
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- products

export async function saveProduct(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const id = str(form.get("id"));
    const row = {
      name: str(form.get("name")),
      description: str(form.get("description")),
      category_id: str(form.get("category_id")),
      unit: str(form.get("unit")) ?? "1 pc",
      price: num(form.get("price")),
      mrp: num(form.get("mrp")),
      stock_qty: num(form.get("stock_qty")) ?? 0,
      low_stock_at: num(form.get("low_stock_at")) ?? 5,
      image_url: str(form.get("image_url")),
      is_active: form.get("is_active") === "on",
      sku: str(form.get("sku")),
      barcode: str(form.get("barcode")),
      cost_price: num(form.get("cost_price")),
    };
    if (!row.name) throw new Error("Product name is required");
    if (row.price == null || row.price < 0) throw new Error("Enter a valid price");
    if (row.stock_qty < 0) throw new Error("Stock can't be negative");

    const { error } = id
      ? await supabase.from("products").update(row).eq("id", id)
      : await supabase.from("products").insert(row);
    if (error) throw error;
    revalidatePath("/");
    revalidatePath("/admin/products");
    revalidatePath("/admin/inventory");
  } catch (e) {
    return fail(e);
  }
  redirect("/admin/products");
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw error;
    return done(["/", "/admin/products", "/admin/inventory"]);
  } catch (e) {
    return fail(e);
  }
}

export async function setProductActive(id: string, active: boolean): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const { error } = await supabase.from("products").update({ is_active: active }).eq("id", id);
    if (error) throw error;
    return done(["/", "/admin/products", "/admin/inventory"]);
  } catch (e) {
    return fail(e);
  }
}

export async function setStock(id: string, qty: number): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    if (!Number.isInteger(qty) || qty < 0) throw new Error("Stock must be 0 or more");
    const { error } = await supabase.from("products").update({ stock_qty: qty }).eq("id", id);
    if (error) throw error;
    return done(["/", "/admin", "/admin/inventory", "/admin/products"]);
  } catch (e) {
    return fail(e);
  }
}

/** Stock in / stock out / physical count, recorded in the stock history with a reason. */
export async function adjustStock(
  productId: string,
  change: number,
  reason: "purchase" | "return" | "damage" | "expired" | "own_use" | "count" | "correction",
  note?: string,
  costPrice?: number | null,
): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    if (!Number.isInteger(change)) throw new Error("Enter a whole number");
    if (change === 0) throw new Error("Nothing to change");
    const { error } = await supabase.rpc("adjust_stock", {
      p_product: productId,
      p_change: change,
      p_reason: reason,
      p_note: note?.trim() || null,
      p_cost: costPrice ?? null,
    });
    if (error) throw new Error(/stock_qty_check|below 0/.test(error.message) ? "Stock cannot go below 0" : error.message);
    return done(["/", "/admin", "/admin/inventory", "/admin/inventory/history", "/admin/products"]);
  } catch (e) {
    return fail(e);
  }
}

export type ImportRow = { name: string; category: string; unit: string; price: number; mrp: number | null; stock: number };

/** Bulk add/update from CSV. Matches existing products by name (case-insensitive). */
export async function importProducts(rows: ImportRow[]): Promise<ActionResult & { added?: number; updated?: number }> {
  try {
    const supabase = await requireAdminAction();
    const [{ data: cats }, { data: prods }] = await Promise.all([
      supabase.from("categories").select("id, name"),
      supabase.from("products").select("id, name"),
    ]);
    const catByName = new Map((cats ?? []).map((c) => [c.name.toLowerCase(), c.id as string]));
    const prodByName = new Map((prods ?? []).map((p) => [p.name.toLowerCase(), p.id as string]));
    let added = 0;
    let updated = 0;

    for (const r of rows) {
      if (!r.name || !Number.isFinite(r.price)) continue;
      let categoryId: string | null = null;
      if (r.category) {
        categoryId = catByName.get(r.category.toLowerCase()) ?? null;
        if (!categoryId) {
          const { data, error } = await supabase.from("categories").insert({ name: r.category }).select("id").single();
          if (error) throw error;
          categoryId = data.id;
          catByName.set(r.category.toLowerCase(), data.id);
        }
      }
      const row = {
        name: r.name,
        category_id: categoryId,
        unit: r.unit || "1 pc",
        price: r.price,
        mrp: r.mrp,
        stock_qty: Math.max(0, Math.floor(r.stock || 0)),
      };
      const existing = prodByName.get(r.name.toLowerCase());
      const { error } = existing
        ? await supabase.from("products").update(row).eq("id", existing)
        : await supabase.from("products").insert(row);
      if (error) throw error;
      if (existing) updated++;
      else added++;
    }
    done(["/", "/admin/products", "/admin/inventory", "/admin/categories"]);
    return { ok: true, added, updated };
  } catch (e) {
    return fail(e);
  }
}

// -------------------------------------------------------------- categories

export async function saveCategory(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const id = str(form.get("id"));
    const row = {
      name: str(form.get("name")),
      icon: str(form.get("icon")),
      sort_order: num(form.get("sort_order")) ?? 0,
      is_active: form.get("is_active") === "on",
    };
    if (!row.name) throw new Error("Category name is required");
    const { error } = id
      ? await supabase.from("categories").update(row).eq("id", id)
      : await supabase.from("categories").insert(row);
    if (error) throw error;
    return done(["/", "/admin/categories", "/admin/products"]);
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) throw error;
    return done(["/", "/admin/categories", "/admin/products"]);
  } catch (e) {
    return fail(e);
  }
}

// ------------------------------------------------------------------ offers

export async function saveOffer(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const id = str(form.get("id"));
    const toIso = (v: FormDataEntryValue | null, endOfDay = false) => {
      const s = str(v);
      // date inputs are in India time
      return s ? new Date(`${s}T${endOfDay ? "23:59:59" : "00:00:00"}+05:30`).toISOString() : null;
    };
    const row = {
      title: str(form.get("title")),
      description: str(form.get("description")),
      code: str(form.get("code"))?.toUpperCase().replace(/\s+/g, "") ?? null,
      discount_type: form.get("discount_type") === "percent" ? "percent" : "flat",
      discount_value: num(form.get("discount_value")) ?? 0,
      min_order: num(form.get("min_order")) ?? 0,
      max_discount: num(form.get("max_discount")),
      starts_at: toIso(form.get("starts_at")),
      ends_at: toIso(form.get("ends_at"), true),
      is_active: form.get("is_active") === "on",
      show_banner: form.get("show_banner") === "on",
    };
    if (!row.title) throw new Error("Offer title is required");
    if (row.discount_type === "percent" && row.discount_value > 100) throw new Error("Percent can't be above 100");
    const { error } = id
      ? await supabase.from("offers").update(row).eq("id", id)
      : await supabase.from("offers").insert(row);
    if (error) throw error.code === "23505" ? new Error("That coupon code is already used") : error;
    return done(["/", "/admin/offers"]);
  } catch (e) {
    return fail(e);
  }
}

export async function deleteOffer(id: string): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const { error } = await supabase.from("offers").delete().eq("id", id);
    if (error) throw error;
    return done(["/", "/admin/offers"]);
  } catch (e) {
    return fail(e);
  }
}

// --------------------------------------------------------------- customers

/** Sets a new login PIN for a customer who forgot theirs (they call the shop). */
export async function resetCustomerPin(userId: string, pin: string): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    if (!isValidPin(pin)) throw new Error("PIN must be 4 to 6 digits");
    const { data: profile } = await supabase.from("profiles").select("phone, role").eq("id", userId).single();
    if (!profile?.phone) throw new Error("This customer has no mobile number saved");
    if (profile.role !== "customer") await requireSuperAdminAction(); // only the super admin resets an admin's PIN
    const { error } = await createServiceClient().auth.admin.updateUserById(userId, {
      password: pinPassword(profile.phone, pin),
    });
    if (error) throw error;
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Saves this admin phone's Firebase token so it rings for new orders. */
export async function savePushToken(token: string): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!token || token.length > 4096) throw new Error("Invalid token");
    const { error } = await createServiceClient()
      .from("push_tokens")
      .upsert({ token, user_id: user!.id, updated_at: new Date().toISOString() });
    if (error) throw error;
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// -------------------------------------------------------------------- team

/**
 * Super admin adds an admin by mobile number. If the person has no account yet,
 * one is created with the PIN given (they can log in to SSD Admin straight away).
 */
export async function addAdmin(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    await requireSuperAdminAction();
    const phone = normalizePhone(String(form.get("phone") ?? ""));
    const name = String(form.get("name") ?? "").trim();
    const pin = String(form.get("pin") ?? "").trim();
    if (!phone) throw new Error("Enter a valid 10-digit mobile number");
    const db = createServiceClient();

    const { data: existing } = await db.from("profiles").select("id, role").eq("phone", phone).maybeSingle();
    if (existing) {
      if (existing.role === "super_admin") throw new Error("This number is already the super admin");
      const patch: Record<string, unknown> = { role: "admin" };
      if (name) patch.full_name = name;
      const { error } = await db.from("profiles").update(patch).eq("id", existing.id);
      if (error) throw error;
      if (pin) {
        if (!isValidPin(pin)) throw new Error("PIN must be 4 to 6 digits");
        await db.auth.admin.updateUserById(existing.id, { password: pinPassword(phone, pin) });
      }
    } else {
      if (!name) throw new Error("Enter the person's name");
      if (!isValidPin(pin)) throw new Error("New person: choose a 4 to 6 digit PIN for them");
      const { data, error } = await db.auth.admin.createUser({
        email: loginEmail(phone),
        password: pinPassword(phone, pin),
        email_confirm: true,
        user_metadata: { phone, full_name: name },
      });
      if (error) throw error;
      const { error: e2 } = await db.from("profiles").update({ role: "admin", full_name: name, phone }).eq("id", data.user.id);
      if (e2) throw e2;
    }
    return done(["/admin/team", "/admin/customers"]);
  } catch (e) {
    return fail(e);
  }
}

/** Super admin removes someone's admin access (they become a normal customer). */
export async function removeAdmin(userId: string): Promise<ActionResult> {
  try {
    const { userId: me } = await requireSuperAdminAction();
    if (userId === me) throw new Error("You can't remove yourself");
    const db = createServiceClient();
    const { data: p } = await db.from("profiles").select("role").eq("id", userId).single();
    if (p?.role === "super_admin") throw new Error("The super admin can't be removed here");
    const { error } = await db.from("profiles").update({ role: "customer" }).eq("id", userId);
    if (error) throw error;
    await db.from("push_tokens").delete().eq("user_id", userId); // stop order alerts on their phone
    return done(["/admin/team", "/admin/customers"]);
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- settings

export async function saveSettings(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  try {
    await requireSuperAdminAction();
    const supabase = await requireAdminAction();
    const row = {
      shop_name: str(form.get("shop_name")) ?? "Shree Sai Durga Kirana and General Store",
      shop_phone: str(form.get("shop_phone")),
      shop_address: str(form.get("shop_address")),
      upi_id: str(form.get("upi_id")),
      delivery_fee: num(form.get("delivery_fee")) ?? 0,
      free_delivery_above: num(form.get("free_delivery_above")),
      min_order: num(form.get("min_order")) ?? 0,
      cod_limit: num(form.get("cod_limit")),
      announcement: str(form.get("announcement")),
      is_open: form.get("is_open") === "on",
    };
    const { error } = await supabase.from("settings").update(row).eq("id", 1);
    if (error) throw error;
    return done(["/", "/admin", "/admin/settings"]);
  } catch (e) {
    return fail(e);
  }
}

export async function setShopOpen(open: boolean): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const { error } = await supabase.from("settings").update({ is_open: open }).eq("id", 1);
    if (error) throw error;
    return done(["/", "/admin"]);
  } catch (e) {
    return fail(e);
  }
}

// ------------------------------------------------------------------ starter catalog & photos

/** Adds the common-items catalog. Existing items with the same name + pack size get the new prices; nothing is deleted. */
export async function loadStarterCatalog(_prev: ActionResult | null, form: FormData): Promise<ActionResult & { added?: number; updated?: number }> {
  try {
    const supabase = await requireAdminAction();
    const { CATALOG, CATALOG_CATEGORIES, SAMPLE_PRODUCT_NAMES } = await import("@/lib/catalog");
    const stock = Math.max(0, Math.floor(Number(form.get("stock") ?? 0)) || 0);
    const hideSamples = form.get("hide_samples") === "on";

    // 1. categories
    const { data: cats, error: ce } = await supabase.from("categories").select("id,name,sort_order");
    if (ce) throw ce;
    const catId = new Map((cats ?? []).map((c: { id: string; name: string }) => [c.name.toLowerCase(), c.id]));
    let sort = Math.max(0, ...(cats ?? []).map((c: { sort_order: number }) => Number(c.sort_order) || 0));
    const missing = CATALOG_CATEGORIES.filter((c) => !catId.has(c.name.toLowerCase()));
    if (missing.length) {
      const { data: made, error } = await supabase
        .from("categories")
        .insert(missing.map((c) => ({ name: c.name, icon: c.icon, sort_order: ++sort, is_active: true })))
        .select("id,name");
      if (error) throw error;
      made?.forEach((c: { id: string; name: string }) => catId.set(c.name.toLowerCase(), c.id));
    }

    // 2. products
    const { data: existing, error: pe } = await supabase.from("products").select("id,name,unit");
    if (pe) throw pe;
    const key = (n: string, u: string) => `${n.trim().toLowerCase()}|${u.trim().toLowerCase()}`;
    const have = new Map((existing ?? []).map((p: { id: string; name: string; unit: string | null }) => [key(p.name, p.unit ?? ""), p.id]));

    const toInsert = [];
    let updated = 0;
    for (const it of CATALOG) {
      const category_id = catId.get(it.cat.toLowerCase()) ?? null;
      const id = have.get(key(it.name, it.unit));
      if (id) {
        const { error } = await supabase.from("products").update({ price: it.price, mrp: it.mrp, category_id }).eq("id", id);
        if (error) throw error;
        updated++;
      } else {
        toInsert.push({ name: it.name, unit: it.unit, price: it.price, mrp: it.mrp, category_id, stock_qty: stock, low_stock_at: 5, is_active: true });
      }
    }
    if (toInsert.length) {
      const { error } = await supabase.from("products").insert(toInsert);
      if (error) throw error;
    }

    // 3. hide the demo products from the first setup (kept for old orders)
    if (hideSamples) {
      await supabase.from("products").update({ is_active: false }).in("name", SAMPLE_PRODUCT_NAMES).is("image_url", null);
    }

    done(["/", "/admin/products", "/admin/inventory", "/admin/photos"]);
    return { ok: true, added: toInsert.length, updated };
  } catch (e) {
    return fail(e);
  }
}

/** Saves a product photo taken on the Photos screen. */
export async function setProductImage(productId: string, imageUrl: string | null): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const { error } = await supabase.from("products").update({ image_url: imageUrl }).eq("id", productId);
    if (error) throw error;
    return done(["/", "/admin/products", "/admin/photos"]);
  } catch (e) {
    return fail(e);
  }
}
