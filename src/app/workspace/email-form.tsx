"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styles from "./workspace.module.css";

const maxText = 12000;
const maxImageBytes = 3 * 1024 * 1024;
const imageTypes = ["image/png", "image/jpeg", "image/webp"];
const progressSteps = ["Reading the email…", "Finding tasks and deadlines…", "Drafting a reply…"];

export function EmailForm({ remaining, limit, initialText = "", source }: { remaining: number | null; limit: number; initialText?: string; source?: "outlook" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [text, setText] = useState(initialText);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!image) return setPreview("");
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  useEffect(() => {
    if (!busy) return setStep(0);
    const timer = setInterval(() => setStep((value) => Math.min(value + 1, progressSteps.length - 1)), 3500);
    return () => clearInterval(timer);
  }, [busy]);

  function chooseImage(file: File | null | undefined) {
    setError("");
    if (!file) return;
    if (!imageTypes.includes(file.type)) return setError("Use a PNG, JPEG or WebP screenshot.");
    if (file.size > maxImageBytes) return setError("Choose a screenshot under 3 MB.");
    setImage(file);
  }

  function pasteImage(event: ClipboardEvent) {
    if (busy) return;
    const file = [...event.clipboardData.files].find((item) => imageTypes.includes(item.type));
    if (!file) return;
    event.preventDefault();
    chooseImage(file);
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (busy) return;
    chooseImage(event.dataTransfer.files[0]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const body = new FormData();
    if (source) body.set("source", source);
    body.set("time_zone", Intl.DateTimeFormat().resolvedOptions().timeZone);
    if (!image) {
      if (!text.trim()) return setError("Paste the email text first.");
      body.set("text", text);
    } else {
      body.set("image", image);
    }
    setBusy(true);
    try {
      const response = await fetch("/api/analyze", { method: "POST", body });
      const result = await response.json().catch(() => null);
      if (!response.ok || typeof result?.id !== "string") throw new Error(result?.error ?? "Analysis is temporarily unavailable. Try again shortly.");
      setText("");
      setImage(null);
      router.push(`/workspace?plan=${encodeURIComponent(result.id)}#plan-${encodeURIComponent(result.id)}`);
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Analysis failed.");
    } finally {
      setBusy(false);
    }
  }

  const outOfAnalyses = remaining === 0;

  return (
    <form onSubmit={submit} onPaste={pasteImage} aria-describedby="analysis-note">
      <fieldset disabled={busy}>
        <legend>Analyze an email</legend>
        <div className={styles.inputArea} data-dragging={dragging || undefined}
          onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true); }}
          onDragLeave={() => setDragging(false)} onDrop={drop}>
        {!image ? (
          <div>
            <textarea aria-label="Email text" name="text" rows={9} value={text}
              onChange={(event) => setText(event.target.value.slice(0, maxText))}
              placeholder="Paste the email you want to analyze, including who it's from. You can also paste a screenshot here." />
            <p className={styles.counter} data-near={text.length > maxText * 0.9 || undefined} aria-live="polite">
              {text.length.toLocaleString()} / {maxText.toLocaleString()} characters
              {text.length >= maxText && " · Limit reached. Remove quoted replies or signatures to fit."}
            </p>
          </div>
        ) : (
          <div className={styles.dropZone}>
            {preview ? <img src={preview} alt="Screenshot to analyze" className={styles.previewImage} /> : null}
            <p>{image.name}</p>
            <div className={styles.controlRow}>
              <button type="button" onClick={() => fileInput.current?.click()}>Replace screenshot</button>
              <button type="button" onClick={() => setImage(null)}>Remove screenshot</button>
            </div>
            {text.trim() && <p className={styles.hint}>Screenshot selected. Remove it to use your pasted text.</p>}
          </div>
        )}
        </div>
        {!image && <div className={styles.controlRow}>
          <button type="button" onClick={() => fileInput.current?.click()}>Attach screenshot</button>
          <span className={styles.hint}>Or paste or drop one above. Up to 3 MB.</span>
        </div>}
        <input ref={fileInput} className={styles.visuallyHidden} type="file" accept={imageTypes.join(",")} tabIndex={-1}
          aria-label="Screenshot file" onChange={(event) => { chooseImage(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />
        <div className={styles.submitRow}>
          <button type="submit" className={styles.primary} disabled={outOfAnalyses}>{busy ? "Analyzing…" : "Analyze email"}</button>
          {busy
            ? <span className={styles.muted} role="status">{progressSteps[step]}</span>
            : remaining !== null && <span className={styles.muted}>{outOfAnalyses ? "Monthly allowance reached. Compare plans in Account. Resets on the 1st (UTC)." : `${remaining} of ${limit} analyses left this month`}</span>}
        </div>
      </fieldset>
      {error && <p role="alert" className={styles.formError}>{error}</p>}
    </form>
  );
}
