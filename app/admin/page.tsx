"use client";
import { useEffect, useState, FormEvent } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";

type ProductType = {
  _id: string;
  name: string;
  brand: string;
  price: number;
  wholesalePrice?: number;
  oldPrice?: number;
  grade: string;
  sizes: string;
  stock: number;
  lot?: string;
  audience?: string;
  image: string;
  images?: string[];
  category: string;
};

type FormType = {
  name: string;
  brand: string;
  price: string;
  wholesalePrice: string;
  oldPrice: string;
  grade: string;
  sizes: string;
  stock: string;
  audience: string;
  image: string;
  category: string;
};

type UploadResponse = { url?: string; error?: string };

const emptyForm: FormType = {
  name: "", brand: "Nike", price: "", wholesalePrice: "",
  oldPrice: "", grade: "A", sizes: "40,41,42,43,44", stock: "10",
  audience: "Men", image: "", category: "Sneakers"
};

const SUGGESTED_BRANDS = ["Nike", "Adidas", "Jordan", "Puma", "New Balance", "Reebok", "Vans", "Converse", "Asics", "Under Armour", "Ionic", "Sketchers"];
const SUGGESTED_CATEGORIES = ["Sneakers", "Sports", "Running", "Casual", "Boots", "Slippers", "Formal", "Sandals", "High Tops"];
const AUDIENCES = ["Men", "Women", "Men & Women", "Kids", "Other"];

const SIZE_PRESETS: Record<string, string[]> = {
  "Men": ["39", "40", "41", "42", "43", "44", "45"],
  "Women": ["36", "37", "38", "39", "40", "41"],
  "Men & Women": ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"],
  "Kids": ["25", "26", "27", "28", "29", "30", "31", "32", "33", "34", "35"],
  "Other": ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"],
};
const DEFAULT_SIZES: Record<string, string> = {
  "Men": "40,41,42,43,44",
  "Women": "37,38,39,40,41",
  "Men & Women": "38,39,40,41,42,43,44",
  "Kids": "28,29,30,31,32",
  "Other": "40,41,42,43,44",
};

function cleanLabel(v: string) {
  return v.trim().replace(/\s+/g, " ").replace(/^./, c => c.toUpperCase());
}

export default function Admin() {
  const { status } = useSession();
  const router = useRouter();
  const [products, setProducts] = useState<ProductType[]>([]);
  const [form, setForm] = useState<FormType>(emptyForm);
  const [loading, setLoading] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [stockLoadingId, setStockLoadingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterBrand, setFilterBrand] = useState("All");
  const [filterAudience, setFilterAudience] = useState("All");
  const [visibleCount, setVisibleCount] = useState(20);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragType, setDragType] = useState<"saved" | "new" | null>(null);
  const [isDraggingOverDropzone, setIsDraggingOverDropzone] = useState(false);

  useEffect(() => { if (status === "unauthenticated") router.push("/admin/login"); }, [status, router]);
// eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setVisibleCount(20); }, [search, filterBrand, filterAudience]);

  async function load() {
    setLoadingProducts(true);
    try {
      const r = await fetch("/api/products");
      const data = await r.json() as { products?: ProductType[] } | ProductType[];
      const list = Array.isArray(data) ? data : (data.products || []);
      setProducts(list);
    } catch {
      alert("Failed to load products — Check internet / server");
    }
    setLoadingProducts(false);
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, []);

  async function uploadOne(file: File): Promise<string> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = (await res.json()) as UploadResponse;
    if (!data.url) throw new Error(data.error || "Upload failed");
    return data.url;
  }

  function resetImageStates() {
    previews.forEach(u => URL.revokeObjectURL(u));
    setPreviews([]);
    setPendingFiles([]);
    setExistingImages([]);
  }

  function handleAudienceChange(audience: string) {
    setForm(prev => ({ ...prev, audience, sizes: DEFAULT_SIZES[audience] || prev.sizes }));
  }

  function toggleSize(size: string) {
    const current = form.sizes.split(",").map(s => s.trim()).filter(Boolean);
    let next: string[];
    if (current.includes(size)) {
      next = current.filter(s => s !== size);
    } else {
      next = [...current, size].sort((a, b) => Number(a) - Number(b));
    }
    setForm(prev => ({ ...prev, sizes: next.join(",") }));
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const totalImages = existingImages.length + pendingFiles.length;
    if (totalImages === 0) return alert("Please add at least 1 image");
    if (uploading) return alert("Please wait — Photos uploading...");
    if (!form.sizes.trim()) return alert("Please select at least 1 size");

    const cleanBrand = cleanLabel(form.brand) || "Other";
    const cleanCategory = cleanLabel(form.category) || "Sneakers";
    setLoading(true);

    const uploadedUrls: string[] = [];
    if (pendingFiles.length > 0) {
      setUploading(true);
      try {
        for (let i = 0; i < pendingFiles.length; i++) {
          setUploadProgress(`Uploading photo ${i + 1} of ${pendingFiles.length}...`);
          const url = await uploadOne(pendingFiles[i]);
          uploadedUrls.push(url);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Upload failed";
        alert(`Photo upload failed — ${msg}`);
        setLoading(false); setUploading(false); setUploadProgress("");
        return;
      }
      setUploading(false); setUploadProgress("");
    }

    const finalImages = [...existingImages, ...uploadedUrls];
    if (finalImages.length === 0) { alert("No image found"); setLoading(false); return; }

    const payload = {
      ...form,
      brand: cleanBrand,
      category: cleanCategory,
      audience: form.audience || "Men",
      lot: "",
      image: finalImages[0],
      images: finalImages,
      price: Number(form.price) || 0,
      wholesalePrice: Number(form.wholesalePrice) || 0,
      oldPrice: Number(form.oldPrice) || 0,
      stock: Number(form.stock) || 0,
    };

    try {
      if (editingId) {
        await fetch(`/api/products?id=${editingId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        setEditingId(null);
      } else {
        await fetch("/api/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      }
    } catch {
      alert("Save failed — Try again");
      setLoading(false);
      return;
    }

    setForm(emptyForm);
    resetImageStates();
    setLoading(false);
    load();
  }

  function startEdit(p: ProductType) {
    setEditingId(p._id);
    setForm({
      name: p.name, brand: p.brand, price: String(p.price),
      wholesalePrice: String(p.wholesalePrice || ""), oldPrice: String(p.oldPrice || ""),
      grade: p.grade, sizes: p.sizes, stock: String(p.stock),
      audience: p.audience || "Men",
      image: p.image, category: p.category
    });
    const old = p.images && p.images.length > 0 ? p.images : (p.image ? [p.image] : []);
    setExistingImages(old);
    previews.forEach(u => URL.revokeObjectURL(u));
    setPreviews([]); setPendingFiles([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function del(id: string) {
    if (!confirm("Are you sure you want to delete this shoe?")) return;
    setDeletingId(id);
    try {
      await fetch(`/api/products?id=${id}`, { method: "DELETE" });
      await load();
    } catch {
      alert("Delete failed — Try again");
    }
    setDeletingId(null);
  }

  async function quickStock(id: string, change: number) {
    const p = products.find(x => x._id === id);
    if (!p) return;
    const newStock = Math.max(0, (Number(p.stock) || 0) + change);
    setStockLoadingId(id);
    try {
      await fetch(`/api/products?id=${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stock: newStock }) });
      await load();
    } catch {
      alert("Stock update failed");
    }
    setStockLoadingId(null);
  }

  function handleImageFiles(files: FileList | File[] | null) {
    if (!files) return;
    const arr = Array.from(files);
    if (existingImages.length + pendingFiles.length + arr.length > 6) return alert("Max 6 photos allowed");
    const newPreviews = arr.map(f => URL.createObjectURL(f));
    setPreviews(prev => [...prev, ...newPreviews]);
    setPendingFiles(prev => [...prev, ...arr]);
  }

  function removeExistingImage(url: string) {
    setExistingImages(prev => {
      const next = prev.filter(x => x !== url);
      setForm(f => ({ ...f, image: next[0] || "" }));
      return next;
    });
  }
  function removePendingImage(index: number) {
    URL.revokeObjectURL(previews[index]);
    setPreviews(prev => prev.filter((_, i) => i !== index));
    setPendingFiles(prev => prev.filter((_, i) => i !== index));
  }

  function moveExistingImage(from: number, to: number) {
    if (from === to) return;
    setExistingImages(prev => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      setForm(f => ({ ...f, image: next[0] || "" }));
      return next;
    });
  }
  function movePendingImage(from: number, to: number) {
    if (from === to) return;
    setPreviews(prev => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setPendingFiles(prev => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  if (status === "loading") return <p style={{ padding: 20 }}>Loading...</p>;

  const allBrands = ["All", ...Array.from(new Set(products.map(p => p.brand)))];
  const allCategories = [...Array.from(new Set(products.map(p => p.category)))];
  const filtered = products.filter(p => {
    const b = filterBrand === "All" || p.brand === filterBrand;
    const a = filterAudience === "All" || (p.audience || "Men") === filterAudience || (filterAudience !== "Men & Women" && p.audience === "Men & Women");
    const s = p.name.toLowerCase().includes(search.toLowerCase());
    return b && a && s;
  });
  const visibleProducts = filtered.slice(0, visibleCount);
  const totalStock = products.reduce((a, b) => a + (Number(b.stock) || 0), 0);
  const totalValue = products.reduce((a, b) => a + ((Number(b.price) || 0) * (Number(b.stock) || 0)), 0);
  const sizeOptions = SIZE_PRESETS[form.audience] || SIZE_PRESETS["Other"];
  const selectedSizes = form.sizes.split(",").map(s => s.trim()).filter(Boolean);

  return (
    <div style={{ padding: 12, maxWidth: 1100, margin: "auto", fontFamily: "Arial", background: "#f8f8f8", minHeight: "100vh" }}>
      <style>{`
        .admin-stats { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin: 14px 0; }
        .admin-form { display: grid; grid-template-columns: 1fr; gap: 10px; background: #fff; padding: 14px; border-radius: 16px; margin-bottom: 16px; box-shadow: 0 2px 10px rgba(0,0,0,0.05); }
        .admin-form .full { grid-column: span 1; }
        .admin-products { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .admin-images { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .admin-img { width: 100%; aspect-ratio: 1 / 1; background: #fff; display: flex; align-items: center; justify-content: center; overflow: hidden; }
        .admin-img img { width: 100%; height: 100%; object-fit: contain; padding: 6px; box-sizing: border-box; display: block; }
        .admin-card-img { width: 100%; aspect-ratio: 1 / 1; background: #fff; display: flex; align-items: center; justify-content: center; overflow: hidden; }
        .admin-card-img img { width: 100%; height: 100%; object-fit: contain; padding: 6px; box-sizing: border-box; }
        .admin-header { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 10px; }
        .admin-header h1 { font-size: 20px; }
        @media (min-width: 700px) {
          .admin-form { grid-template-columns: 1fr 1fr; padding: 18px; }
          .admin-form .full { grid-column: span 2; }
          .admin-products { grid-template-columns: 1fr 1fr 1fr; gap: 12px; }
          .admin-images { grid-template-columns: 1fr 1fr 1fr; }
          .admin-header h1 { font-size: 26px; }
        }
        @media (min-width: 1024px) { .admin-products { grid-template-columns: repeat(4, 1fr); } }
        @media (max-width: 380px) { .admin-products { gap: 8px; } .admin-stats { gap: 6px; } }
      `}</style>

      <div className="admin-header">
        <div><h1 style={{ margin: 0 }}>Ali Imported Shoes — Admin Panel</h1><p style={{ color: "#666", margin: "4px 0" }}>Shewa Adda • Manage Your Stock</p></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={load} disabled={loadingProducts} style={{ background: "#fff", border: "1px solid #ddd", padding: "8px 14px", borderRadius: 8, cursor: "pointer", fontWeight: "bold", fontSize: 13 }}>{loadingProducts ? "Loading..." : "↻ Refresh"}</button>
          <a href="/" target="_blank" style={{ background: "#fff", border: "1px solid #ddd", padding: "8px 14px", borderRadius: 8, textDecoration: "none", color: "#111", fontWeight: "bold", fontSize: 13 }}>View Website ↗</a>
          <button onClick={() => signOut({ callbackUrl: "/admin/login" })} style={{ background: "#111", color: "#fff", border: "none", padding: "8px 16px", borderRadius: 8, cursor: "pointer" }}>Logout</button>
        </div>
      </div>

      <div className="admin-stats">
        <div style={card}><h2 style={{ margin: 0, fontSize: 20 }}>{loadingProducts ? "..." : products.length}</h2><p style={{ margin: 0, color: "#666", fontSize: 12 }}>Total Products</p></div>
        <div style={card}><h2 style={{ margin: 0, fontSize: 20 }}>{loadingProducts ? "..." : `${totalStock} Pairs`}</h2><p style={{ margin: 0, color: "#666", fontSize: 12 }}>Total Stock</p></div>
        <div style={card}><h2 style={{ margin: 0, fontSize: 20 }}>{loadingProducts ? "..." : `Rs ${totalValue.toLocaleString()}`}</h2><p style={{ margin: 0, color: "#666", fontSize: 12 }}>Stock Value</p></div>
      </div>

      <form onSubmit={save} className="admin-form">
        <h3 className="full" style={{ margin: 0 }}>{editingId ? "✏️ Edit Shoe" : "+ Add New Shoe"}</h3>

        <input placeholder="Shoe Name * — Nike Air Force 1 White" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required style={input} />
        <div>
          <input placeholder="Brand * — Nike / Adidas / Ionic / Asics..." value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} list="brand-list" required style={{ ...input, width: "100%", boxSizing: "border-box" }} />
          <datalist id="brand-list">
            {SUGGESTED_BRANDS.map(b => <option key={b} value={b} />)}
            {allBrands.filter(b => b !== "All" && !SUGGESTED_BRANDS.includes(b)).map(b => <option key={b} value={b} />)}
          </datalist>
        </div>

        <input placeholder="Retail Price * — 3800" type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required style={input} />
        <input placeholder="Wholesale Price — 2800" type="number" value={form.wholesalePrice} onChange={e => setForm({ ...form, wholesalePrice: e.target.value })} style={input} />
        <input placeholder="Market / Old Price — 18000" type="number" value={form.oldPrice} onChange={e => setForm({ ...form, oldPrice: e.target.value })} style={input} />
        <input placeholder="Stock (Pairs) — 12" type="number" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} style={input} />
        <select value={form.grade} onChange={e => setForm({ ...form, grade: e.target.value })} style={input}>
          <option value="A">Grade A — 10/10 Like New</option><option value="B">Grade B — 8/10 Lightly Used</option><option value="C">Grade C — Normal</option>
        </select>

        <select value={form.audience} onChange={e => handleAudienceChange(e.target.value)} style={input}>
          {AUDIENCES.map(a => <option key={a} value={a}>{a === "Men & Women" ? "Men & Women — Dono" : a}</option>)}
        </select>

        <div>
          <input placeholder="Category — Sneakers / Sports / Boots / Custom..." value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} list="category-list" required style={{ ...input, width: "100%", boxSizing: "border-box" }} />
          <datalist id="category-list">
            {SUGGESTED_CATEGORIES.map(c => <option key={c} value={c} />)}
            {allCategories.filter(c => !SUGGESTED_CATEGORIES.includes(c)).map(c => <option key={c} value={c} />)}
          </datalist>
        </div>

        <div className="full" style={{ background: "#f8f8f8", padding: 12, borderRadius: 12 }}>
          <label style={{ fontSize: 13, fontWeight: "bold" }}>Sizes — {form.audience} ke liye 👟 <span style={{ fontWeight: "normal", color: "#666" }}>(Click karke select karo)</span></label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
            {sizeOptions.map(s => {
              const active = selectedSizes.includes(s);
              return (
                <button key={s} type="button" onClick={() => toggleSize(s)} style={{ padding: "8px 14px", borderRadius: 20, border: active ? "2px solid #111" : "1px solid #ddd", background: active ? "#111" : "#fff", color: active ? "#fff" : "#111", fontWeight: "bold", fontSize: 13, cursor: "pointer" }}>
                  {active ? "✓ " : ""}{s}
                </button>
              );
            })}
          </div>
          <p style={{ fontSize: 12, color: "#666", margin: "10px 0 0" }}>Selected: <b>{form.sizes || "Koi size select nahi"}</b></p>
          <input placeholder="Ya custom likho — 40,41,42" value={form.sizes} onChange={e => setForm({ ...form, sizes: e.target.value })} style={{ ...input, marginTop: 8 }} />
        </div>

        <div className="full">
          <label style={{ fontSize: 13, fontWeight: "bold" }}>Product Images (Max 6) — Pehli photo Main hogi 👆</label>
          <p style={{ fontSize: 12, color: "#666", margin: "6px 0" }}>Photo ko pakro aur kheench ke order badlo — Jo pehle hogi wahi Main hogi</p>

          <input
            id="photo-picker"
            type="file"
            accept="image/*"
            multiple
            onChange={e => { handleImageFiles(e.target.files); e.target.value = ""; }}
            disabled={uploading || loading}
            style={{ display: "none" }}
          />
          <label
            htmlFor="photo-picker"
            onDragOver={e => { e.preventDefault(); setIsDraggingOverDropzone(true); }}
            onDragLeave={() => setIsDraggingOverDropzone(false)}
            onDrop={e => { e.preventDefault(); setIsDraggingOverDropzone(false); handleImageFiles(e.dataTransfer.files); }}
            style={{ display: "block", textAlign: "center", padding: 18, border: isDraggingOverDropzone ? "2px solid #16a34a" : "2px dashed #111", borderRadius: 12, background: isDraggingOverDropzone ? "#eaffea" : "#f8f8f8", cursor: "pointer", fontWeight: "bold", fontSize: 14 }}
          >
            📷 Photos Choose Karo / Yahan Drop Karo
            <span style={{ display: "block", fontWeight: "normal", fontSize: 12, color: "#666", marginTop: 4 }}>
              {existingImages.length + pendingFiles.length} / 6 photos — Save dabane pe upload hongi
            </span>
          </label>

          {uploading && <p style={{ color: "#f59e0b", fontWeight: "bold", margin: "8px 0" }}>{uploadProgress || "Uploading photos..."} ⏳</p>}
          {pendingFiles.length > 0 && !uploading && <p style={{ fontSize: 11, color: "#f59e0b", fontWeight: "bold" }}>⏳ {pendingFiles.length} photo(s) selected — Will upload when you press Save</p>}

          {existingImages.length > 0 && <p style={{ fontSize: 12, fontWeight: "bold", margin: "12px 0 6px" }}>Saved Photos ({existingImages.length}) — Drag karke order badlo:</p>}
          <div className="admin-images">
            {existingImages.map((url, idx) => (
              <div
                key={url}
                draggable
                onDragStart={() => { setDragIndex(idx); setDragType("saved"); }}
                onDragOver={e => e.preventDefault()}
                onDrop={() => { if (dragType === "saved" && dragIndex !== null) moveExistingImage(dragIndex, idx); setDragIndex(null); setDragType(null); }}
                style={{ border: idx === 0 ? "2px solid #16a34a" : "1px solid #eee", borderRadius: 10, overflow: "hidden", cursor: "grab", opacity: dragIndex === idx && dragType === "saved" ? 0.4 : 1 }}
              >
                <div className="admin-img"><img src={url} alt="saved" draggable={false} /></div>
                <div style={{ display: "flex", gap: 4, padding: 4, alignItems: "center" }}>
                  <span style={{ fontSize: 11, fontWeight: "bold", flex: 1 }}>{idx === 0 ? "★ Main • Drag karo" : `↕ Drag • ${idx + 1}`}</span>
                  <button type="button" onClick={() => removeExistingImage(url)} style={{ fontSize: 11, padding: "4px 8px", borderRadius: 6, border: "none", background: "#fee", color: "#c00", cursor: "pointer" }}>✕</button>
                </div>
              </div>
            ))}
            {previews.map((url, i) => (
              <div
                key={url}
                draggable
                onDragStart={() => { setDragIndex(i); setDragType("new"); }}
                onDragOver={e => e.preventDefault()}
                onDrop={() => { if (dragType === "new" && dragIndex !== null) movePendingImage(dragIndex, i); setDragIndex(null); setDragType(null); }}
                style={{ border: "2px dashed #f59e0b", borderRadius: 10, overflow: "hidden", cursor: "grab", opacity: dragIndex === i && dragType === "new" ? 0.4 : 1 }}
              >
                <div className="admin-img" style={{ opacity: 0.8 }}><img src={url} alt="new" draggable={false} /></div>
                <div style={{ display: "flex", gap: 4, padding: 4, alignItems: "center" }}>
                  <span style={{ flex: 1, fontSize: 11, fontWeight: "bold", color: "#f59e0b" }}>New • Drag • {i + 1}</span>
                  <button type="button" onClick={() => removePendingImage(i)} style={{ fontSize: 11, padding: "4px 8px", borderRadius: 6, border: "none", background: "#fee", color: "#c00", cursor: "pointer" }}>✕ Remove</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="full" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button disabled={loading || uploading} style={{ background: "#111", color: "#fff", padding: 13, borderRadius: 10, fontWeight: "bold", flex: 1, minWidth: 160, cursor: "pointer", opacity: loading || uploading ? 0.6 : 1 }}>
            {uploading ? uploadProgress || "Uploading..." : loading ? "Saving..." : editingId ? "Update Shoe →" : "+ Save Shoe → Will Appear on Website"}
          </button>
          {editingId && <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm); resetImageStates(); }} style={{ background: "#eee", border: "none", padding: "13px 20px", borderRadius: 10, fontWeight: "bold" }}>Cancel Edit</button>}
        </div>
      </form>

      <div style={{ display: "flex", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
        <input placeholder="🔍 Search products..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...input, flex: 1, minWidth: 160 }} />
        <select value={filterBrand} onChange={e => setFilterBrand(e.target.value)} style={input}>
          {allBrands.map(b => <option key={b} value={b}>{b}</option>)}
        </select>
        <select value={filterAudience} onChange={e => setFilterAudience(e.target.value)} style={input}>
          <option value="All">All Audience</option>
          {AUDIENCES.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      {loadingProducts ? (
        <p style={{ textAlign: "center", color: "#888", padding: 40, fontWeight: "bold" }}>Loading products... ⏳</p>
      ) : (
        <div className="admin-products">
          {visibleProducts.map((p: ProductType) => {
            const imgs = p.images && p.images.length > 0 ? p.images : [p.image];
            return (
              <div key={p._id} style={{ background: "#fff", borderRadius: 14, overflow: "hidden", border: "1px solid #eee", opacity: deletingId === p._id ? 0.5 : 1, display: "flex", flexDirection: "column" }}>
                <div className="admin-card-img"><img src={p.image} alt={p.name} /></div>
                <div style={{ padding: 12, display: "flex", flexDirection: "column", flex: 1 }}>
                  <b style={{ fontSize: 14, display: "block", lineHeight: 1.3, minHeight: 36, overflow: "hidden" }}>{p.name}</b>
                  <p style={{ fontSize: 12, color: "#666", margin: "4px 0" }}>{p.brand} • {p.audience || "Men"} • Grade {p.grade} • 📸 {imgs.length}</p>
                  <p style={{ fontSize: 12, color: "#888", margin: "2px 0" }}>Sizes: {p.sizes}</p>
                  <p style={{ margin: "4px 0" }}><b>Rs {(Number(p.price) || 0).toLocaleString()}</b> <span style={{ fontSize: 12, color: "#888" }}>WS: Rs {(Number(p.wholesalePrice) || 0).toLocaleString()}</span></p>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, margin: "8px 0" }}>
                    <button type="button" onClick={() => quickStock(p._id, -1)} disabled={stockLoadingId === p._id} style={smallBtn}>-</button>
                    <span style={{ fontSize: 13, fontWeight: "bold" }}>{stockLoadingId === p._id ? "Updating..." : `Stock: ${Number(p.stock) || 0}`}</span>
                    <button type="button" onClick={() => quickStock(p._id, 1)} disabled={stockLoadingId === p._id} style={smallBtn}>+</button>
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: "auto" }}>
                    <button type="button" onClick={() => startEdit(p)} disabled={deletingId === p._id} style={{ background: "#111", color: "#fff", border: "none", padding: "7px 10px", borderRadius: 6, flex: 1, cursor: "pointer" }}>Edit</button>
                    <button type="button" onClick={() => del(p._id)} disabled={deletingId === p._id} style={{ background: "#fee", color: "#c00", border: "none", padding: "7px 10px", borderRadius: 6, flex: 1, cursor: "pointer", fontWeight: "bold", opacity: deletingId === p._id ? 0.6 : 1 }}>{deletingId === p._id ? "Deleting..." : "Delete"}</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loadingProducts && visibleCount < filtered.length && (
        <div style={{ textAlign: "center", marginTop: 16 }}>
          <button type="button" onClick={() => setVisibleCount(prev => prev + 20)} style={{ background: "#111", color: "#fff", border: "none", padding: "12px 28px", borderRadius: 10, fontWeight: "bold", fontSize: 14, cursor: "pointer" }}>
            Load More ↓ — {filtered.length - visibleCount} aur bache hain
          </button>
          <p style={{ fontSize: 12, color: "#888", marginTop: 8 }}>Showing {visibleProducts.length} of {filtered.length} products</p>
        </div>
      )}
      {!loadingProducts && filtered.length > 0 && visibleCount >= filtered.length && (
        <p style={{ textAlign: "center", color: "#888", padding: 16, fontSize: 13 }}>✅ Saare products dikh gaye — Total {filtered.length}</p>
      )}
      {!loadingProducts && filtered.length === 0 && <p style={{ textAlign: "center", color: "#888", padding: 30 }}>No products found.</p>}
    </div>
  );
}

const input = { padding: 11, borderRadius: 9, border: "1px solid #ddd", fontSize: 14, outline: "none", width: "100%", boxSizing: "border-box" } as const;
const card = { background: "#fff", padding: 14, borderRadius: 14, border: "1px solid #eee" } as const;
const smallBtn = { background: "#eee", border: "none", width: 28, height: 28, borderRadius: 6, fontWeight: "bold", cursor: "pointer" } as const;