/**
 * Public Supabase settings. Both are meant to be public: every visitor's
 * browser receives them. (The SECRET key stays only in Netlify as
 * SUPABASE_SERVICE_ROLE_KEY and is never written here.)
 */
export const SUPABASE_URL = "https://bgdmkbbxezivzdpctgew.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_fuRkYdek0uuhbqWbyb2FFg_dZTN73Jq";

/**
 * Shop owner mobile numbers (91 + 10 digits). These become admin automatically
 * the first time they log in. To add a staff member, add their number here.
 */
export const OWNER_PHONES = ["919177993322"];
