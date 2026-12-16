import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { supabase } from "../lib/supabase.js";

export function signInErrorMessage(error) {
  if (error?.status === 429) return "Too many sign-in attempts. Please wait a few minutes and try again.";
  if (error?.code === "email_not_confirmed") {
    return "This email is not confirmed. Confirm it in Supabase Authentication, then try again.";
  }
  if (error?.code === "invalid_credentials" || /invalid login credentials/i.test(error?.message ?? "")) {
    return "Email or password was not accepted. For an account created under Team, use the exact initial password set by the Director (it may differ from the Director's password). If it was forgotten, reset this user's password in Supabase Authentication → Users.";
  }
  if (error?.status >= 500) return "The sign-in service is temporarily unavailable. Please try again later.";
  return "Could not reach the sign-in service. Check your connection and Supabase project configuration.";
}

export function resetRequestErrorMessage(error) {
  if (error?.status === 429) return "Too many requests. Wait a few minutes before requesting another reset link.";
  return "Could not send the reset email. Check your connection, Supabase redirect settings, and email delivery configuration.";
}

export default function Login({ initialError }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  function showResetRequest() {
    setErr("");
    setPassword("");
    setResetSent(false);
    setResetMode(true);
  }

  async function requestPasswordReset(event) {
    event.preventDefault();
    setErr("");
    setResetSent(false);
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        setErr(resetRequestErrorMessage(error));
        return;
      }
      setResetSent(true);
    } catch {
      setErr("Could not reach the password reset service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const { error } = await signIn(email.trim(), password);
      if (error) {
        setPassword("");
        setErr(signInErrorMessage(error));
      }
    } catch {
      setPassword("");
      setErr("Could not reach the sign-in service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  // Only ever display text, never an error object
  const shown =
    (typeof err === "string" && err) ||
    (!resetMode && typeof initialError === "string" && initialError) ||
    "";

  return (
    <div className="login">
      <form className="login-card" onSubmit={resetMode ? requestPasswordReset : submit}>
        <div className="login-brand">CyberCase</div>
        <div className="login-sub">Appointments desk · Cyber Crime Helpline LLP</div>
        {resetMode && (
          <>
            <h1 className="login-heading">Set a new password</h1>
            <p className="login-password-note">
              Enter your staff email. We&apos;ll send a secure link to verify your account before you set a new password.
            </p>
          </>
        )}
        <label><span>Email</span>
          <input type="email" autoComplete="username" value={email}
                 onChange={(e) => { setEmail(e.target.value); setErr(""); }} required />
        </label>
        {!resetMode && (
          <>
            <label><span>Password</span>
              <input type="password" autoComplete="current-password" value={password}
                     onChange={(e) => { setPassword(e.target.value); setErr(""); }} required />
            </label>
            <p className="login-password-note">
              Staff accounts use the initial password set by the Director; it may differ from the Director&apos;s password.
            </p>
          </>
        )}
        {shown && <div className="form-err show" role="alert">{shown}</div>}
        {resetSent && (
          <div className="login-reset-status" role="status">
            If an account exists for this email, a password reset link is on its way. Check your inbox and spam folder.
          </div>
        )}
        <button className="btn primary block" type="submit" disabled={busy}>
          {busy ? (resetMode ? "Sending link…" : "Signing in…") : (resetMode ? "Send reset link" : "Sign in")}
        </button>
        {resetMode ? (
          <button className="login-reset-link" type="button" onClick={() => {
            setResetMode(false);
            setResetSent(false);
            setErr("");
          }}>
            Back to sign in
          </button>
        ) : (
          <>
            <button className="login-reset-link" type="button" onClick={showResetRequest}>
              Forgot or set a new password?
            </button>
            <p className="login-note">Access is by invitation only. Contact the director to get an account.</p>
          </>
        )}
      </form>
    </div>
  );
}