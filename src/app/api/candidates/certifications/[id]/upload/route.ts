import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "certificates");
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const cert = await prisma.certification.findFirst({
      where: { id, candidateId: profile.id },
    });
    if (!cert) return NextResponse.json({ error: "Certification introuvable." }, { status: 404 });

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: "File too large (max 5 MB)" },
        { status: 400 }
      );
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Allowed types: PDF, JPEG, PNG, WebP" },
        { status: 400 }
      );
    }

    await mkdir(UPLOAD_DIR, { recursive: true });
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "pdf";
    const safeExt = ["pdf", "jpg", "jpeg", "png", "webp"].includes(ext) ? ext : "bin";
    const filename = `${profile.id}-${id}-${Date.now()}.${safeExt}`;
    const filepath = path.join(UPLOAD_DIR, filename);
    const bytes = await file.arrayBuffer();
    await writeFile(filepath, Buffer.from(bytes));
    const certificateFileUrl = `/uploads/certificates/${filename}`;

    await prisma.certification.update({
      where: { id },
      data: { certificateFileUrl },
    });

    return NextResponse.json({ certificateFileUrl });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Certification upload error:", e);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
