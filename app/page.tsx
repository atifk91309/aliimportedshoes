"use client";
import { useEffect, useState, useCallback } from "react";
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

type ApiResponse = {
  products: ProductType[];
  total: number;
  page: number;
  totalPages: number;
  hasMore: boolean;
};

const AUDIENCES = ["All", "Men", "Women", "Men & Women", "Kids", "Other"];

function audienceLabel(a?: string) {
  if (a === "Men") return "👨 Men";
  if (a === "Women") return "👩 Women";
  if (a === "Men & Women") return "👫 Men & Women";
  if (a === "Kids") return "👶 Kids";
  if (a === "Other") return "✨ Other";
  return "👨 Men";
}

export default function Home() {
  const [products, setProducts] = useState<ProductType[]>([]);
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("All");
  const [category, setCategory] = useState("All");
  const [audience, setAudience] = useState("All");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [allBrands, setAllBrands] = useState<string[]>(["All"]);
  const [allCategories, setAllCategories] = useState<string[]>(["All"]);

  useEffect(() => {
    fetch("/api/products?limit=100")
      .then(r => r.json())
      .then((d: { products?: ProductType[] } | ProductType[]) => {
        const list = Array.isArray(d) ? d : (d.products || []);
        setAllBrands(["All", ...Array.from(new Set(list.map(p => p.brand)))]);
        setAllCategories(["All", ...Array.from(new Set(list.map(p => p.category)))]);
      })
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async (pageNum: number, reset: boolean, s: string, b: string, c: string, a: string) => {
    if (reset) setLoading(true);
    else setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        page: String(pageNum),
        limit: "12",
        search: s,
        brand: b,
        category: c,
        audience: a,
      });
      const res = await fetch(`/api/products?${params.toString()}`);
      const d = (await res.json()) as ApiResponse | ProductType[];
      if (Array.isArray(d)) {
        const filtered = a === "All" ? d : d.filter(p => {
          if ((p.audience || "Men") === a) return true;
          if (p.audience === "Men & Women" && (a === "Men" || a === "Women")) return true;
          return false;
        });
        setProducts(filtered);
        setHasMore(false);
        setTotal(filtered.length);
      } else {
        setProducts(prev => reset ? d.products : [...prev, ...d.products]);
        setHasMore(d.hasMore);
        setTotal(d.total);
        setPage(d.page);
      }
    } catch {
      if (reset) setProducts([]);
    }
    setLoading(false);
    setLoadingMore(false);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      fetchProducts(1, true, search, brand, category, audience);
    }, 300);
    return () => clearTimeout(t);
  }, [search, brand, category, audience, fetchProducts]);

  function loadMore() {
    fetchProducts(page + 1, false, search, brand, category, audience);
  }

  function resetFilters() {
    setSearch("");
    setBrand("All");
    setCategory("All");
    setAudience("All");
  }

  const totalStock = products.reduce((a, b) => a + (b.stock || 0), 0);

  return (
    <div style={{ background: "#f4f4f4", minHeight: "100vh", fontFamily: "Arial" }}>
      <style>{`
        .shoe-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 14px; align-items: stretch; }
        .shoe-card { display: flex; flex-direction: column; height: 100%; transition: transform 0.2s; }
        .shoe-card:hover { transform: translateY(-3px); }
        .shoe-img-wrap { width: 100%; aspect-ratio: 1 / 1; background: #fff; display: flex; align-items: center; justify-content: center; overflow: hidden; position: relative; }
        .shoe-img-wrap img { width: 100%; height: 100%; object-fit: contain; display: block; padding: 6px; box-sizing: border-box; }
        .shoe-card h3 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 36px; }
        .shoe-info { display: flex; flex-direction: column; flex: 1; }
        .shoe-info .view-btn { margin-top: auto; }
        .hero h1 { font-size: 32px; }
        .filter-bar { position: sticky; top: 52px; background: #f4f4f4; z-index: 5; }
        .chip-row::-webkit-scrollbar { display: none; }
        .chip-row { scrollbar-width: none; }
        @media (min-width: 700px) {
          .shoe-grid { grid-template-columns: 1fr 1fr 1fr; gap: 16px; padding: 20px; }
          .hero h1 { font-size: 46px; }
        }
        @media (min-width: 1024px) {
          .shoe-grid { grid-template-columns: 1fr 1fr 1fr 1fr; gap: 18px; max-width: 1200px; margin: auto; }
          .filter-bar { max-width: 1200px; margin: auto; }
          .hero-inner { max-width: 1200px; margin: auto; }
        }
        @media (min-width: 1400px) {
          .shoe-grid { grid-template-columns: repeat(5, 1fr); max-width: 1400px; }
        }
        @media (max-width: 380px) {
          .shoe-grid { gap: 8px; padding: 8px; }
        }
      `}</style>

      <header style={{ background: "#111", color: "#fff", padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, zIndex: 10 }}>
        <b style={{ lineHeight: 1.2 }}>ALI <span style={{ color: "#facc15" }}>IMPORTED</span> SHOES<br /><small style={{ fontSize: 10, color: "#aaa" }}>SHEWA ADDA • ALL PAKISTAN DELIVERY</small></b>
        <a href="https://wa.me/923160910312" style={{ background: "#25D366", color: "#fff", padding: "8px 14px", borderRadius: 20, textDecoration: "none", fontWeight: "bold", fontSize: 13 }}>WhatsApp 💬</a>
      </header>

      <div className="hero" style={{ background: "linear-gradient(135deg, #111 0%, #1f2937 60%, #111 100%)", color: "#fff", textAlign: "center", padding: "38px 18px 28px" }}>
        <div className="hero-inner">
          <span style={{ background: "#facc15", color: "#111", padding: "6px 14px", borderRadius: 20, fontSize: 11, fontWeight: 900 }}>🚢 IMPORTED STOCK • ORIGINAL BRANDS • {totalStock} PAIRS IN STOCK</span>
          <h1 style={{ marginTop: 14, lineHeight: 1.15, marginBottom: 0 }}>Original Branded Shoes,<br /><span style={{ color: "#facc15" }}>At Half Price.</span></h1>
          <p style={{ color: "#ccc", margin: "12px 0 18px", fontSize: 14, lineHeight: 1.6 }}>Nike • Adidas • Puma • Jordan • Ionic<br />Imported Branded Shoes — Delivery All Over Pakistan</p>

          {/* Badges — Alag div */}
          <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginBottom: 12 }}>
            <span style={{ background: "rgba(250,204,21,0.15)", border: "1px solid #facc15", padding: "6px 12px", borderRadius: 20, fontSize: 12, fontWeight: "bold" }}>💳 Advance Payment Only</span>
            <span style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)", padding: "6px 12px", borderRadius: 20, fontSize: 12, fontWeight: "bold" }}>📦 Delivery All Pakistan</span>
            <span style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)", padding: "6px 12px", borderRadius: 20, fontSize: 12, fontWeight: "bold" }}>🔒 JazzCash / EasyPaisa / Bank</span>
          </div>

          {/* Warning — Alag line, poora nazar aayega */}
          <div style={{ display: "block", width: "100%", textAlign: "center", margin: "0 0 16px" }}>
            <span style={{ display: "inline-block", background: "rgba(250,204,21,0.15)", border: "1px solid rgba(250,204,21,0.5)", color: "#facc15", fontSize: 12, fontWeight: "bold", padding: "7px 14px", borderRadius: 20, lineHeight: 1.5, maxWidth: "95%" }}>
              ⚠️ Note: Pehle Payment hogi, phir order dispatch hoga — COD available nahi hai
            </span>
          </div>

          <a href="#shoes" style={{ background: "#facc15", color: "#111", padding: "13px 26px", borderRadius: 25, textDecoration: "none", fontWeight: 900, display: "inline-block" }}>🛍️ View Shoes ↓</a>
        </div>
      </div>

      <div id="shoes" className="filter-bar" style={{ padding: "14px 14px 0" }}>
        <input
          placeholder="🔍 Search — Nike Air, Jordan, Ionic..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ width: "100%", padding: 13, borderRadius: 12, border: "1px solid #ddd", fontSize: 14, outline: "none", background: "#fff", boxSizing: "border-box" }}
        />
        <div className="chip-row" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "12px 0 4px" }}>
          {AUDIENCES.map(a => (
            <button key={a} onClick={() => setAudience(a)} style={{ whiteSpace: "nowrap", padding: "8px 18px", borderRadius: 20, border: "none", background: audience === a ? "#facc15" : "#fff", color: "#111", fontWeight: "900", fontSize: 13, cursor: "pointer", boxShadow: audience === a ? "0 2px 8px rgba(0,0,0,0.15)" : "none" }}>
              {a === "All" ? "✨ All Shoes" : audienceLabel(a)}
            </button>
          ))}
        </div>
        <div className="chip-row" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "8px 0" }}>
          {allBrands.map(b => (
            <button key={b} onClick={() => setBrand(b)} style={{ whiteSpace: "nowrap", padding: "7px 16px", borderRadius: 20, border: "none", background: brand === b ? "#111" : "#fff", color: brand === b ? "#fff" : "#111", fontWeight: "bold", fontSize: 13, cursor: "pointer" }}>
              {b}
            </button>
          ))}
        </div>
        <div className="chip-row" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "0 0 10px" }}>
          {allCategories.map(c => (
            <button key={c} onClick={() => setCategory(c)} style={{ whiteSpace: "nowrap", padding: "6px 14px", borderRadius: 20, border: "1px solid #ddd", background: category === c ? "#111" : "#fff", color: category === c ? "#fff" : "#111", fontWeight: "bold", fontSize: 12, cursor: "pointer" }}>
              {c === "All" ? "All Categories" : c}
            </button>
          ))}
        </div>
        <p style={{ fontSize: 13, color: "#666", margin: "2px 0 8px" }}>
          {loading ? "Searching..." : `${products.length} of ${total} Shoes • ${audience === "All" ? "All" : audience} • ${brand === "All" ? "All Brands" : brand} • ${category === "All" ? "All Categories" : category}`}
          {(search || brand !== "All" || category !== "All" || audience !== "All") && (
            <span onClick={resetFilters} style={{ color: "#ef4444", fontWeight: "bold", cursor: "pointer", marginLeft: 8 }}>✕ Clear</span>
          )}
        </p>
      </div>

      {loading ? (
        <p style={{ textAlign: "center", padding: 40 }}>Loading shoes... ⏳</p>
      ) : products.length === 0 ? (
        <div style={{ textAlign: "center", padding: 40 }}>
          <p>No shoes found — Try another name 🔍</p>
          <button onClick={resetFilters} style={{ background: "#111", color: "#fff", padding: "10px 20px", borderRadius: 20, border: "none", fontWeight: "bold", cursor: "pointer" }}>Show All Shoes</button>
        </div>
      ) : (
        <>
          <div className="shoe-grid">
            {products.map(p => {
              const imgCount = p.images && p.images.length > 0 ? p.images.length : 1;
              return (
                <Link key={p._id} href={`/product/${p._id}`} style={{ textDecoration: "none", color: "#111" }}>
                  <div className="shoe-card" style={{ background: "#fff", borderRadius: 16, overflow: "hidden", position: "relative", boxShadow: "0 2px 10px rgba(0,0,0,0.06)" }}>
                    <div className="shoe-img-wrap">
                      <img src={p.image} alt={p.name} loading="lazy" />
                      {p.oldPrice && p.oldPrice > p.price && (
                        <span style={{ position: "absolute", top: 8, left: 8, background: "#ef4444", color: "#fff", padding: "4px 8px", borderRadius: 12, fontSize: 11, fontWeight: 900 }}>
                          -{Math.round((1 - p.price / p.oldPrice) * 100)}% OFF
                        </span>
                      )}
                      {p.stock <= 5 && p.stock > 0 && (
                        <span style={{ position: "absolute", top: 8, right: 8, background: "#facc15", color: "#111", padding: "4px 8px", borderRadius: 12, fontSize: 10, fontWeight: 900 }}>
                          Only {p.stock} Left!
                        </span>
                      )}
                      {p.stock === 0 && (
                        <span style={{ position: "absolute", top: 8, right: 8, background: "#111", color: "#fff", padding: "4px 8px", borderRadius: 12, fontSize: 10, fontWeight: 900 }}>
                          OUT OF STOCK
                        </span>
                      )}
                      {imgCount > 1 && (
                        <span style={{ position: "absolute", bottom: 8, right: 8, background: "rgba(0,0,0,0.7)", color: "#fff", padding: "3px 8px", borderRadius: 10, fontSize: 10, fontWeight: "bold" }}>
                          📸 {imgCount}
                        </span>
                      )}
                    </div>
                    <div className="shoe-info" style={{ padding: 12 }}>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 10, background: "#f4f4f4", padding: "3px 8px", borderRadius: 10, fontWeight: "bold" }}>{p.brand} • {p.category}</span>
                        <span style={{ fontSize: 10, background: "#fef9c3", padding: "3px 8px", borderRadius: 10, fontWeight: "bold" }}>{audienceLabel(p.audience)}</span>
                      </div>
                      <h3 style={{ fontSize: 14, margin: "8px 0 4px", lineHeight: 1.3 }}>{p.name}</h3>
                      <p style={{ fontSize: 12, color: "#777", margin: "0 0 6px" }}>Grade {p.grade} • Size {p.sizes}</p>
                      <div><b style={{ fontSize: 17 }}>Rs {p.price.toLocaleString()}</b> {p.oldPrice ? <s style={{ color: "#999", fontSize: 12, marginLeft: 4 }}>Rs {p.oldPrice.toLocaleString()}</s> : null}</div>
                      {p.wholesalePrice ? <p style={{ fontSize: 11, color: "#16a34a", fontWeight: "bold", margin: "4px 0 0", background: "#f0fdf4", padding: "4px 8px", borderRadius: 8, display: "inline-block" }}>📦 Wholesale: Rs {p.wholesalePrice.toLocaleString()} / Pair</p> : null}
                      <p style={{ fontSize: 11, color: p.stock > 0 ? "#16a34a" : "#ef4444", margin: "6px 0 8px" }}>{p.stock > 0 ? `✅ In Stock: ${p.stock} Pairs` : "❌ Out of Stock"}</p>
                      <div className="view-btn" style={{ display: "block", textAlign: "center", background: "#111", color: "#fff", padding: 10, borderRadius: 10, fontWeight: "bold", fontSize: 13 }}>View Details →</div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {hasMore && (
            <div style={{ textAlign: "center", padding: "0 14px 20px" }}>
              <button onClick={loadMore} disabled={loadingMore} style={{ background: "#111", color: "#fff", padding: "12px 28px", borderRadius: 25, fontWeight: "bold", border: "none", cursor: "pointer", opacity: loadingMore ? 0.6 : 1 }}>
                {loadingMore ? "Loading..." : `Load More Shoes ↓ (${products.length} / ${total})`}
              </button>
            </div>
          )}
          {!hasMore && products.length > 0 && (
            <p style={{ textAlign: "center", color: "#888", fontSize: 13, padding: "0 0 20px" }}>✅ Sab shoes dikha diye — {total} total</p>
          )}
        </>
      )}

      <div style={{ background: "linear-gradient(135deg, #111, #1f2937)", color: "#fff", margin: "0 auto 14px", borderRadius: 16, padding: 20, maxWidth: 1200, width: "calc(100% - 28px)", boxSizing: "border-box" }}>
        <h2 style={{ margin: 0 }}>For Shopkeepers <span style={{ color: "#facc15" }}>WHOLESALE 📦</span></h2>
        <p style={{ fontSize: 13, color: "#ccc", lineHeight: 1.6, margin: "8px 0" }}>50 Pairs / 100 Pairs — Special Rate • TCS / Cargo Delivery — All Cities in Pakistan<br />Wholesale price is shown on every shoe.</p>
        <a href="https://wa.me/923160910312?text=Hello! I need Wholesale Rate" style={{ background: "#25D366", color: "#fff", padding: "11px 18px", borderRadius: 20, textDecoration: "none", fontWeight: "bold", display: "inline-block", fontSize: 13 }}>📦 Get Wholesale Rate →</a>
      </div>

      <a href="https://wa.me/923160910312?text=Hello! I want to order shoes. I will pay in Advance via JazzCash / EasyPaisa." style={{ position: "fixed", bottom: 16, right: 16, zIndex: 50, background: "#25D366", color: "#fff", padding: "12px 18px", borderRadius: 30, textDecoration: "none", fontWeight: "900", fontSize: 14, boxShadow: "0 6px 20px rgba(0,0,0,0.3)" }}>💬 Order on WhatsApp</a>

      <footer style={{ background: "#111", color: "#fff", textAlign: "center", padding: 25, paddingBottom: 70 }}>
        <h3 style={{ margin: 0 }}>ALI IMPORTED SHOES</h3>
        <p style={{ color: "#aaa", fontSize: 13 }}>Shewa Adda, Shewa • Open Daily 9 AM - 9 PM<br />Delivery All Over Pakistan 🚢</p>
        <a href="https://wa.me/923160910312" style={{ color: "#facc15", fontWeight: "bold" }}>📞 WhatsApp: 0316-0910312</a>
      </footer>
    </div>
  );
}