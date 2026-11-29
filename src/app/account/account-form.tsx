"use client";

import { useState, type FormEvent } from "react";
import { createAuthClient } from "@neon/auth/next";
import styles from "./account.module.css";

const auth = createAuthClient();

export function AccountForm({ email, name }: { email?: string; name?: string | null }) {
  const [signup, setSignup] = useState(false);
  const [recovery, setRecovery] = useState<"request" | "reset" | null>(null);
  const [verifyAddress, setVerifyAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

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
          setMessage("Check the verification code or request a new one.");
          return;
        }
        window.location.assign("/workspace");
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
          setMessage("Could not reset your password. Check the code or request a new one.");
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
        setMessage(signup ? "Could not create your account. Check your details and try again." : "Could not sign in. Check your credentials and email verification.");
      } else if (signup && !data?.token) {
        setVerifyAddress(credentials.email);
        setMessage("Check your email for a verification code.");
      } else {
        window.location.assign("/workspace");
      }
    } catch {
      setMessage("Accounts are temporarily unavailable. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    setBusy(true);
    try {
      const { error } = await auth.emailOtp.sendVerificationOtp({ email: verifyAddress, type: "email-verification" });
      setMessage(error ? "Could not send a code. Wait a moment and try again." : "A new code was sent. Check your email.");
    } catch {
      setMessage("Could not send a code. Try again shortly.");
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
      setMessage("Could not sign out. Try again.");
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
            <p>Verify {verifyAddress}</p>
            <label>Verification code<input name="otp" autoComplete="one-time-code" inputMode="numeric" maxLength={12} required /></label>
            <button type="submit">Verify email</button>
            <button type="button" onClick={resendVerification}>Send a new code</button>
            <button type="button" onClick={() => { setVerifyAddress(""); setSignup(false); setMessage(""); }}>Back to sign in</button>
          </fieldset>
        </form>
      ) : (
        <form onSubmit={submit} key={String(signup)}>
          <fieldset disabled={busy}>
            {signup && <label>Name<input name="name" autoComplete="name" required maxLength={100} /></label>}
            <label>Email<input name="email" type="email" autoComplete="email" required /></label>
            {recovery === "reset" && <label>Reset code<input name="otp" autoComplete="one-time-code" inputMode="numeric" required maxLength={12} /></label>}
            {recovery !== "request" && <label>{recovery ? "New password" : "Password"}<input key={recovery ?? "password"} name="password" type="password" autoComplete={signup || recovery ? "new-password" : "current-password"} required minLength={signup || recovery ? 8 : undefined} maxLength={128} /></label>}
            <button type="submit">{recovery === "request" ? "Send reset code" : recovery === "reset" ? "Reset password" : signup ? "Create account" : "Sign in"}</button>
            {recovery ? <>
              {recovery === "reset" && <button type="button" onClick={() => { setRecovery("request"); setMessage(""); }}>Request a new code</button>}
              <button type="button" onClick={() => { setRecovery(null); setMessage(""); }}>Back to sign in</button>
            </> : <>
              <button type="button" onClick={() => { setSignup(!signup); setMessage(""); }}>
                {signup ? "I already have an account" : "Create an account instead"}
              </button>
              {!signup && <button type="button" onClick={() => { setRecovery("request"); setMessage(""); }}>Forgot password?</button>}
            </>}
          </fieldset>
        </form>
      )}
      {message && <p role="status">{message}</p>}
    </>
  );
}
