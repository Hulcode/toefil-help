import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getCloudinary } from "@/lib/cloudinary/cloudinary";

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    const missingConfiguration = [
      ["CLOUDINARY_CLOUD_NAME", cloudName],
      ["CLOUDINARY_API_KEY", apiKey],
      ["CLOUDINARY_API_SECRET", apiSecret],
    ].filter(([, value]) => !value).map(([name]) => name);
    return NextResponse.json({
      error: `Audio uploads are not configured. Add ${missingConfiguration.join(", ")} to .env and restart the app.`,
    }, { status: 503 });
  }

  const timestamp = Math.round(Date.now() / 1000);
  const publicId = `speaking/${session.sub}/${timestamp}_${randomUUID()}`;
  const cloudinary = getCloudinary();
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, public_id: publicId, folder: "speaking-recordings" },
    apiSecret,
  );
  return NextResponse.json({
    timestamp,
    publicId,
    signature,
    cloudName,
    apiKey,
  });
}
