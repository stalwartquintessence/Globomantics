import { useEffect, useState } from "react";
import { isSupabaseConfigured } from "../supabase";
import { getClient } from "./client";
import SignIn from "./SignIn";
import Inbox from "./Inbox";

// /admin: your inquiry inbox. Not linked from the site and kept out of
// search engines; the database only lets admin accounts read anything.
const AdminPage = () => {
  const [session, setSession] = useState(undefined); // undefined = checking
  // The database's answer, remembered for the account it was about.
  const [adminCheck, setAdminCheck] = useState({ userId: null, isAdmin: null });
  const supabase = isSupabaseConfigured ? getClient() : null;

  useEffect(() => {
    document.title = "Inquiries · Globomantics";
  }, []);

  // Follow sign-in and sign-out (including the saved session on load).
  useEffect(() => {
    if (!supabase) return undefined;
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next ?? null));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  // Ask the database whether this account may read inquiries.
  const userId = session?.user?.id;
  const isAdmin = adminCheck.userId === userId ? adminCheck.isAdmin : null;
  useEffect(() => {
    if (!supabase || !userId) return undefined;
    let cancelled = false;
    supabase.rpc("is_admin").then(({ data, error }) => {
      if (!cancelled) setAdminCheck({ userId, isAdmin: !error && data === true });
    });
    return () => {
      cancelled = true;
    };
  }, [supabase, userId]);

  const signOut = () => supabase.auth.signOut();

  let content;
  if (!supabase) {
    content = (
      <div className="empty-state">
        <h1>Inbox not set up yet</h1>
        <p>Add your Supabase project URL and publishable key to the site's settings. See supabase/README.md.</p>
      </div>
    );
  } else if (session === undefined || (session && isAdmin === null)) {
    content = <p role="status">Checking your sign-in…</p>;
  } else if (!session) {
    content = <SignIn supabase={supabase} />;
  } else if (!isAdmin) {
    content = (
      <div className="empty-state">
        <h1>No access</h1>
        <p>{session.user.email} isn't an admin for this site.</p>
        <button type="button" className="button button--secondary" onClick={signOut}>
          Sign out
        </button>
      </div>
    );
  } else {
    content = <Inbox supabase={supabase} email={session.user.email} onSignOut={signOut} />;
  }

  return <div className="page admin-page">{content}</div>;
};

export default AdminPage;
