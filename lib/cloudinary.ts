import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default cloudinary;

// Image URL se public_id nikalne ke liye
// Example: https://res.cloudinary.com/wck9mcrk/image/upload/v123/ali-shoes/abc123.jpg
// → ali-shoes/abc123
export function getPublicIdFromUrl(url: string) {
  try {
    if (!url.includes("res.cloudinary.com")) return null;
    const afterUpload = url.split("/upload/")[1];
    if (!afterUpload) return null;
    // version hatao: v1234567/ali-shoes/abc.jpg → ali-shoes/abc.jpg
    const withoutVersion = afterUpload.replace(/^v\d+\//, "");
    // extension hatao: .jpg / .png / .webp
    const withoutExt = withoutVersion.replace(/\.[^/.]+$/, "");
    return withoutExt;
  } catch {
    return null;
  }
}