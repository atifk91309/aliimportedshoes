import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Product from "@/models/Product";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

export async function GET() {
  await connectDB();
  const hashed = await bcrypt.hash("Ali12345", 10);
  await User.deleteMany({});
  await User.create({ name: "Ali", email: "ali@shewa.com", password: hashed });

  await Product.deleteMany({});
  await Product.create([
    { name: "Nike Air - Red / White", brand: "Nike", price: 3499, oldPrice: 12000, grade: "A", sizes: "40-44", image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600", category: "Sneakers" },
    { name: "Adidas Runner - White", brand: "Adidas", price: 2999, oldPrice: 10000, grade: "A", sizes: "39-44", image: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600", category: "Sneakers" },
    { name: "Jordan High - Black", brand: "Jordan", price: 4499, oldPrice: 15000, grade: "A", sizes: "40-45", image: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=600", category: "Sneakers" },
    { name: "Puma Sports - Black", brand: "Puma", price: 2799, oldPrice: 9000, grade: "A", sizes: "40-44", image: "https://images.unsplash.com/photo-1560343090-f0409e92791a?w=600", category: "Sneakers" },
  ]);
  return NextResponse.json({ ok: true, message: "Admin + Products Created" });
}