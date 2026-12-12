"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, type AuthResponse } from "@/lib/api";
import { setSession } from "@/lib/auth";
import Image from "next/image";

declare global {
  interface Window {
    google?: any;
  }
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

function loadScript(src: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.getElementById(id)) {
      const el = document.getElementById(id) as HTMLScriptElement;
      if ((el as any).dataset.loaded === "true") return resolve();
      el.addEventListener("load", () => resolve(), { once: true });
      el.addEventListener("error", () => reject(new Error(`Failed to load ${src}`)), { once: true });
      return;
    }
    const s = document.createElement("script");
    s.id = id;
    s.src = src;
    s.async = true;
    s.defer = true;
    s.onload = () => {
      (s as any).dataset.loaded = "true";
      resolve();
    };
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [socialBusy, setSocialBusy] = useState(false);
  const [pendingGoogleCredential, setPendingGoogleCredential] = useState<string | null>(null);
  const [role, setRole] = useState<"employer" | "freelancer">("freelancer");
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const completeLogin = (d: AuthResponse) => {
    setSession(d.token, d.user);
    router.replace("/");
  };

  const handleGoogleCredential = async (credential: string, selectedRole?: string) => {
    setError("");
    setSocialBusy(true);
    try {
      const body: any = { credential };
      if (selectedRole) body.role = selectedRole;
      const d = await api<AuthResponse>("/api/auth/google", body);
      completeLogin(d);
    } catch (err: any) {
      if (err?.message === "role_required") {
        setPendingGoogleCredential(credential);
      } else {
        setError(err?.message || "Google sign-in failed");
      }
    } finally {
      setSocialBusy(false);
    }
  };

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;

    loadScript("https://accounts.google.com/gsi/client", "google-gsi")
      .then(() => {
        if (cancelled || !window.google || !googleBtnRef.current) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response: any) => {
            if (response?.credential) {
              void handleGoogleCredential(response.credential);
            } else {
              setError("Google sign-in failed");
            }
          },
          ux_mode: "popup",
        });

        // Render Google's real button into a transparent overlay so our custom
        // styling stays visible while the click is handled by Google.
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          width: 260,
          text: "signin_with",
        });
      })
      .catch(() => {
        if (!cancelled) setError("Unable to load Google sign-in");
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const d = await api<AuthResponse>("/api/auth/login", { email, password });
      completeLogin(d);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const continueWithRole = async () => {
    if (!pendingGoogleCredential) return;
    await handleGoogleCredential(pendingGoogleCredential, role);
    setPendingGoogleCredential(null);
  };

  return (
    <main className="flex min-h-dvh w-full items-stretch justify-center">
      <div className="grid w-full grid-cols-1 md:grid-cols-2">
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-blue-50 p-6 text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-blue-200/60 md:h-80 md:w-80"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-blue-100/80 md:h-64 md:w-64"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-28 -right-24 h-72 w-72 rounded-full bg-blue-300/40 md:h-96 md:w-96"
          />

          <section className="relative z-10 flex flex-col items-center justify-center p-0">
            <h3 className="text-blue-900 text-3xl font-bold font-poppins"> Welcome to</h3>
            <Image
              src="/kantowork_logo.svg"
              alt="KantoWork logo"
              width={2000}
              height={2000}
              priority
              className="h-auto w-full max-w-md"
            />
            <h3 className="text-blue-900 text-xl font-poppins">Your space to work, create, and grow</h3>
          </section>
        </div>

        <div className="flex w-full justify-center items-center p-6">
          <div className="flex flex-col w-3/4">
            <h1 className="text-2xl text-center font-semibold text-blue-600">Welcome back!</h1>
            <p className="text-center">Please login to continue</p>
            {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
            <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                required
                className="rounded-xl border bg-gray-100 border-black/10 p-4 dark:border-white/15"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                required
                className="rounded-xl border bg-gray-100 border-black/10 p-4 dark:border-white/15"
              />
              <button
                type="submit"
                disabled={busy || socialBusy}
                className="rounded-md bg-blue-500 p-4 font-lg text-background disabled:opacity-50 hover:bg-blue-600"
              >
                {busy ? "Logging in…" : "Log in"}
              </button>
            </form>

            <p className="p-5 text-center">Or</p>
            <section className="flex flex-row justify-around ">
              <div className="relative bg-gray-100 p-5 w-50 rounded-2xl flex flex-row justify-around items-center overflow-hidden">
                {/* Real Google button rendered here, transparent but clickable. */}
                <div
                  ref={googleBtnRef}
                  className="absolute inset-0 z-10 overflow-hidden opacity-0 [&_iframe]:!w-full [&_iframe]:!h-full [&>div]:!w-full [&>div]:!h-full"
                  aria-label="Sign in with Google"
                />
                <Image
                  src="/google-logo.png"
                  alt="Login Google"
                  width={20}
                  height={20}
                  priority
                />
                <p>{socialBusy ? "Signing in…" : "Google"}</p>
              </div>
            </section>

            {pendingGoogleCredential && (
              <div className="mt-4 rounded-xl border border-black/10 bg-gray-50 p-4 dark:border-white/15 dark:bg-zinc-900">
                <p className="text-sm font-medium">Choose your account type to finish signing in</p>
                <div className="mt-3 flex gap-3">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="socialRole"
                      value="freelancer"
                      checked={role === "freelancer"}
                      onChange={() => setRole("freelancer")}
                    />
                    Freelancer
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="socialRole"
                      value="employer"
                      checked={role === "employer"}
                      onChange={() => setRole("employer")}
                    />
                    Employer
                  </label>
                </div>
                <button
                  type="button"
                  onClick={continueWithRole}
                  disabled={socialBusy}
                  className="mt-3 rounded-md bg-blue-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 hover:bg-blue-600"
                >
                  {socialBusy ? "Please wait…" : "Continue"}
                </button>
              </div>
            )}

            {!GOOGLE_CLIENT_ID && (
              <p className="mt-4 text-xs text-amber-600">
                Google sign-in is not configured (missing NEXT_PUBLIC_GOOGLE_CLIENT_ID).
              </p>
            )}

            <section className="mt-6 text-md text-zinc-600 dark:text-zinc-400">
              <Link href="/forgotpassword" className="underline">
                Forgot password?
              </Link>

              <p className="mt-6 text-md text-zinc-600 dark:text-zinc-400">
                Don&apos;t have an account?{" "}
                <Link href="/signup" className="underline">
                  Sign up
                </Link>
              </p>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
