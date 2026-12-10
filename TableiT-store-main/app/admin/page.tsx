"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setLoading(false);
    if (!res.ok) {
      setError("Incorrect password");
      return;
    }
    router.push("/admin/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-[4px] bg-paper-100 p-8 text-ink-900 shadow-[0_18px_40px_-20px_rgba(0,0,0,.55)]"
      >
        <div className="mb-6 flex items-center gap-2.5 font-display text-xl font-semibold">
          <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[3px] bg-gradient-to-br from-brass-300 to-brass-700 text-sm font-bold text-ink-900">
            T
          </span>
          TableiT admin
        </div>
        <label className="mb-5 block">
          <span className="mb-1.5 block text-[12.5px] font-medium">Password</span>
          <input
            required
            autoFocus
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-[3px] border border-ink-900/20 bg-white/60 px-3.5 py-2.5 text-sm outline-none focus:border-brass-500"
          />
        </label>
        {error && <p className="mb-4 text-[12.5px] text-rust">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-[3px] bg-ink-900 py-3 text-sm font-semibold text-paper-100 hover:bg-wood-800 disabled:opacity-50"
        >
          {loading ? "Checking…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
