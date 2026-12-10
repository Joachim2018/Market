"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/money";

interface AdminProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  monogram: string;
  fileUrl: string;
  active: boolean;
}

const emptyForm = {
  name: "",
  description: "",
  price: "",
  currency: "NGN",
  monogram: "",
  fileUrl: "",
  active: true,
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/products");
    if (res.status === 401) {
      router.push("/admin");
      return;
    }
    const data = await res.json();
    setProducts(data.products);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startNew() {
    setEditingId("new");
    setForm(emptyForm);
    setError(null);
  }
  function startEdit(p: AdminProduct) {
    setEditingId(p.id);
    setForm({
      name: p.name,
      description: p.description,
      price: String(p.price),
      currency: p.currency,
      monogram: p.monogram,
      fileUrl: p.fileUrl,
      active: p.active,
    });
    setError(null);
  }
  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
  }

  async function handleUpload(file: File) {
    setUploading(true);
    setError(null);
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body });
    const data = await res.json();
    setUploading(false);
    if (!res.ok) {
      setError(data.error || "Upload failed");
      return;
    }
    setForm((f) => ({ ...f, fileUrl: data.url }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      name: form.name,
      description: form.description,
      price: Number(form.price),
      currency: form.currency,
      monogram: form.monogram,
      fileUrl: form.fileUrl,
      active: form.active,
    };

    const res = await fetch(
      editingId === "new" ? "/api/admin/products" : `/api/admin/products/${editingId}`,
      {
        method: editingId === "new" ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error || "Couldn't save this product");
      return;
    }

    cancelEdit();
    load();
  }

  async function deactivate(id: string) {
    if (!confirm("Hide this product from the shop? Past orders keep their download links.")) return;
    await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    load();
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin");
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-12 text-paper-100">
      <div className="mb-10 flex items-center justify-between">
        <div className="flex items-center gap-2.5 font-display text-xl font-semibold">
          <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[3px] bg-gradient-to-br from-brass-300 to-brass-700 text-sm font-bold text-ink-900">
            T
          </span>
          TableiT admin
        </div>
        <div className="flex gap-3">
          <a href="/" className="rounded-[3px] border border-brass-300/30 px-4 py-2 text-sm hover:border-brass-300">
            View shop
          </a>
          <button onClick={logout} className="rounded-[3px] border border-brass-300/30 px-4 py-2 text-sm hover:border-brass-300">
            Log out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.2fr_1fr]">
        {/* product list */}
        <div>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Products</h2>
            <button
              onClick={startNew}
              className="rounded-[3px] bg-gradient-to-br from-brass-300 to-brass-700 px-4 py-2 text-sm font-semibold text-ink-900"
            >
              + Add product
            </button>
          </div>

          {loading ? (
            <p className="text-paper-300">Loading…</p>
          ) : products.length === 0 ? (
            <p className="text-paper-300">Nothing yet — add your first product.</p>
          ) : (
            <div className="space-y-3">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-4 rounded-[4px] bg-paper-100 p-4 text-ink-900"
                >
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[3px] bg-wood-800 font-display font-semibold text-brass-300">
                    {p.monogram}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 truncate text-sm font-semibold">
                      {p.name}
                      {!p.active && (
                        <span className="rounded-full bg-ink-900/10 px-2 py-0.5 text-[10px] font-medium text-ink-700">
                          hidden
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 font-mono text-[12.5px] text-ink-700">
                      {formatMoney(p.price, p.currency)}
                    </div>
                  </div>
                  <button
                    onClick={() => startEdit(p)}
                    className="rounded-[3px] border border-ink-900/20 px-3 py-1.5 text-[12.5px] hover:bg-ink-900/5"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => deactivate(p.id)}
                    className="rounded-[3px] border border-rust/40 px-3 py-1.5 text-[12.5px] text-rust hover:bg-rust/5"
                  >
                    Hide
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* form panel */}
        <div>
          {editingId ? (
            <form onSubmit={save} className="rounded-[4px] bg-paper-100 p-6 text-ink-900">
              <h3 className="mb-5 font-display text-lg font-semibold">
                {editingId === "new" ? "New product" : "Edit product"}
              </h3>

              <Field label="Name">
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input"
                />
              </Field>
              <Field label="Description">
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="input"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Price">
                  <input
                    required
                    type="number"
                    min={1}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="input"
                  />
                </Field>
                <Field label="Currency">
                  <input
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })}
                    className="input"
                  />
                </Field>
              </div>
              <Field label="Card monogram (2 letters)">
                <input
                  maxLength={2}
                  value={form.monogram}
                  onChange={(e) => setForm({ ...form, monogram: e.target.value.toUpperCase() })}
                  className="input"
                  placeholder="e.g. D7"
                />
              </Field>
              <Field label="Download file URL">
                <input
                  required
                  value={form.fileUrl}
                  onChange={(e) => setForm({ ...form, fileUrl: e.target.value })}
                  className="input"
                  placeholder="https://…"
                />
              </Field>
              <div className="mb-4">
                <label className="mb-1.5 block cursor-pointer text-[12px] text-brass-700 underline">
                  or upload a file
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
                  />
                </label>
                {uploading && <p className="text-[12px] text-ink-700">Uploading…</p>}
              </div>
              <label className="mb-5 flex items-center gap-2 text-[13px]">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                Visible in the shop
              </label>

              {error && <p className="mb-4 text-[12.5px] text-rust">{error}</p>}

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-[3px] bg-ink-900 py-2.5 text-sm font-semibold text-paper-100 hover:bg-wood-800 disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save product"}
                </button>
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-[3px] border border-ink-900/20 px-4 py-2.5 text-sm hover:bg-ink-900/5"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="rounded-[4px] border border-dashed border-brass-300/25 p-8 text-center text-paper-300">
              Select a product to edit, or add a new one.
            </div>
          )}
        </div>
      </div>

      <style jsx global>{`
        .input {
          width: 100%;
          border-radius: 3px;
          border: 1px solid rgba(34, 23, 8, 0.2);
          background: rgba(255, 255, 255, 0.6);
          padding: 10px 14px;
          font-size: 14px;
          outline: none;
          margin-bottom: 16px;
        }
        .input:focus {
          border-color: #c9974a;
        }
      `}</style>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="mb-0 block">
      <span className="mb-1.5 block text-[12.5px] font-medium">{label}</span>
      {children}
    </label>
  );
}
