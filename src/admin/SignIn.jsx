import { useState } from "react";

const SignIn = ({ supabase }) => {
  const [status, setStatus] = useState("idle"); // idle | signing-in | error
  const [message, setMessage] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    const fields = new FormData(e.target);
    setStatus("signing-in");
    const { error } = await supabase.auth.signInWithPassword({
      email: String(fields.get("email")),
      password: String(fields.get("password")),
    });
    if (error) {
      setMessage(
        error.status === 400 || /invalid/i.test(error.message)
          ? "That email and password don't match an account."
          : "Couldn't sign in. Check your connection and try again."
      );
      setStatus("error");
    }
    // On success the auth listener in AdminPage takes over.
  };

  return (
    <div className="admin-signin">
      <h1 id="signin-title">Sign in to your inbox</h1>
      <p className="admin-muted">Inquiries from the site are kept in your Supabase project.</p>
      <form className="inquiry-form" onSubmit={onSubmit} aria-labelledby="signin-title">
        <div className="field">
          <label htmlFor="admin-email">Email</label>
          <input id="admin-email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="field">
          <label htmlFor="admin-password">Password</label>
          <input id="admin-password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <button type="submit" className="button button--block button--dark" disabled={status === "signing-in"}>
          {status === "signing-in" ? "Signing in…" : "Sign in"}
        </button>
        <div role="status" aria-live="polite" className="form-status">
          {status === "error" && <p className="form-status--error">{message}</p>}
        </div>
      </form>
    </div>
  );
};

export default SignIn;
