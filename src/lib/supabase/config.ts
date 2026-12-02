/**
 * Public Supabase settings. Both are meant to be public: every visitor's
 * browser receives them. (The SECRET key stays only in Netlify as
 * SUPABASE_SERVICE_ROLE_KEY and is never written here.)
 */
export const SUPABASE_URL = "https://oqlsqdjyfwmsttxdxhgt.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_bDB4EOsU_EE5ih5bgNaG4Q_0a7fVyw-";

/**
 * Shop owner mobile numbers (91 + 10 digits). They become SUPER ADMIN automatically
 * when they log in. The super admin adds other admins from Admin → Team.
 */
export const OWNER_PHONES = ["919177993322"];
