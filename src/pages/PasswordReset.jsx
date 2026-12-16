import { useEffect, useState } from "react";
import "../styles.css";
import { configured, supabase } from "../lib/supabase.js";

function passwordUpdateErrorMessage(error) {
  if (error?.status === 429) return "Too many requests. Wait a few minutes before trying again.";
  if (error?.code === "weak_password" || /password.*(weak|short|length)/i.test(error?.message ?? "")) {
    return "Choose a stronger password that meets your Supabase password requirements.";
  }
  return "Could not update your password. Request a fresh reset link and try again.";
}

export default function PasswordReset() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setCheckingSession(false);
      return undefined;
    }

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || event === "INITIAL_SESSION") {
        setHasSession(Boolean(session));
        setCheckingSession(false);
      }
    });

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setErrorMessage("Could not verify the reset link. Request a new one and try again.");
          setHasSession(false);
        } else {
          setHasSession(Boolean(data.session));
        }
        setCheckingSession(false);
      })
      .catch(() => {
        if (!active) return;
        setErrorMessage("Could not verify the reset link. Request a new one and try again.");
        setHasSession(false);
        setCheckingSession(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function submit(event) {
    event.preventDefault();
    setErrorMessage("");
    if (!supabase) {
      setErrorMessage("Password reset is not configured.");
      return;
    }
    if (password.length < 6) {
      setErrorMessage("Use a password with at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMessage(passwordUpdateErrorMessage(error));
        return;
      }
      setUpdated(true);
      setPassword("");
      setConfirmPassword("");
    } catch {
      setErrorMessage("Could not reach the password service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!configured) {
    return <div className="page-msg"><h2>Setup needed</h2><p>Password reset is not configured.</p></div>;
  }

  if (checkingSession) {
    return <div className="login"><div className="login-card" role="status">Verifying your password reset link…</div></div>;
  }

  return (
    <div className="login">
      <section className="login-card">
        <div className="login-brand">CyberCase</div>
        <div className="login-sub">Appointments desk · Cyber Crime Helpline LLP</div>
        {updated ? (
          <>
            <h1 className="login-heading">Password updated</h1>
            <p className="login-password-note">Your new password is ready to use.</p>
            <a className="btn primary block login-continue" href="/">Continue to the staff app</a>
          </>
        ) : !hasSession ? (
          <>
            <h1 className="login-heading">Reset link expired</h1>
            <p className="login-password-note">Request a new password reset link from the sign-in page.</p>
            {errorMessage && <div className="form-err show" role="alert">{errorMessage}</div>}
            <a className="btn primary block login-continue" href="/">Back to sign in</a>
          </>
        ) : (
          <form onSubmit={submit}>
            <h1 className="login-heading">Set a new password</h1>
            <label><span>New password</span>
              <input
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={password}
                onChange={(event) => { setPassword(event.target.value); setErrorMessage(""); }}
                required
              />
            </label>
            <label><span>Confirm new password</span>
              <input
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={confirmPassword}
                onChange={(event) => { setConfirmPassword(event.target.value); setErrorMessage(""); }}
                required
              />
            </label>
            {errorMessage && <div className="form-err show" role="alert">{errorMessage}</div>}
            <button className="btn primary block" type="submit" disabled={busy}>
              {busy ? "Updating password…" : "Set new password"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
