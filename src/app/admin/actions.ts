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
    const sub = str(form.get("subcategory"));
    if (sub) (row as Record<string, unknown>).subcategory = sub;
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

/**
 * Sets up the full catalogue:
 *  1. the 24 master categories (in order) + extra ones,
 *  2. moves products from the first-setup categories into them,
 *  3. adds/updates the 60 priced common items (shown in the shop),
 *  4. adds every master-list product as a HIDDEN draft (price 0) — the owner prices
 *     and shows them in Admin → Price list.
 * Nothing is deleted. Running it again only adds what is missing.
 */
/** Insert/update that still works before the "subcategory" column exists (then saves without it). */
let noSubColumn = false;
const isMissingSub = (e: unknown) => /subcategory/i.test((e as { message?: string })?.message ?? String(e));
const stripSub = <T extends Record<string, unknown>>(r: T) => {
  const { subcategory: _s, ...rest } = r;
  return rest;
};
async function writeRows(
  run: (rows: Record<string, unknown>[]) => PromiseLike<{ error: unknown }>,
  rows: Record<string, unknown>[],
) {
  const { error } = await run(noSubColumn ? rows.map(stripSub) : rows);
  if (!error) return;
  if (!noSubColumn && isMissingSub(error)) {
    noSubColumn = true;
    const again = await run(rows.map(stripSub));
    if (again.error) throw again.error;
    return;
  }
  throw error;
}

