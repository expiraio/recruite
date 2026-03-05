import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "project-images");
const MAX_SIZE = 3 * 1024 * 1024; // 3 MB per image
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGES_PER_PROJECT = 10;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const proj = await prisma.project.findFirst({
      where: { id, candidateId: profile.id },
    });
    if (!proj) return NextResponse.json({ error: "Projet introuvable." }, { status: 404 });

    const currentUrls = proj.imageUrls ?? [];
    if (currentUrls.length >= MAX_IMAGES_PER_PROJECT) {
      return NextResponse.json(
        { error: `Maximum ${MAX_IMAGES_PER_PROJECT} images per project` },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: "File too large (max 3 MB)" },
        { status: 400 }
      );
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Allowed types: JPEG, PNG, WebP, GIF" },
        { status: 400 }
      );
    }

    await mkdir(UPLOAD_DIR, { recursive: true });
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const safeExt = ["jpg", "jpeg", "png", "webp", "gif"].includes(ext) ? ext : "jpg";
    const filename = `${profile.id}-${id}-${Date.now()}.${safeExt}`;
    const filepath = path.join(UPLOAD_DIR, filename);
    const bytes = await file.arrayBuffer();
    await writeFile(filepath, Buffer.from(bytes));
    const imageUrl = `/uploads/project-images/${filename}`;

    const newUrls = [...currentUrls, imageUrl];
    await prisma.project.update({
      where: { id },
      data: { imageUrls: newUrls },
    });

    return NextResponse.json({ imageUrl, imageUrls: newUrls });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Project image upload error:", e);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { id } = await params;
    const url = request.nextUrl.searchParams.get("url");
    if (!url) return NextResponse.json({ error: "url required" }, { status: 400 });

    const proj = await prisma.project.findFirst({
      where: { id, candidateId: profile.id },
    });
    if (!proj) return NextResponse.json({ error: "Projet introuvable." }, { status: 404 });

    const currentUrls = proj.imageUrls ?? [];
    const newUrls = currentUrls.filter((u) => u !== url);
    if (newUrls.length === currentUrls.length) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    await prisma.project.update({
      where: { id },
      data: { imageUrls: newUrls },
    });

    return NextResponse.json({ imageUrls: newUrls });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
