"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Eye,
  EyeOff,
  FileText,
  LockKeyhole,
} from "lucide-react";
import { demoAccounts } from "@/lib/demo-accounts";
import type { Role } from "@/lib/workflow";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function useDemo(role: Role) {
    setEmail(demoAccounts[role].email);
    setPassword(demoAccounts[role].password);
    setError("");
  }

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error?.message || "Unable to sign in.");
      window.location.replace("/");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-aside">
        <div className="brand login-brand">
          <div className="brand-mark">
            <ClipboardList size={26} />
          </div>
          <div>
            request<span>desk</span>
            <small>WORKSPACE</small>
          </div>
        </div>
        <div className="login-intro">
          <h2>
            Every request.
            <br />
            One clear workflow.
          </h2>
          <p>Create, submit and review requests together with confidence.</p>
          <div className="login-preview">
            <div className="login-preview-heading">
              <ClipboardList size={19} /> Request activity
            </div>
            <div className="login-preview-row">
              <div className="stat-icon draft">
                <FileText size={20} />
              </div>
              <div>
                <strong>Create a request</strong>
                <small>Prepare the details</small>
              </div>
              <span className="badge draft">
                <span className="dot" />
                Draft
              </span>
            </div>
            <div className="login-preview-row">
              <div className="stat-icon submitted">
                <Clock3 size={20} />
              </div>
              <div>
                <strong>Submit for review</strong>
                <small>Send to a reviewer</small>
              </div>
              <span className="badge submitted">
                <span className="dot" />
                Submitted
              </span>
            </div>
            <div className="login-preview-row">
              <div className="stat-icon approved">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <strong>Make a decision</strong>
                <small>Complete the workflow</small>
              </div>
              <span className="badge approved">
                <span className="dot" />
                Approved
              </span>
            </div>
          </div>
        </div>
        <div className="login-aside-footer">
          <LockKeyhole size={15} /> Secure, role-based request management
        </div>
      </section>
      <section className="login-main">
        <div className="login-form-wrap">
          <div className="eyebrow">REQUEST DESK</div>
          <h1>Sign in to your workspace</h1>
          <p className="login-subtitle">
            Enter your account details to manage requests.
          </p>
          <form className="login-form" onSubmit={signIn}>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={busy}
            />
            <label htmlFor="password">Password</label>
            <div className="password-field">
              <input
                id="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={busy}
              />
              <button
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}
            <button
              type="submit"
              className="primary login-submit"
              disabled={busy}
            >
              {busy ? "Signing in…" : "Sign in"}
              <ArrowRight size={18} />
            </button>
          </form>
          <div className="demo-accounts">
            <div className="demo-accounts-heading">
              <span /> Try a demo account <span />
            </div>
            <p>Select an account to fill in its credentials.</p>
            <div className="demo-account-grid">
              <button
                type="button"
                onClick={() => useDemo("Creator")}
                disabled={busy}
              >
                <span className="avatar">AM</span>
                <span>
                  <strong>Creator</strong>
                  <small>Alex Morgan</small>
                </span>
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => useDemo("Reviewer")}
                disabled={busy}
              >
                <span className="avatar reviewer-avatar">JC</span>
                <span>
                  <strong>Reviewer</strong>
                  <small>Jamie Chen</small>
                </span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
        <div className="login-footer">
          Request Desk · Prewise Digital assignment
        </div>
      </section>
    </main>
  );
}
