import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useData } from "../context/DataContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import {
  createStaffAccount,
  deleteStaffAccount,
  setStaffPassword,
  updateProfile,
} from "../lib/api.js";
import { errMsg } from "../lib/format.js";
import { ROLE_LABEL } from "../lib/constants.js";

export default function Team() {
  const { user, isDirector, isLeader } = useAuth();
  const { team, reload } = useData();
  const toast = useToast();
  const [busyId, setBusyId] = useState(null);
  const [passwordEditorId, setPasswordEditorId] = useState(null);
  const [passwordDraft, setPasswordDraft] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [newMember, setNewMember] = useState({
    full_name: "", email: "", password: "", role: "forensics_expert",
  });

  function setNewMemberField(field) {
    return (event) => setNewMember((current) => ({ ...current, [field]: event.target.value }));
  }

  async function change(id, patch, okMsg) {
    setBusyId(id);
    try {
      await updateProfile(id, patch);
      toast.show(okMsg);
      await reload();
    } catch (e) {
      toast.show(errMsg(e), true);
    } finally {
      setBusyId(null);
    }
  }

  async function createAccount(event) {
    event.preventDefault();
    setCreateError("");
    setCreating(true);
    try {
      const account = await createStaffAccount({
        full_name: newMember.full_name.trim(),
        email: newMember.email.trim(),
        password: newMember.password,
        role: newMember.role,
      });
      setNewMember({ full_name: "", email: "", password: "", role: "forensics_expert" });
      toast.show(`Staff account created for ${account.email}`);
      await reload();
    } catch (error) {
      setCreateError(errMsg(error));
    } finally {
      setCreating(false);
    }
  }

  function togglePasswordEditor(id) {
    setPasswordEditorId((current) => current === id ? null : id);
    setPasswordDraft("");
    setPasswordConfirm("");
    setPasswordError("");
  }

  async function savePassword(event, id, memberName) {
    event.preventDefault();
    setPasswordError("");
    if (passwordDraft.length < 6 || passwordDraft.length > 128) {
      setPasswordError("Use a password between 6 and 128 characters.");
      return;
    }
    if (passwordDraft !== passwordConfirm) {
      setPasswordError("The passwords do not match.");
      return;
    }

    setBusyId(id);
    try {
      await setStaffPassword(id, passwordDraft);
      setPasswordEditorId(null);
      setPasswordDraft("");
      setPasswordConfirm("");
      toast.show(`Password updated. ${memberName} can now sign in with the new password.`);
    } catch (error) {
      setPasswordError(errMsg(error));
    } finally {
      setBusyId(null);
    }
  }

  async function removeAccount(member) {
    const confirmed = window.confirm(
      `Permanently delete ${member.full_name}'s account? Assigned appointments will become unassigned, but appointment records will remain. This cannot be undone.`
    );
    if (!confirmed) return;

    setBusyId(member.id);
    try {
      await deleteStaffAccount(member.id);
      if (passwordEditorId === member.id) togglePasswordEditor(member.id);
      toast.show(`${member.full_name}'s account was permanently deleted.`);
      await reload();
    } catch (error) {
      toast.show(errMsg(error), true);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <h1 className="page-title">Team</h1>
      <p className="muted">
        Directors create accounts and manage roles. Directors and Assistant Directors can change staff passwords or permanently delete staff accounts.
      </p>
      {isDirector && (
        <form className="team-create" onSubmit={createAccount}>
          <h2>Create staff account</h2>
          <p className="muted">Staff sign in with their email and the password you set. Share passwords privately.</p>
          <div className="team-create-grid">
            <label>
              Full name
              <input className="input" value={newMember.full_name} onChange={setNewMemberField("full_name")}
                     autoComplete="name" maxLength={120} required />
            </label>
            <label>
              Login email
              <input className="input" type="email" value={newMember.email} onChange={setNewMemberField("email")}
                     autoComplete="email" maxLength={254} required />
            </label>
            <label>
              Initial password
              <input className="input" type="password" value={newMember.password}
                     onChange={setNewMemberField("password")} autoComplete="new-password"
                     minLength={6} maxLength={128} required />
              <span className="muted">Use at least 6 characters.</span>
            </label>
            <label>
              Access level
              <select className="input" value={newMember.role} onChange={setNewMemberField("role")}>
                <option value="forensics_expert">Forensics Expert - all appointments (edit assigned only)</option>
                <option value="assistant_director">Assistant Director - all appointments and finance</option>
              </select>
            </label>
          </div>
          {createError && <div className="form-err show" role="alert">{createError}</div>}
          <button className="btn primary" type="submit" disabled={creating}>
            {creating ? "Creating account…" : "Create account"}
          </button>
        </form>
      )}
      <div className="team-grid">
        {team.map((t) => {
          const initials = t.full_name.split(/\s+/).filter(Boolean).slice(0, 2)
            .map((w) => w[0]).join("").toUpperCase() || "?";
          const me = t.id === user.id;
          const canManageAccount = isLeader && !me && t.role !== "director";
          return (
            <div className="member" key={t.id}>
              <div className="avatar">{initials}</div>
              <div className="mname">{t.full_name}{me && <span className="you">YOU</span>}</div>
              <div className="mrole">{ROLE_LABEL[t.role] || t.role}{!t.active && <b> · inactive</b>}</div>
              <div className="actions">
                {isDirector && !me && t.role !== "director" ? (
                  <>
                    <select className="input small-input" value={t.role} disabled={busyId === t.id}
                            onChange={(e) => change(t.id, { role: e.target.value }, "Role updated")}>
                      {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <button className={"btn small " + (t.active ? "danger" : "")} disabled={busyId === t.id}
                            onClick={() => change(t.id, { active: !t.active },
                              t.active ? "Account deactivated" : "Account activated")}>
                      {t.active ? "Deactivate" : "Activate"}
                    </button>
                  </>
                ) : (
                  <span className="muted">{t.active ? "Active" : "Deactivated"}</span>
                )}
                {canManageAccount && (
                  <>
                    <button
                      className="btn small"
                      type="button"
                      disabled={busyId === t.id}
                      aria-label={`Change password for ${t.full_name}`}
                      onClick={() => togglePasswordEditor(t.id)}
                    >
                      Change password
                    </button>
                    <button
                      className="btn small danger"
                      type="button"
                      disabled={busyId === t.id}
                      aria-label={`Delete ${t.full_name}`}
                      onClick={() => removeAccount(t)}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
              {canManageAccount && passwordEditorId === t.id && (
                <form className="member-password-form" onSubmit={(event) => savePassword(event, t.id, t.full_name)}>
                  <label>
                    New password
                    <input
                      className="input"
                      type="password"
                      autoComplete="new-password"
                      minLength={6}
                      maxLength={128}
                      value={passwordDraft}
                      onChange={(event) => { setPasswordDraft(event.target.value); setPasswordError(""); }}
                      required
                    />
                  </label>
                  <label>
                    Confirm password
                    <input
                      className="input"
                      type="password"
                      autoComplete="new-password"
                      minLength={6}
                      maxLength={128}
                      value={passwordConfirm}
                      onChange={(event) => { setPasswordConfirm(event.target.value); setPasswordError(""); }}
                      required
                    />
                  </label>
                  {passwordError && <div className="form-err show" role="alert">{passwordError}</div>}
                  <div className="actions">
                    <button className="btn primary small" type="submit" disabled={busyId === t.id}>
                      {busyId === t.id ? "Saving…" : "Save password"}
                    </button>
                    <button className="btn small" type="button" onClick={() => togglePasswordEditor(t.id)}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
