"use client";

import { useMemo, useState } from "react";
import Script from "next/script";
import { formatMoney } from "@/lib/money";
import type { PublicProduct } from "@/lib/types";

declare global {
  interface Window {
    FlutterwaveCheckout?: (config: Record<string, unknown>) => void;
  }
}

type CartState = Record<string, number>;
type DrawerView = "cart" | "details" | "success";

interface DownloadLink {
  name: string;
  quantity: number;
  downloadUrl: string;
}

export default function Storefront({ products }: { products: PublicProduct[] }) {
  const [cart, setCart] = useState<CartState>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [view, setView] = useState<DrawerView>("cart");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloads, setDownloads] = useState<DownloadLink[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const lines = useMemo(
    () =>
      Object.entries(cart)
        .filter(([, qty]) => qty > 0)
        .map(([productId, quantity]) => ({
          product: products.find((p) => p.id === productId)!,
          quantity,
        }))
        .filter((l) => l.product),
    [cart, products]
  );

  const subtotal = lines.reduce((s, l) => s + l.product.price * l.quantity, 0);
  const cartCount = lines.reduce((s, l) => s + l.quantity, 0);
  const currency = products[0]?.currency ?? "NGN";

  function flashToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  }

  function addToCart(productId: string, silent = false) {
    setCart((c) => ({ ...c, [productId]: (c[productId] || 0) + 1 }));
    if (!silent) flashToast("Added to cart");
  }
  function decItem(productId: string) {
    setCart((c) => {
      const next = { ...c, [productId]: (c[productId] || 0) - 1 };
      if (next[productId] <= 0) delete next[productId];
      return next;
    });
  }
  function removeItem(productId: string) {
    setCart((c) => {
      const next = { ...c };
      delete next[productId];
      return next;
    });
  }

  function openCart() {
    setView(lines.length ? "cart" : "cart");
    setDrawerOpen(true);
  }
  function closeDrawer() {
    setDrawerOpen(false);
  }

  function buyNow(productId: string) {
    setCart((c) => ({ ...c, [productId]: c[productId] ? c[productId] : 1 }));
    setView("details");
    setDrawerOpen(true);
  }

  function goToDetails() {
    setError(null);
    setView("details");
  }

  async function submitCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!window.FlutterwaveCheckout) {
      setError("Payment is still loading - give it a second and try again.");
      return;
    }
    if (lines.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name,
          items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't start checkout");

      window.FlutterwaveCheckout({
        public_key: process.env.NEXT_PUBLIC_FLW_PUBLIC_KEY,
        tx_ref: data.txRef,
        amount: data.amount,
        currency: data.currency,
        payment_options: "card, banktransfer, ussd",
        customer: { email, name },
        customizations: {
          title: "TableiT",
          description: lines.map((l) => `${l.quantity}× ${l.product.name}`).join(", "),
        },
        callback: async (response: { transaction_id: string; status: string }) => {
          try {
            const verifyRes = await fetch("/api/checkout/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ transactionId: response.transaction_id }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) throw new Error(verifyData.error || "Payment could not be confirmed");

            setDownloads(verifyData.items);
            setCart({});
            setView("success");
          } catch (err: any) {
            setError(err.message || "Payment could not be confirmed. Contact support if you were charged.");
            setView("details");
          } finally {
            setSubmitting(false);
          }
        },
        onclose: () => {
          setSubmitting(false);
        },
      });
    } catch (err: any) {
      setError(err.message || "Something went wrong. Try again.");
      setSubmitting(false);
    }
  }

  return (
    <>
      <Script src="https://checkout.flutterwave.com/v3.js" strategy="afterInteractive" />

      {/* ---------- header ---------- */}
      <header className="sticky top-0 z-40 border-b border-brass-300/10 bg-gradient-to-b from-wood-950 via-wood-950/95 to-transparent py-5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6">
          <div className="flex items-center gap-2.5 font-display text-xl font-semibold">
            <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[3px] bg-gradient-to-br from-brass-300 to-brass-700 text-sm font-bold text-ink-900 shadow-inner">
              T
            </span>
            TableiT
          </div>
          <nav className="flex items-center gap-8">
            <div className="hidden gap-8 sm:flex">
              <a href="#shop" className="text-sm text-paper-300 hover:text-paper-100">Shop</a>
              <a href="#how" className="text-sm text-paper-300 hover:text-paper-100">How it works</a>
              <a href="#footer" className="text-sm text-paper-300 hover:text-paper-100">Contact</a>
            </div>
            <button
              onClick={openCart}
              className="flex items-center gap-2 rounded-[3px] border border-brass-300/35 px-4 py-2 text-sm hover:border-brass-300 hover:bg-brass-300/5"
            >
              Cart
              <span className="mono flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rust px-1 text-[11px] font-mono font-semibold">
                {cartCount}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main>
        {/* ---------- hero ---------- */}
        <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 py-16 md:grid-cols-2 md:py-24">
          <div>
            <span className="mb-5 inline-flex items-center gap-2.5 font-mono text-[11.5px] uppercase tracking-[0.14em] text-brass-300 before:h-px before:w-[22px] before:bg-brass-500 before:content-['']">
              Digital goods, laid out plain
            </span>
            <h1 className="font-display text-[40px] font-semibold leading-[1.02] sm:text-[56px] md:text-[64px]">
              Everything&apos;s
              <br />
              <em className="font-normal italic text-brass-300">on the table.</em>
            </h1>
            <p className="mt-6 max-w-[460px] text-[17px] leading-relaxed text-paper-300">
              No storefront maze, no upsell pop-ups. Pick what you need, pay in a few
              seconds, and your file lands in your inbox before the kettle&apos;s boiled.
            </p>
            <div className="mt-9 flex flex-wrap gap-3.5">
              <a
                href="#shop"
                className="rounded-[3px] bg-gradient-to-br from-brass-300 to-brass-700 px-6 py-3.5 text-sm font-semibold text-ink-900 shadow-[0_18px_40px_-20px_rgba(0,0,0,.55)] transition-transform hover:-translate-y-0.5"
              >
                Browse the table
              </a>
              <a
                href="#how"
                className="rounded-[3px] border border-brass-300/30 px-6 py-3.5 text-sm hover:border-brass-300"
              >
                How it works →
              </a>
            </div>
          </div>
          <HeroArt />
        </section>

        <div className="border-y border-brass-300/10 py-5">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3.5 px-6 font-mono text-[12px] tracking-[0.04em] text-paper-300">
            <span>Payments secured by <b className="font-semibold text-brass-300">Flutterwave</b></span>
            <span>Instant delivery · <b className="font-semibold text-brass-300">No account required</b></span>
            <span>Built for <b className="font-semibold text-brass-300">Nigerian &amp; African</b> buyers</span>
          </div>
        </div>

        {/* ---------- shop ---------- */}
        <section id="shop" className="mx-auto max-w-6xl px-6 py-22">
          <div className="mb-11 flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="mb-2.5 block font-mono text-[11px] uppercase tracking-[0.14em] text-brass-300">
                The table
              </span>
              <h2 className="font-display text-[28px] font-semibold sm:text-[38px]">
                Pick what&apos;s useful today.
              </h2>
            </div>
            <p className="max-w-[360px] text-[14.5px] text-paper-300">
              Every item is a straightforward, single-purchase download — guides,
              templates and trackers built from real experience, not theory.
            </p>
          </div>

          {products.length === 0 ? (
            <p className="text-paper-300">
              Nothing&apos;s on the table yet — add your first product from{" "}
              <a href="/admin" className="text-brass-300 underline">the admin dashboard</a>.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p, i) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  tilt={i % 3 === 0 ? -0.6 : i % 3 === 1 ? 0.7 : -0.9}
                  onAdd={() => addToCart(p.id)}
                  onBuyNow={() => buyNow(p.id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* ---------- how it works ---------- */}
        <section id="how" className="mx-auto max-w-6xl px-6 pb-24">
          <div className="mb-11">
            <span className="mb-2.5 block font-mono text-[11px] uppercase tracking-[0.14em] text-brass-300">
              How it works
            </span>
            <h2 className="font-display text-[28px] font-semibold sm:text-[38px]">
              Three steps, nothing hidden.
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-9 md:grid-cols-3">
            {[
              { n: "01", t: "Pick something", d: "Add one item or a few to your cart — everything's priced upfront, no surprise fees at checkout." },
              { n: "02", t: "Pay securely", d: "Checkout runs through Flutterwave — card, bank transfer or USSD, whichever's fastest for you." },
              { n: "03", t: "Get it instantly", d: "Your download links land right after payment, and again by email — no waiting on approvals." },
            ].map((s) => (
              <div key={s.n} className="border-t border-brass-300/20 pt-5">
                <span className="mb-3.5 block font-mono text-[13px] text-brass-300">{s.n}</span>
                <h3 className="mb-2.5 font-display text-[19px] font-semibold">{s.t}</h3>
                <p className="text-sm leading-relaxed text-paper-300">{s.d}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer id="footer" className="border-t border-brass-300/10 py-12">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <div className="flex items-center gap-2.5 font-display text-xl font-semibold">
                <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[3px] bg-gradient-to-br from-brass-300 to-brass-700 text-sm font-bold text-ink-900">T</span>
                TableiT
              </div>
              <p className="mt-3.5 max-w-[320px] text-[13px] leading-relaxed text-paper-300">
                A small, honest storefront for digital products — built to sell guides,
                spreadsheets and templates without the overhead of a full e-commerce platform.
              </p>
            </div>
            <div className="flex flex-wrap gap-7">
              <a href="#shop" className="text-[13px] text-paper-300 hover:text-brass-300">Shop</a>
              <a href="#how" className="text-[13px] text-paper-300 hover:text-brass-300">How it works</a>
              <a href="/admin" className="text-[13px] text-paper-300 hover:text-brass-300">Admin</a>
            </div>
          </div>
          <p className="mt-9 font-mono text-[11px] text-[#7a6a4f]">
            © {new Date().getFullYear()} TableiT. Payments processed securely by Flutterwave.
          </p>
        </div>
      </footer>

      {/* ---------- cart drawer ---------- */}
      <div
        onClick={closeDrawer}
        className={`fixed inset-0 z-[60] bg-black/60 backdrop-blur-[2px] transition-opacity ${
          drawerOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        className={`fixed right-0 top-0 z-[61] flex h-full w-[400px] max-w-[92vw] flex-col bg-paper-100 text-ink-900 shadow-[-30px_0_60px_-20px_rgba(0,0,0,.6)] transition-transform duration-[380ms] ${
          drawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-ink-900/10 px-6 pb-4.5 pt-6">
          <h3 className="font-display text-xl font-semibold">
            {view === "success" ? "You're all set" : view === "details" ? "Checkout" : "Your cart"}
          </h3>
          <button onClick={closeDrawer} aria-label="Close cart">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#221708" strokeWidth="1.8">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-3.5">
          {view === "cart" && (
            <>
              {lines.length === 0 ? (
                <p className="mt-16 text-center text-[13.5px] text-ink-700">
                  Your table&apos;s empty.
                  <br />
                  Add something from the shop.
                </p>
              ) : (
                lines.map((l) => (
                  <div key={l.product.id} className="flex items-start gap-3.5 border-b border-ink-900/[0.08] py-4">
                    <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[3px] bg-wood-800 font-display text-[15px] font-semibold text-brass-300">
                      {l.product.monogram}
                    </div>
                    <div className="flex-1">
                      <div className="mb-1 text-sm font-semibold">{l.product.name}</div>
                      <div className="mt-2 flex items-center gap-2.5">
                        <button onClick={() => decItem(l.product.id)} className="h-[22px] w-[22px] rounded-[3px] border border-ink-900/25 text-[13px] leading-none">−</button>
                        <span className="min-w-[14px] text-center font-mono text-[13px]">{l.quantity}</span>
                        <button onClick={() => addToCart(l.product.id, true)} className="h-[22px] w-[22px] rounded-[3px] border border-ink-900/25 text-[13px] leading-none">+</button>
                        <button onClick={() => removeItem(l.product.id)} className="ml-auto font-mono text-[11.5px] text-rust">Remove</button>
                      </div>
                    </div>
                    <div className="whitespace-nowrap font-mono text-[13.5px] font-semibold">
                      {formatMoney(l.product.price * l.quantity, l.product.currency)}
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {view === "details" && (
            <form onSubmit={submitCheckout} className="pt-3">
              <p className="mb-5 text-[13px] leading-relaxed text-ink-700">
                No account needed. Just tell us where to send your download links.
              </p>
              <label className="mb-4 block">
                <span className="mb-1.5 block text-[12.5px] font-medium">Email address</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-[3px] border border-ink-900/20 bg-white/60 px-3.5 py-2.5 text-sm outline-none focus:border-brass-500"
                />
              </label>
              <label className="mb-6 block">
                <span className="mb-1.5 block text-[12.5px] font-medium">Name (optional)</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-[3px] border border-ink-900/20 bg-white/60 px-3.5 py-2.5 text-sm outline-none focus:border-brass-500"
                />
              </label>

              <div className="mb-5 rounded-[3px] bg-black/[0.04] p-3.5">
                {lines.map((l) => (
                  <div key={l.product.id} className="flex justify-between py-1 text-[12.5px]">
                    <span>{l.quantity}× {l.product.name}</span>
                    <span className="font-mono">{formatMoney(l.product.price * l.quantity, l.product.currency)}</span>
                  </div>
                ))}
              </div>

              {error && <p className="mb-4 text-[12.5px] text-rust">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-[3px] bg-ink-900 py-3.5 text-sm font-semibold text-paper-100 transition-colors hover:bg-wood-800 disabled:opacity-45"
              >
                {submitting ? "Opening secure payment…" : `Pay ${formatMoney(subtotal, currency)} with Flutterwave`}
              </button>
              <button
                type="button"
                onClick={() => setView("cart")}
                className="mt-3 w-full text-center text-[12.5px] text-ink-700 underline"
              >
                ← back to cart
              </button>
            </form>
          )}

          {view === "success" && (
            <div className="pt-3">
              <p className="mb-5 text-[13.5px] leading-relaxed text-ink-700">
                Payment confirmed. Your links are ready below, and we&apos;ve emailed a copy to{" "}
                <b>{email}</b> too.
              </p>
              {downloads.map((d, idx) => (
                <a
                  key={idx}
                  href={d.downloadUrl}
                  className="mb-2.5 flex items-center justify-between rounded-[3px] border border-ink-900/15 px-3.5 py-3 text-sm hover:border-brass-500"
                >
                  <span>{d.name} {d.quantity > 1 ? `× ${d.quantity}` : ""}</span>
                  <span className="text-brass-700">Download →</span>
                </a>
              ))}
            </div>
          )}
        </div>

        {view === "cart" && (
          <div className="border-t border-ink-900/10 px-6 pb-6.5 pt-5">
            <div className="mb-4 flex justify-between font-mono text-[15px]">
              <span>Subtotal</span>
              <span>{formatMoney(subtotal, currency)}</span>
            </div>
            <button
              onClick={goToDetails}
              disabled={lines.length === 0}
              className="flex w-full items-center justify-center gap-2.5 rounded-[3px] bg-ink-900 py-3.5 text-sm font-semibold text-paper-100 transition-colors hover:bg-wood-800 disabled:opacity-45"
            >
              Checkout with Flutterwave
            </button>
            <p className="mt-2.5 text-center font-mono text-[11px] text-ink-700">
              Secure payment · Card, bank transfer &amp; USSD supported
            </p>
          </div>
        )}
      </aside>

      {/* ---------- toast ---------- */}
      <div
        className={`fixed bottom-6 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2.5 rounded-[4px] bg-paper-100 px-5 py-3.5 text-[13.5px] font-medium text-ink-900 shadow-[0_18px_40px_-20px_rgba(0,0,0,.55)] transition-all ${
          toast ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
        }`}
      >
        <span className="h-2 w-2 rounded-full bg-olive" />
        {toast}
      </div>
    </>
  );
}

function ProductCard({
  product,
  tilt,
  onAdd,
  onBuyNow,
}: {
  product: PublicProduct;
  tilt: number;
  onAdd: () => void;
  onBuyNow: () => void;
}) {
  return (
    <div
      className="card-tilt relative rounded-[4px] bg-paper-100 px-6 pb-5.5 pt-6.5 text-ink-900 shadow-[0_18px_40px_-20px_rgba(0,0,0,.55)] hover:shadow-[0_26px_50px_-18px_rgba(0,0,0,.6)]"
      style={{ ["--tilt" as string]: `${tilt}deg` }}
    >
      <div className="absolute -top-[9px] left-[22px] h-4 w-4 rounded-full bg-[radial-gradient(circle_at_35%_30%,#e7c988,#8f6a34_70%)] shadow" />
      <div className="mb-4.5 flex h-11 w-11 items-center justify-center rounded-[3px] bg-gradient-to-br from-wood-700 to-wood-900 font-display text-lg font-semibold text-brass-300">
        {product.monogram}
      </div>
      <h3 className="mb-2 text-[19.5px] font-semibold leading-snug">{product.name}</h3>
      <p className="mb-5 min-h-[58px] text-[13.6px] leading-relaxed text-ink-700">{product.description}</p>
      <div className="flex items-center justify-between gap-2.5">
        <div className="font-mono text-[15px] font-semibold">
          {formatMoney(product.price, product.currency)}
        </div>
        <div className="flex gap-2">
          <button
            onClick={onAdd}
            title="Add to cart"
            className="flex h-[34px] w-[34px] items-center justify-center rounded-[3px] border border-ink-900/20 hover:bg-ink-900/5"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#221708" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          <button
            onClick={onBuyNow}
            className="rounded-[3px] bg-ink-900 px-4 py-2 text-[12.8px] font-semibold text-paper-100 hover:bg-wood-800"
          >
            Buy now
          </button>
        </div>
      </div>
    </div>
  );
}

function HeroArt() {
  return (
    <div aria-hidden="true">
      <svg viewBox="0 0 480 380" xmlns="http://www.w3.org/2000/svg" className="w-full">
        <ellipse cx="240" cy="330" rx="190" ry="18" fill="#0f0a06" />
        <rect x="60" y="250" width="360" height="14" rx="3" fill="url(#woodgrain)" />
        <rect x="80" y="264" width="14" height="70" fill="#33200f" />
        <rect x="386" y="264" width="14" height="70" fill="#33200f" />
        <defs>
          <linearGradient id="woodgrain" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#5a3d24" />
            <stop offset="1" stopColor="#3a2716" />
          </linearGradient>
        </defs>
        <g className="float">
          <rect x="120" y="176" width="110" height="72" rx="4" fill="#e7c988" />
          <rect x="128" y="184" width="94" height="56" rx="2" fill="#221708" />
          <rect x="105" y="248" width="140" height="8" rx="2" fill="#c9974a" />
        </g>
        <g className="float2">
          <rect x="262" y="196" width="70" height="54" rx="2" fill="#f5eddc" stroke="#c9974a" strokeWidth="1.5" />
          <rect x="270" y="188" width="70" height="54" rx="2" fill="#f5eddc" stroke="#c9974a" strokeWidth="1.5" />
          <line x1="280" y1="200" x2="322" y2="200" stroke="#a85a3a" strokeWidth="1.4" />
          <line x1="280" y1="210" x2="322" y2="210" stroke="#ddccaa" strokeWidth="1.4" />
          <line x1="280" y1="220" x2="308" y2="220" stroke="#ddccaa" strokeWidth="1.4" />
        </g>
        <g className="float">
          <ellipse cx="365" cy="238" rx="20" ry="7" fill="#8f6a34" />
          <ellipse cx="365" cy="230" rx="20" ry="7" fill="#c9974a" />
          <ellipse cx="365" cy="222" rx="20" ry="7" fill="#e7c988" />
        </g>
        <g>
          <path d="M96 210 h26 v20 a13 13 0 0 1 -26 0 z" fill="#f5eddc" stroke="#c9974a" strokeWidth="1.5" />
          <path d="M122 214 q12 0 12 9 q0 9 -12 9" fill="none" stroke="#c9974a" strokeWidth="1.5" />
        </g>
      </svg>
    </div>
  );
}
