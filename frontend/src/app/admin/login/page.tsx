"use client";

import { API_BASE_URL } from "@/lib/api";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import ServiceScene from "./ServiceScene";
import FootballMotion from "./FootballMotion";
import styles from "./login.module.css";

export default function AdminLoginPage() {
  const router = useRouter();
  const reducedMotion = useReducedMotion() ?? false;
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/staff/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Invalid Username / Staff ID or Password");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Unable to reach the authentication server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return <main className={styles.page}>
    <div className={styles.stage}>
      <ServiceScene reducedMotion={reducedMotion} />
      <svg className={styles.mobileDivider} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 100 L100 0" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
    <svg className={styles.divider} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 100 L100 0" vectorEffect="non-scaling-stroke" />
    </svg>
    <FootballMotion reducedMotion={reducedMotion} />
    <section className={styles.formArea} aria-labelledby="login-heading">
      <div className={styles.formHeading}>
        <div className={styles.welcomeRow}>
          <Image src="/images/porunai-logo-en.png" alt="Porunai Sports & Recreation Club"
            width={150} height={72} className={styles.formLogo} priority />
          <h1 id="login-heading">Welcome back</h1>
        </div>
        <p>Sign in to Porunai Command Studio.</p>
      </div>
      <form onSubmit={handleLogin} className={styles.form}>
        <label className={styles.field} htmlFor="staff-identifier">
          <span>Username or Staff ID</span>
          <input id="staff-identifier" autoComplete="username" name="identifier" required value={identifier}
            onChange={e => setIdentifier(e.target.value)} placeholder="Enter username or staff ID" />
        </label>
        <div className={styles.field}>
          <label htmlFor="staff-password">Password</label>
          <div className={styles.passwordWrap}>
            <input id="staff-password" autoComplete="current-password" name="password" required
              type={showPassword ? "text" : "password"} value={password}
              onChange={e => setPassword(e.target.value)} placeholder="Enter your password" />
            <button type="button" className={styles.eye} onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button type="submit" disabled={submitting} className={styles.submit}>
          <span>{submitting ? "Signing in…" : "Sign in"}</span>
          <span className={styles.buttonArrow} aria-hidden="true">
            {submitting ? <Loader2 className={styles.spinner} size={19} /> : <ArrowRight size={19} />}
          </span>
        </button>
      </form>
      <Link href="/" className={styles.back}><ArrowLeft size={15} /> Back to website</Link>
    </section>
  </main>;
}
