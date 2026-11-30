"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, type AuthResponse } from "@/lib/api";
import { setSession } from "@/lib/auth";
import Image from "next/image";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const d = await api<AuthResponse>("/api/auth/login", { email, password });
      // d.user comes straight from the login response - no extra fetch needed.
      // Writes the cookies proxy.ts and app/page.tsx read.
      setSession(d.token, d.user);
      router.replace("/");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    // min-h-dvh sits on the page itself rather than relying on the body's
    // flex child growing into it, and items-stretch lets the grid fill that
    // height. No h-full anywhere: a percentage height against a flex item
    // sized by flex-grow is not reliably resolved across browsers.
    <main className="flex min-h-dvh w-full items-stretch justify-center">
      <div className="grid w-full grid-cols-1 md:grid-cols-2">
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-blue-50 p-6 text-white">
          {/* Decorative circles. Each one is pushed partly past an edge and the
              parent's overflow-hidden clips it, leaving a half/quarter circle.
              They are purely visual, so hide them from assistive tech. */}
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
           <h3 className="text-blue-900 text-xl font-poppins" >Your space to work, create, and grow</h3>
           </section>
        </div>

      <div className="flex w-full justify-center items-center p-6">
        <div className = "flex flex-col w-3/4">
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
            disabled={busy}
            className="rounded-md bg-blue-500 p-4 font-lg text-background disabled:opacity-50 hover:bg-blue-600"
          >
            {busy ? "Logging in…" : "Log in"}
          </button>
        </form>

        <p className="p-5 text-center">Or</p>
        <section className="flex flex-row justify-around "> 
            <button className="bg-gray-100 p-5 w-50 rounded-2xl flex flex-row justify-around items-center">
              <Image 
                src='/google-logo.png'
                alt="Login Google"
                width={20}
                height={20}
                priority
              />
              <p>Google</p>
            </button>
             <button className="bg-gray-100 p-5 w-50 rounded-2xl flex flex-row justify-around items-center">
              <Image 
                src='/apple-logo.png'
                alt="Login apple"
                width={20}
                height={20}
                priority
              />
              <p>Apple Id</p>
            </button>
        </section>
        
       

         <section className="mt-6 text-md text-zinc-600 dark:text-zinc-400">
          <Link href="/forgotpassword" className="underline">
            Forgot password?
          </Link>

           <p className="mt-6 text-md text-zinc-600 dark:text-zinc-400">
          Don't have an account?{" "}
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