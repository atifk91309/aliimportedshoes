import { NextResponse } from "next/server";

type CloudinaryError = {
  error?: {
    message?: string;
  };
};

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file" }, { status: 400 });
    }

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

    console.log("UPLOAD TRY:", { cloudName, preset });

    if (!cloudName || !preset) {
      return NextResponse.json(
        { error: "Missing Cloud Name / Preset in .env.local" },
        { status: 500 }
      );
    }

    const uploadData = new FormData();
    uploadData.append("file", file);
    uploadData.append("upload_preset", preset);
    uploadData.append("folder", "ali-shoes");

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: uploadData,
      }
    );

    const data = (await res.json()) as {
      secure_url?: string;
      error?: { message?: string };
    };

    console.log("CLOUDINARY RESPONSE:", data);

    if (!data.secure_url) {
      return NextResponse.json(
        { error: data.error?.message || "Cloudinary failed", full: data },
        { status: 500 }
      );
    }

    return NextResponse.json({ url: data.secure_url });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown upload error";
    console.log("UPLOAD CATCH ERROR:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}