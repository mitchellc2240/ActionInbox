"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styles from "./workspace.module.css";

const maxText = 12000;
const maxImageBytes = 3 * 1024 * 1024;
const imageTypes = ["image/png", "image/jpeg", "image/webp"];
const progressSteps = ["Reading the email…", "Finding tasks and deadlines…", "Drafting a reply…"];

export function EmailForm({ remaining, limit }: { remaining: number | null; limit: number }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [inputMode, setInputMode] = useState<"text" | "image">("text");
  const [text, setText] = useState("");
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
    setInputMode("image");
  }

  function pasteImage(event: ClipboardEvent) {
    const file = [...event.clipboardData.files].find((item) => imageTypes.includes(item.type));
    if (!file) return;
    event.preventDefault();
    chooseImage(file);
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    chooseImage(event.dataTransfer.files[0]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const body = new FormData();
    body.set("time_zone", Intl.DateTimeFormat().resolvedOptions().timeZone);
    if (inputMode === "text") {
      if (!text.trim()) return setError("Paste the email text first.");
      body.set("text", text);
    } else {
      if (!image) return setError("Choose, drop or paste a screenshot first.");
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
        <div className={styles.segmented} role="group" aria-label="Input type">
          <button type="button" aria-pressed={inputMode === "text"} onClick={() => setInputMode("text")}>Paste email</button>
          <button type="button" aria-pressed={inputMode === "image"} onClick={() => setInputMode("image")}>Screenshot</button>
        </div>
        {inputMode === "text" ? (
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
          <div className={styles.dropZone} data-dragging={dragging || undefined}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)} onDrop={drop}>
            {preview ? <img src={preview} alt="Screenshot to analyze" className={styles.previewImage} /> : null}
            <p>{image ? image.name : "Drop a screenshot here, paste one with Ctrl+V, or"}</p>
            <div className={styles.controlRow}>
              <button type="button" onClick={() => fileInput.current?.click()}>{image ? "Choose a different file" : "Choose a file"}</button>
              {image && <button type="button" onClick={() => setImage(null)}>Remove</button>}
            </div>
            <input ref={fileInput} className={styles.visuallyHidden} type="file" accept={imageTypes.join(",")} tabIndex={-1}
              aria-label="Screenshot file" onChange={(event) => { chooseImage(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />
            <p className={styles.hint}>PNG, JPEG or WebP, up to 3 MB.</p>
          </div>
        )}
        <div className={styles.submitRow}>
          <button type="submit" className={styles.primary} disabled={outOfAnalyses}>{busy ? "Analyzing…" : "Analyze email"}</button>
          {busy
            ? <span className={styles.muted} role="status">{progressSteps[step]}</span>
            : remaining !== null && <span className={styles.muted}>{outOfAnalyses ? "Daily limit reached. It resets at midnight UTC." : `${remaining} of ${limit} analyses left today`}</span>}
        </div>
      </fieldset>
      {error && <p role="alert" className={styles.formError}>{error}</p>}
    </form>
  );
}