export async function loadStarterCatalog(
  _prev: ActionResult | null,
  form: FormData,
): Promise<ActionResult & { added?: number; updated?: number; drafts?: number }> {
  try {
    const supabase = await requireAdminAction();
    const { CATALOG, SAMPLE_PRODUCT_NAMES, EXTRA_CATEGORIES, OLD_CATEGORY_MOVES } = await import("@/lib/catalog");
    const { MASTER_CATALOG } = await import("@/lib/masterCatalog");
    const stock = Math.max(0, Math.floor(Number(form.get("stock") ?? 0)) || 0);
    const hideSamples = form.get("hide_samples") === "on";
    const lc = (x: string) => x.trim().toLowerCase();
    noSubColumn = false;

    // 1. categories in the owner's order
    type Cat = { id: string; name: string; is_active: boolean };
    const { data: cats, error: ce } = await supabase.from("categories").select("id,name,is_active");
    if (ce) throw ce;
    const catId = new Map((cats as Cat[] ?? []).map((c) => [lc(c.name), c.id]));
    const wanted = [...MASTER_CATALOG.map((c) => ({ name: c.name, icon: c.icon })), ...EXTRA_CATEGORIES];
    for (const [i, c] of wanted.entries()) {
      const id = catId.get(lc(c.name));
      if (id) {
        const { error } = await supabase.from("categories").update({ sort_order: i + 1, icon: c.icon, is_active: true }).eq("id", id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("categories")
          .insert({ name: c.name, icon: c.icon, sort_order: i + 1, is_active: true })
          .select("id")
          .single();
        if (error) throw error;
        catId.set(lc(c.name), data.id);
      }
    }

    // 2. products from the first-setup categories → new categories
    type Row = { id: string; name: string; unit: string | null; category_id: string | null };
    const { data: existing, error: pe } = await supabase.from("products").select("id,name,unit,category_id");
    if (pe) throw pe;
    const products = (existing ?? []) as Row[];
    const oldById = new Map((cats as Cat[] ?? []).map((c) => [c.id, c.name]));
    for (const p of products) {
      const oldName = p.category_id ? oldById.get(p.category_id) : undefined;
      const move = oldName ? OLD_CATEGORY_MOVES[oldName] : undefined;
      if (!move) continue;
      const to = catId.get(lc(move(p.name)));
      if (!to || to === p.category_id) continue;
      const { error } = await supabase.from("products").update({ category_id: to }).eq("id", p.id);
      if (error) throw error;
      p.category_id = to;
    }
    // Old categories now unused are hidden (kept so nothing breaks).
    for (const oldName of Object.keys(OLD_CATEGORY_MOVES)) {
      const id = catId.get(lc(oldName));
      if (id && !products.some((p) => p.category_id === id)) {
        await supabase.from("categories").update({ is_active: false }).eq("id", id);
      }
    }

    // 3. priced common items
    const key = (n: string, u: string | null) => `${lc(n)}|${lc(u ?? "")}`;
    const have = new Map(products.map((p) => [key(p.name, p.unit), p.id]));
    const insertPriced = [];
    let updated = 0;
    for (const it of CATALOG) {
      const category_id = catId.get(lc(it.cat)) ?? null;
      const id = have.get(key(it.name, it.unit));
      if (id) {
        await writeRows(
          (r) => supabase.from("products").update(r[0]).eq("id", id),
          [{ price: it.price, mrp: it.mrp, category_id, subcategory: it.sub }],
        );
        updated++;
      } else {
        insertPriced.push({
          name: it.name, unit: it.unit, price: it.price, mrp: it.mrp, category_id, subcategory: it.sub,
          stock_qty: stock, low_stock_at: 5, is_active: true,
        });
      }
    }
    if (insertPriced.length) await writeRows((r) => supabase.from("products").insert(r), insertPriced);

    // 4. master list → hidden drafts (skip names already in that category)
    // An item already in the shop (same category + name) counts; the same name in two
    // sub-categories of the owner's list is added to both.
    const { data: withSub } = await supabase.from("products").select("name,category_id,subcategory");
    const namesIn = new Set<string>();
    for (const p of (withSub ?? products) as { name: string; category_id: string | null; subcategory?: string | null }[]) {
      namesIn.add(`${p.category_id}|${lc(p.subcategory ?? "")}|${lc(p.name)}`);
      namesIn.add(`${p.category_id}|*|${lc(p.name)}`);
    }
    const drafts = [];
    const draftNames = new Set<string>(); // names added in this run (may repeat across sub-categories)
    for (const c of MASTER_CATALOG) {
      const category_id = catId.get(lc(c.name))!;
      for (const s of c.subs) {
        for (const name of s.items) {
          const k = `${category_id}|${lc(s.name)}|${lc(name)}`;
          const anySub = `${category_id}|*|${lc(name)}`;
          // skip if already in this sub-category, or already in the shop without a sub-category
          if (namesIn.has(k) || (namesIn.has(anySub) && !draftNames.has(anySub))) continue;
          namesIn.add(k);
          draftNames.add(anySub);
          drafts.push({ name, unit: "", price: 0, category_id, subcategory: s.name, stock_qty: 0, low_stock_at: 5, is_active: false });
        }
      }
    }
    for (let i = 0; i < drafts.length; i += 200) {
      await writeRows((r) => supabase.from("products").insert(r), drafts.slice(i, i + 200));
    }

    if (hideSamples) {
      await supabase.from("products").update({ is_active: false }).in("name", SAMPLE_PRODUCT_NAMES).is("image_url", null);
    }

    done(["/", "/products", "/admin/products", "/admin/inventory", "/admin/photos", "/admin/pricelist"]);
    return { ok: true, added: insertPriced.length, updated, drafts: drafts.length };
  } catch (e) {
    const msg = (e as { message?: string })?.message;
    return fail(msg ? new Error(msg) : e);
  }
}

/** Quick edit from the Price list screen. */
export async function quickUpdateProduct(
  id: string,
  v: { unit: string; price: number | null; mrp: number | null; stock_qty: number | null; is_active: boolean },
): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    if (v.price == null || !(v.price >= 0)) throw new Error("Enter a valid price");
    if (v.is_active && v.price <= 0) throw new Error("Enter a price before showing it in the shop");
    if (v.stock_qty != null && v.stock_qty < 0) throw new Error("Stock can't be negative");
    const row: Record<string, unknown> = {
      unit: v.unit.trim(),
      price: v.price,
      mrp: v.mrp,
      is_active: v.is_active,
    };
    if (v.stock_qty != null) row.stock_qty = Math.floor(v.stock_qty);
    const { error } = await supabase.from("products").update(row).eq("id", id);
    if (error) throw error;
    return done(["/", "/products", "/admin/products", "/admin/inventory", "/admin/pricelist"]);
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

// ------------------------------------------------------------------ wallet & khata

const walletPaths = ["/admin/wallet", "/admin/customers", "/admin", "/wallet"];
async function walletRpc(fn: string, args: Record<string, unknown>): Promise<ActionResult> {
  try {
    const supabase = await requireAdminAction();
    const { error } = await supabase.rpc(fn, args);
    if (error) throw new Error(error.message);
    return done(walletPaths);
  } catch (e) {
    return fail(e);
  }
}

export async function approveTopup(id: string) {
  return walletRpc("approve_topup", { p_id: id });
}
export async function rejectTopup(id: string) {
  return walletRpc("reject_topup", { p_id: id });
}
/** kind "payment": customer paid khata dues (+). kind "adjust": correction (+ or −). */
export async function walletEntry(customerId: string, amount: number, kind: "payment" | "adjust", note: string) {
  if (!Number.isFinite(amount) || amount === 0) return { error: "Enter an amount" } as ActionResult;
  return walletRpc("admin_wallet_entry", { p_customer: customerId, p_amount: amount, p_kind: kind, p_note: note || null });
}
export async function setCreditLimit(customerId: string, limit: number) {
  return walletRpc("set_credit_limit", { p_customer: customerId, p_limit: limit });
}
export async function refundOrderToWallet(orderId: string) {
  const r = await walletRpc("refund_order_to_wallet", { p_order: orderId });
  if ("ok" in r) revalidatePath("/admin/orders");
  return r;
}

// ------------------------------------------------------------------ photos from Open Food Facts

export async function findProductPhotos(query: string) {
  try {
    await requireAdminAction();
    const { searchOpenFoodFacts } = await import("@/lib/server/openFoodFacts");
    return { ok: true as const, photos: await searchOpenFoodFacts(query) };
  } catch (e) {
    return { error: (e as Error).message || "Search failed. Try again in a minute." };
  }
}

/** Copies the chosen Open Food Facts photo into the shop's own storage and sets it on the product. */
export async function saveFoundPhoto(productId: string, imageUrl: string): Promise<ActionResult & { url?: string }> {
  try {
    const supabase = await requireAdminAction();
    const { isOpenFoodFactsImage, downloadImage } = await import("@/lib/server/openFoodFacts");
    if (!isOpenFoodFactsImage(imageUrl)) throw new Error("Only Open Food Facts photos can be used here");
    const { bytes, type } = await downloadImage(imageUrl);
    const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
    const path = `products/off-${crypto.randomUUID()}.${ext}`;
    const { error: ue } = await supabase.storage.from("product-images").upload(path, bytes, { contentType: type });
    if (ue) throw ue;
    const url = supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
    const { error } = await supabase.from("products").update({ image_url: url }).eq("id", productId);
    if (error) throw error;
    done(["/", "/products", "/admin/products", "/admin/photos"]);
    return { ok: true, url };
  } catch (e) {
    return fail(e);
  }
}
