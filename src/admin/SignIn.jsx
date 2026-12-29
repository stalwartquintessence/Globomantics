import { useState } from "react";
import { Mark } from "../brand/Logo";

const SignIn = ({ supabase }) => {
  const [status, setStatus] = useState("idle"); // idle | signing-in | error
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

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
      <Mark size={40} />
      <h1 id="signin-title">Sign in to your inbox</h1>
      <p className="admin-muted">Read and answer inquiries from the site.</p>
      <form className="admin-signin__form" onSubmit={onSubmit} aria-labelledby="signin-title">
        <div className="field">
          <label htmlFor="admin-email">Email</label>
          <input id="admin-email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="field">
          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
          />
        </div>
        <label className="admin-signin__show">
          <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} />
          Show password
        </label>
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
