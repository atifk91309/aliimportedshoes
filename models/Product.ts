import mongoose, { Schema } from "mongoose";

const ProductSchema = new Schema({
  name: { type: String, required: true, trim: true },
  brand: { type: String, required: true, trim: true },
  price: { type: Number, required: true }, // Retail - 1 jodi ka rate
  wholesalePrice: { type: Number }, // 50/100 jodi walo ke liye
  oldPrice: { type: Number },
  grade: { type: String, default: "A" }, // A = 10/10, B = 8/10
  sizes: { type: String, default: "40,41,42,43,44" },
  stock: { type: Number, default: 1 }, // Kitni jodi padi hain
  // Lot REMOVE — Ab zaroorat nahi, purane products ke liye rakha hai taake error na aaye
  lot: { type: String, default: "" },
  // NAYA — Kis ke liye hai?
  audience: { type: String, default: "Men", enum: ["Men", "Women", "Men & Women", "Kids", "Other"] },
  image: { type: String, required: true }, // Main photo — Home / Card pe yehi dikhegi
  images: { type: [String], default: [] }, // Multiple photos — Detail page gallery
  category: { type: String, default: "Sneakers" },
  inStock: { type: Boolean, default: true },
}, { timestamps: true });

// ===== INDEXES — Fast Search + Fast Loading =====
// 1. Brand + Category filter fast
ProductSchema.index({ brand: 1, category: 1 });
// 2. Naye products pehle — createdAt pe sort fast
ProductSchema.index({ createdAt: -1 });
// 3. Price sort fast (Low to High / High to Low ke liye)
ProductSchema.index({ price: 1 });
// 4. Search — Name + Brand me text search
ProductSchema.index({ name: "text", brand: "text", category: "text" });
// 5. Stock wale pehle
ProductSchema.index({ inStock: -1, createdAt: -1 });
// 6. NAYA — Audience filter fast (Men / Women / Kids)
ProductSchema.index({ audience: 1, createdAt: -1 });

export default mongoose.models.Product || mongoose.model("Product", ProductSchema);