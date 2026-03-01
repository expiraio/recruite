import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { requireRecruiter } from "@/lib/auth-utils";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "company-logos");
const MAX_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export async function POST(request: Request) {
  try {
    const { profile } = await requireRecruiter();
    if (!profile.companyId) {
      return NextResponse.json({ error: "Aucune entreprise associée" }, { status: 400 });
    }
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "Aucun fichier" }, { status: 400 });
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "Fichier trop volumineux (max 2 Mo)" }, { status: 400 });
    }
    if (!ALLOWED.includes(file.type)) {
      return NextResponse.json({ error: "Formats acceptés : JPEG, PNG, WebP" }, { status: 400 });
    }
    const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
    await mkdir(UPLOAD_DIR, { recursive: true });
    const filename = `${profile.companyId}-${Date.now()}.${ext}`;
    const filepath = path.join(UPLOAD_DIR, filename);
    const bytes = await file.arrayBuffer();
    await writeFile(filepath, Buffer.from(bytes));
    const logoUrl = `/uploads/company-logos/${filename}`;
    await prisma.recruiterCompany.update({
      where: { id: profile.companyId },
      data: { logoUrl },
    });
    return NextResponse.json({ logoUrl });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Company logo upload error:", e);
    return NextResponse.json({ error: "Échec de l’upload" }, { status: 500 });
  }
}
