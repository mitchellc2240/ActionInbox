"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createAuthClient } from "@neon/auth/next";
import styles from "./account.module.css";

const auth = createAuthClient();

type Message = { text: string; error: boolean };

export function AccountForm({ email, name, initialMode = "signin", returnTo = "/overview" }: {
  email?: string; name?: string | null; initialMode?: "signin" | "signup"; returnTo?: "/overview" | "/workspace" | "/outlook/import";
}) {
  const [signup, setSignup] = useState(initialMode === "signup");
  const [showPassword, setShowPassword] = useState(false);
  const [recovery, setRecovery] = useState<"request" | "reset" | null>(null);
  const [verifyAddress, setVerifyAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessageState] = useState<Message | null>(null);
  const setMessage = (text: string, error = false) => setMessageState(text ? { text, error } : null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const credentials = {
      email: String(fields.get("email")).trim(),
      password: String(fields.get("password")),
    };

    setBusy(true);
    setMessage("");
    try {
      if (verifyAddress) {
        const { error } = await auth.emailOtp.verifyEmail({
          email: verifyAddress,
          otp: String(fields.get("otp")).trim(),
        });
        if (error) {
          setMessage("Check the verification code or request a new one.", true);
          return;
        }
        window.location.assign(returnTo);
        return;
      }
      if (recovery === "request") {
        await auth.forgetPassword.emailOtp({ email: credentials.email });
        setRecovery("reset");
        setMessage("If an account exists for that address, check your email for a reset code.");
        return;
      }
      if (recovery === "reset") {
        const { error } = await auth.emailOtp.resetPassword({
          ...credentials,
          otp: String(fields.get("otp")).trim(),
        });
        if (error) {
          setMessage("Could not reset your password. Check the code or request a new one.", true);
        } else {
          setRecovery(null);
          setMessage("Password updated. Sign in with your new password.");
        }
        return;
      }
      const { data, error } = signup
        ? await auth.signUp.email({ ...credentials, name: String(fields.get("name")).trim() })
        : await auth.signIn.email(credentials);

      if (error) {
        if (error.code === "EMAIL_NOT_VERIFIED") {
          setVerifyAddress(credentials.email);
          setMessage("Check your email for a verification code, or request a new one.");
          return;
        }
        setMessage(signup
          ? "Could not create your account. If you already have one, sign in instead. Passwords need at least 8 characters."
          : "That email and password didn't match. Check them, or reset your password.", true);
      } else if (signup && !data?.token) {
        setVerifyAddress(credentials.email);
        setMessage("Check your email for a verification code.");
      } else {
        window.location.assign(returnTo);
      }
    } catch {
      setMessage("Accounts are temporarily unavailable. Try again shortly.", true);
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    setBusy(true);
    try {
      const { error } = await auth.emailOtp.sendVerificationOtp({ email: verifyAddress, type: "email-verification" });
      setMessage(error ? "Could not send a code. Wait a moment and try again." : "A new code was sent. Check your email.", Boolean(error));
    } catch {
      setMessage("Could not send a code. Try again shortly.", true);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setMessage("");
    try {
      const { error } = await auth.signOut();
      if (error) throw error;
      window.location.assign("/account");
    } catch {
      setMessage("Could not sign out. Try again.", true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {email ? (
        <div className={styles.profile}>
          <span className={styles.avatar} aria-hidden="true">
            {(name || email).trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}
          </span>
          <div className={styles.identity}><strong>{name || "Your account"}</strong><span>{email}</span></div>
          <button className={styles.secondary} type="button" disabled={busy} onClick={signOut}>Sign out</button>
        </div>
      ) : verifyAddress ? (
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            <p>We sent a verification code to <strong>{verifyAddress}</strong>.</p>
            <label>Verification code<input name="otp" autoComplete="one-time-code" inputMode="numeric" maxLength={12} required /></label>
            <button type="submit" className={styles.submit}>{busy ? "Please wait…" : "Verify email"}</button>
            <div className={styles.links}>
              <button type="button" className={styles.link} onClick={resendVerification}>Send a new code</button>
              <button type="button" className={styles.link} onClick={() => { setVerifyAddress(""); setSignup(false); setMessage(""); }}>Back to sign in</button>
            </div>
          </fieldset>
        </form>
      ) : (
        <form onSubmit={submit} key={String(signup)}>
          <fieldset disabled={busy}>
            {signup && <label>Name<input name="name" autoComplete="name" required maxLength={100} /></label>}
            <label>Email<input name="email" type="email" autoComplete="email" required /></label>
            {recovery === "reset" && <label>Reset code<input name="otp" autoComplete="one-time-code" inputMode="numeric" required maxLength={12} /></label>}
            {recovery !== "request" && <div className={styles.field}>
              <label htmlFor="account-password">{recovery ? "New password" : "Password"}</label>
              <span className={styles.passwordField}>
                <input id="account-password" key={recovery ?? "password"} name="password" type={showPassword ? "text" : "password"} autoComplete={signup || recovery ? "new-password" : "current-password"} required minLength={signup || recovery ? 8 : undefined} maxLength={128} aria-describedby={signup || recovery ? "password-hint" : undefined} />
                <button type="button" className={styles.reveal} onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button>
              </span>
              {(signup || recovery) && <span id="password-hint" className={styles.hint}>At least 8 characters.</span>}
            </div>}
            <button type="submit" className={styles.submit}>{busy ? "Please wait…" : recovery === "request" ? "Send reset code" : recovery === "reset" ? "Reset password" : signup ? "Create free account" : "Sign in"}</button>
            {signup && <p className={styles.hint}>By creating an account, you agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>}
            {recovery ? <>
              <div className={styles.links}>
                {recovery === "reset" && <button type="button" className={styles.link} onClick={() => { setRecovery("request"); setMessage(""); }}>Request a new code</button>}
                <button type="button" className={styles.link} onClick={() => { setRecovery(null); setMessage(""); }}>Back to sign in</button>
              </div>
            </> : <>
              <div className={styles.links}>
                <button type="button" className={styles.link} onClick={() => { setSignup(!signup); setMessage(""); }}>
                  {signup ? "Already have an account? Sign in" : "New here? Create a free account"}
                </button>
                {!signup && <button type="button" className={styles.link} onClick={() => { setRecovery("request"); setMessage(""); }}>Forgot password?</button>}
              </div>
            </>}
          </fieldset>
        </form>
      )}
      {message && <p role={message.error ? "alert" : "status"}>{message.text}</p>}
    </>
  );
}
