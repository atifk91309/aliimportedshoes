import { connectDB } from "@/lib/db";
import Product from "@/models/Product";
import { NextResponse } from "next/server";
import cloudinary, { getPublicIdFromUrl } from "@/lib/cloudinary";

async function deleteFromCloudinary(url: string | undefined | null) {
  if (!url) return;
  const publicId = getPublicIdFromUrl(url);
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
    console.log("Deleted from Cloudinary:", publicId);
  } catch (e) {
    console.log("Cloudinary delete failed, continuing:", e);
  }
}

export async function GET(req: Request) {
  await connectDB();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const page = Number(searchParams.get("page") || "1");
  const limit = Number(searchParams.get("limit") || "12");
  const search = searchParams.get("search") || "";
  const brand = searchParams.get("brand") || "All";
  const category = searchParams.get("category") || "All";

  // Single product — Detail page ke liye
  if (id) {
    const one = await Product.findById(id).lean();
    if (!one) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(one);
  }

  // Agar koi filter / pagination nahi manga — Purana tareeqa (Admin ke liye)
  // Taake purana Admin bina change ke bhi chale
  const hasFilter = search || brand !== "All" || category !== "All" || searchParams.has("page") || searchParams.has("limit");

  // Filter banayo — Index use hoga
  const query: Record<string, unknown> = {};
  if (brand !== "All") query.brand = brand;
  if (category !== "All") query.category = category;
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { brand: { $regex: search, $options: "i" } },
      { category: { $regex: search, $options: "i" } },
    ];
  }

  if (!hasFilter) {
    const products = await Product.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json(products);
  }

  const skip = (page - 1) * limit;
  const [products, total] = await Promise.all([
    Product.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Product.countDocuments(query),
  ]);

  return NextResponse.json({
    products,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    hasMore: page * limit < total,
  });
}

export async function POST(req: Request) {
  await connectDB();
  const body = await req.json();

  // images nahi aayi to image se banao
  const images = body.images && Array.isArray(body.images) && body.images.length > 0
    ? body.images
    : (body.image ? [body.image] : []);

  const p = await Product.create({
    ...body,
    image: body.image || images[0] || "",
    images,
    inStock: Number(body.stock || 0) > 0,
  });
  return NextResponse.json(p);
}

export async function DELETE(req: Request) {
  await connectDB();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "No id" }, { status: 400 });

  // 1. Pehle product dhoondo taake image URLs milen
  const product = await Product.findById(id);
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // 2. Saari photos Cloudinary se delete karo — images + image
  const allUrls: string[] = [];
  if (product.images && Array.isArray(product.images)) allUrls.push(...product.images);
  if (product.image && !allUrls.includes(product.image)) allUrls.push(product.image);

  for (const url of allUrls) {
    await deleteFromCloudinary(url);
  }

  // 3. Phir MongoDB se delete karo
  await Product.findByIdAndDelete(id);
  return NextResponse.json({ ok: true });
}

export async function PUT(req: Request) {
  await connectDB();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "No id" }, { status: 400 });
  const body = await req.json();

  const oldProduct = await Product.findById(id);
  if (!oldProduct) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // ===== Cloudinary Cleanup — Sirf tab jab Full Edit ho raha hai =====
  // Quick Stock (sirf stock bheja hai) me ye block NAHI chalega
  const isFullEdit = body.images !== undefined || body.image !== undefined;

  if (isFullEdit && body.images && Array.isArray(body.images)) {
    const oldImages: string[] = oldProduct.images && Array.isArray(oldProduct.images) && oldProduct.images.length > 0
      ? oldProduct.images
      : (oldProduct.image ? [oldProduct.image] : []);
    const newImages: string[] = body.images;
    // Jo purani photos nayi list me nahi hain — Wo delete karo
    const removed = oldImages.filter(url => !newImages.includes(url));
    for (const url of removed) {
      await deleteFromCloudinary(url);
    }
  } else if (isFullEdit && body.image && oldProduct.image && oldProduct.image !== body.image) {
    // Purana tareeqa — Sirf 1 photo thi aur main badal gayi
    await deleteFromCloudinary(oldProduct.image);
  }

  // ===== Update banayo — Quick Stock me images overwrite mat karo =====
  const update: Record<string, unknown> = { ...body };
  if (body.images && Array.isArray(body.images) && body.images.length > 0) {
    update.images = body.images;
    update.image = body.image || body.images[0];
  }
  // Agar body me images nahi bheji (Quick Stock) to images ko chhero hi mat
  if (!body.images) delete update.images;
  if (body.stock !== undefined) {
    update.inStock = Number(body.stock) > 0;
  }

  const updated = await Product.findByIdAndUpdate(id, update, { new: true });
  return NextResponse.json(updated);
}