// Connection details for your Supabase project, set at build time.
//
// Both are meant to be public: the publishable (anon) key only lets the
// site call what the database's row-level security allows. Visitors can
// submit an inquiry and nothing else; reading them needs an admin login.
export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? "").replace(/\/+$/, "");
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

// Sends an inquiry through the database's submit_inquiry() function. A
// plain fetch keeps the Supabase library out of every visitor's download.
// Resolves to { ok: true } or { ok: false, error: "invalid" | "busy" }.
export async function submitInquiry({ name, email, message, houseId, houseAddress, page, website }) {
  if (!isSupabaseConfigured) throw new Error("Supabase is not configured (VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY)");
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_inquiry`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      p_name: name,
      p_email: email,
      p_message: message ?? "",
      p_house_id: houseId ?? null,
      p_house_address: houseAddress ?? null,
      p_page: page ?? null,
      p_website: website ?? null,
    }),
  });
  if (!response.ok) throw new Error(`Supabase responded ${response.status}`);
  return response.json();
}
