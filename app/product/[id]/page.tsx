"use client";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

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
  audience?: string;
  image: string;
  images?: string[];
  category: string;
};

function audienceLabel(a?: string) {
  if (a === "Men") return "👨 Men";
  if (a === "Women") return "👩 Women";
  if (a === "Men & Women") return "👫 Men & Women";
  if (a === "Kids") return "👶 Kids";
  if (a === "Other") return "✨ Other";
  return "👨 Men";
}

// "40-44" -> ["40","41","42","43","44"] | "40,41,42" -> ["40","41","42"]
function parseSizes(sizes: string): string[] {
  if (!sizes) return [];
  const s = sizes.trim();
  if (/^\d+\s*-\s*\d+$/.test(s)) {
    const [a, b] = s.split("-").map(n => Number(n.trim()));
    const out: string[] = [];
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.push(String(i));
    return out;
  }
  return s.split(/[, ]+/).map(x => x.trim()).filter(Boolean);
}

function ProductDetailInner() {
  const params = useParams();
  const id = params.id as string;
  const [product, setProduct] = useState<ProductType | null>(null);
  const [related, setRelated] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [selectedImg, setSelectedImg] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    fetch(`/api/products?id=${id}`).then(async r => {
      if (!r.ok) throw new Error("not found");
      const one = (await r.json()) as ProductType;
      setProduct(one);
      setSelectedImg(0);
      setQty(1);
      const sz = parseSizes(one.sizes);
      setSelectedSize(sz[0] || "");
      const allRes = await fetch("/api/products?limit=50");
      const allData = await allRes.json() as { products?: ProductType[] } | ProductType[];
      const all = Array.isArray(allData) ? allData : (allData.products || []);
      setRelated(all.filter(p => p._id !== id && (p.brand === one.brand || p.category === one.category)).slice(0, 4));
      setLoading(false);
    }).catch(() => {
      fetch("/api/products").then(r => r.json()).then((d: { products?: ProductType[] } | ProductType[]) => {
        const all = Array.isArray(d) ? d : (d.products || []);
        const found = all.find(p => p._id === id) || null;
        setProduct(found);
        setSelectedImg(0);
        setQty(1);
        if (found) {
          const sz = parseSizes(found.sizes);
          setSelectedSize(sz[0] || "");
          setRelated(all.filter(p => p._id !== id && (p.brand === found.brand || p.category === found.category)).slice(0, 4));
        }
        setLoading(false);
      }).catch(() => setLoading(false));
    });
  }, [id]);

  if (loading) return <p style={{ textAlign: "center", padding: 50 }}>Loading shoe... ⏳</p>;
  if (!product) return (
    <div style={{ textAlign: "center", padding: 50, fontFamily: "Arial" }}>
      <p>Shoe not found 😢</p>
      <Link href="/">← Back to Home</Link>
    </div>
  );

  const p = product;
  const gallery = p.images && p.images.length > 0 ? p.images : [p.image];
  const currentImg = gallery[Math.min(selectedImg, gallery.length - 1)];
  const sizeList = parseSizes(p.sizes);
  const waText = `Hello! I want ${p.name} - Rs ${p.price} (Brand: ${p.brand}, Size: ${selectedSize || p.sizes}, Qty: ${qty}, Total: Rs ${p.price * qty}). I will pay in Advance via JazzCash / EasyPaisa.`;
  const waLink = `https://wa.me/923160910312?text=${encodeURIComponent(waText)}`;

  return (
    <div style={{ background: "#f4f4f4", minHeight: "100vh", fontFamily: "Arial" }}>
      <style>{`
        .detail-wrap { max-width: 600px; margin: auto; padding: 14px; }
        .detail-layout { display: flex; flex-direction: column; gap: 12px; }
        .gallery-main {
          width: 100%; aspect-ratio: 1 / 1; background: #fff;
          border-radius: 16px; overflow: hidden;
          display: flex; align-items: center; justify-content: center;
        }
        .gallery-main img { width: 100%; height: 100%; object-fit: contain; padding: 10px; box-sizing: border-box; display: block; }
        .thumb { width: 72px; height: 72px; object-fit: contain; background: #fff; border-radius: 10px; cursor: pointer; padding: 4px; box-sizing: border-box; flex-shrink: 0; }
        .related-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .related-img-wrap { width: 100%; aspect-ratio: 1 / 1; background: #fff; display: flex; align-items: center; justify-content: center; overflow: hidden; }
        .related-img-wrap img { width: 100%; height: 100%; object-fit: contain; padding: 6px; box-sizing: border-box; }
        @media (min-width: 850px) {
          .detail-wrap { max-width: 1100px; padding: 20px; }
          .detail-layout { flex-direction: row; gap: 20px; align-items: flex-start; }
          .gallery-col { flex: 1; position: sticky; top: 20px; }
          .info-col { flex: 1; }
          .gallery-main { aspect-ratio: 4 / 3; }
          .thumb { width: 84px; height: 84px; }
          .related-grid { grid-template-columns: repeat(4, 1fr); }
        }
        @media (max-width: 380px) {
          .thumb { width: 60px; height: 60px; }
        }
      `}</style>

      <header style={{ background: "#111", color: "#fff", padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Link href="/" style={{ color: "#fff", textDecoration: "none", fontWeight: "bold" }}>← Back</Link>
        <b>ALI <span style={{ color: "#facc15" }}>IMPORTED</span> SHOES</b>
        <a href="https://wa.me/923160910312" style={{ background: "#25D366", color: "#fff", padding: "8px 12px", borderRadius: 20, textDecoration: "none", fontWeight: "bold", fontSize: 12 }}>WhatsApp 💬</a>
      </header>

      <div className="detail-wrap">
        <div className="detail-layout">
          <div className="gallery-col">
            <div className="gallery-main">
              <img src={currentImg} alt={p.name} />
            </div>
            {gallery.length > 1 && (
              <div style={{ display: "flex", gap: 8, marginTop: 8, overflowX: "auto", paddingBottom: 4 }}>
                {gallery.map((img, i) => (
                  <img
                    key={img + i}
                    src={img}
                    alt={`view ${i + 1}`}
                    onClick={() => setSelectedImg(i)}
                    className="thumb"
                    style={{
                      border: i === selectedImg ? "3px solid #111" : "2px solid #eee",
                      opacity: i === selectedImg ? 1 : 0.7
                    }}
                  />
                ))}
              </div>
            )}
            <p style={{ fontSize: 11, color: "#888", margin: "6px 0 0" }}>📸 {gallery.length} Photo{gallery.length > 1 ? "s" : ""} • Thumbnail pe tap karo</p>
          </div>

          <div className="info-col" style={{ background: "#fff", borderRadius: 16, padding: 18 }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <span style={{ fontSize: 11, background: "#f4f4f4", padding: "4px 10px", borderRadius: 10, fontWeight: "bold" }}>{p.brand} • {p.category}</span>
              <span style={{ fontSize: 11, background: "#fef9c3", padding: "4px 10px", borderRadius: 10, fontWeight: "bold" }}>{audienceLabel(p.audience)}</span>
            </div>
            <h1 style={{ fontSize: 22, margin: "12px 0 6px", lineHeight: 1.3 }}>{p.name}</h1>
            <p style={{ color: "#777", fontSize: 13, margin: 0 }}>Grade {p.grade} • {audienceLabel(p.audience)}</p>

            <div style={{ marginTop: 12 }}>
              <b style={{ fontSize: 26 }}>Rs {p.price.toLocaleString()}</b>
              {p.oldPrice && p.oldPrice > p.price && (
                <>
                  <s style={{ color: "#999", marginLeft: 8 }}>Rs {p.oldPrice.toLocaleString()}</s>
                  <span style={{ background: "#ef4444", color: "#fff", padding: "3px 8px", borderRadius: 10, fontSize: 11, fontWeight: 900, marginLeft: 8 }}>
                    -{Math.round((1 - p.price / p.oldPrice) * 100)}% OFF
                  </span>
                </>
              )}
            </div>
            {p.wholesalePrice ? <p style={{ color: "#16a34a", fontWeight: "bold", margin: "8px 0" }}>📦 Wholesale: Rs {p.wholesalePrice.toLocaleString()} / Pair</p> : null}
            <p style={{ fontSize: 13, color: p.stock > 0 ? "#16a34a" : "#ef4444", fontWeight: "bold" }}>
              {p.stock > 0 ? `✅ In Stock: ${p.stock} Pairs` : "❌ Out of Stock"}
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
              <div style={{ background: "#f4f4f4", padding: 12, borderRadius: 12 }}><small style={{ color: "#777" }}>Sizes</small><br /><b>{p.sizes}</b></div>
              <div style={{ background: "#f4f4f4", padding: 12, borderRadius: 12 }}><small style={{ color: "#777" }}>Grade</small><br /><b>{p.grade === "A" ? "A — 10/10 Like New" : p.grade === "B" ? "B — 8/10 Lightly Used" : "C — Normal"}</b></div>
              <div style={{ background: "#f4f4f4", padding: 12, borderRadius: 12 }}><small style={{ color: "#777" }}>For</small><br /><b>{audienceLabel(p.audience)}</b></div>
              <div style={{ background: "#f4f4f4", padding: 12, borderRadius: 12 }}><small style={{ color: "#777" }}>Category</small><br /><b>{p.category}</b></div>
            </div>

            {sizeList.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <span style={{ fontWeight: "bold", fontSize: 14 }}>Select Size:</span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                  {sizeList.map(sz => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      style={{
                        minWidth: 44, height: 40, padding: "0 10px", borderRadius: 10, cursor: "pointer", fontWeight: "bold",
                        border: selectedSize === sz ? "2px solid #111" : "1px solid #ddd",
                        background: selectedSize === sz ? "#111" : "#fff",
                        color: selectedSize === sz ? "#fff" : "#111",
                      }}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
                <p style={{ fontSize: 12, color: "#777", margin: "6px 0 0" }}>Selected: <b>Size {selectedSize}</b></p>
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 16 }}>
              <span style={{ fontWeight: "bold", fontSize: 14 }}>Qty:</span>
              <button onClick={() => setQty(Math.max(1, qty - 1))} style={{ width: 36, height: 36, borderRadius: 8, border: "1px solid #ddd", background: "#fff", fontWeight: "bold", cursor: "pointer" }}>-</button>
              <b>{qty}</b>
              <button onClick={() => setQty(Math.min(p.stock || 1, qty + 1))} style={{ width: 36, height: 36, borderRadius: 8, border: "1px solid #ddd", background: "#fff", fontWeight: "bold", cursor: "pointer" }}>+</button>
              <span style={{ fontSize: 13, color: "#666" }}>Total: <b>Rs {(p.price * qty).toLocaleString()}</b></span>
            </div>

            {/* Advance Payment Notice */}
            <div style={{ background: "#fef9c3", border: "1px solid #facc15", padding: 12, borderRadius: 12, marginTop: 16 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: "bold", color: "#111", lineHeight: 1.5 }}>⚠️ Advance Payment Only</p>
              <p style={{ margin: "4px 0 0", fontSize: 12, color: "#555", lineHeight: 1.5 }}>Pehle JazzCash / EasyPaisa / Bank se payment hogi, phir order dispatch hoga. COD available nahi hai.</p>
            </div>

            <a href={waLink} style={{ display: "block", textAlign: "center", background: "#25D366", color: "#fff", padding: 14, borderRadius: 12, textDecoration: "none", fontWeight: "bold", marginTop: 14, opacity: p.stock === 0 ? 0.5 : 1, pointerEvents: p.stock === 0 ? "none" : "auto" }}>
              Order on WhatsApp — Size {selectedSize} • {qty} Pair{qty > 1 ? "s" : ""} 🛒
            </a>
            <a href={`https://wa.me/923160910312?text=${encodeURIComponent(`Hello! I need Wholesale Rate for ${p.name} (Size ${selectedSize})`)}`} style={{ display: "block", textAlign: "center", background: "#111", color: "#fff", padding: 12, borderRadius: 12, textDecoration: "none", fontWeight: "bold", marginTop: 8, fontSize: 13 }}>
              📦 Ask Wholesale Rate
            </a>
          </div>
        </div>

        {related.length > 0 && (
          <div style={{ marginTop: 18 }}>
            <h3 style={{ margin: "0 0 10px" }}>You May Also Like ❤️</h3>
            <div className="related-grid">
              {related.map(r => (
                <Link key={r._id} href={`/product/${r._id}`} style={{ textDecoration: "none", color: "#111" }}>
                  <div style={{ background: "#fff", borderRadius: 14, overflow: "hidden", height: "100%" }}>
                    <div className="related-img-wrap">
                      <img src={r.image} alt={r.name} />
                    </div>
                    <div style={{ padding: 10 }}>
                      <b style={{ fontSize: 13, display: "block", lineHeight: 1.3, minHeight: 34, overflow: "hidden" }}>{r.name}</b>
                      <p style={{ margin: "4px 0", fontSize: 13 }}><b>Rs {r.price.toLocaleString()}</b></p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProductDetail() {
  return (
    <Suspense fallback={<p style={{ textAlign: "center", padding: 50 }}>Loading shoe... ⏳</p>}>
      <ProductDetailInner />
    </Suspense>
  );
}