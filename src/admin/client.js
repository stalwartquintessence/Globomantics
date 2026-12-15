import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "../supabase";

// One Supabase client for the admin pages, created on first use. The
// session (your login) is kept in this browser until you sign out.
let client;
export const getClient = () => {
  client ??= createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "globomantics-admin" },
  });
  return client;
};
