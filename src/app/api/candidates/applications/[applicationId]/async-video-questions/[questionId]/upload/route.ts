import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCandidate } from "@/lib/auth-utils";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "async-video");
const MAX_SIZE = 100 * 1024 * 1024; // 100 MB per video
const ALLOWED_TYPES = ["video/webm", "video/mp4", "video/quicktime"];

/**
 * POST /api/candidates/applications/[applicationId]/async-video-questions/[questionId]/upload
 * Upload a video response for one question. Body: multipart with "file" (video).
 * Optional JSON field "durationSeconds" or form field.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ applicationId: string; questionId: string }> }
) {
  try {
    const { profile } = await requireCandidate();
    const { applicationId, questionId } = await params;

    const app = await prisma.jobApplication.findFirst({
      where: { id: applicationId, candidateId: profile.id },
      include: { jobOffer: { select: { id: true } } },
    });
    if (!app) return NextResponse.json({ error: "Candidature introuvable." }, { status: 404 });

    const question = await prisma.asyncVideoQuestion.findFirst({
      where: { id: questionId, jobOfferId: app.jobOfferId },
    });
    if (!question) return NextResponse.json({ error: "Question introuvable." }, { status: 404 });

    const existing = await prisma.asyncVideoResponse.findUnique({
      where: { applicationId_questionId: { applicationId, questionId } },
    });
    if (existing) return NextResponse.json({ error: "Vous avez déjà envoyé une réponse pour cette question." }, { status: 409 });

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "Aucune vidéo envoyée." }, { status: 400 });
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "Vidéo trop volumineuse (max 100 Mo)." }, { status: 400 });
    }
    const type = file.type.toLowerCase();
    if (!ALLOWED_TYPES.includes(type) && !type.startsWith("video/")) {
      return NextResponse.json({ error: "Format vidéo non accepté (WebM, MP4)." }, { status: 400 });
    }

    await mkdir(UPLOAD_DIR, { recursive: true });
    const ext = type.includes("webm") ? "webm" : type.includes("quicktime") ? "mov" : "mp4";
    const filename = `${applicationId}-${questionId}-${Date.now()}.${ext}`;
    const filepath = path.join(UPLOAD_DIR, filename);
    const bytes = await file.arrayBuffer();
    await writeFile(filepath, Buffer.from(bytes));
    const videoFileUrl = `/uploads/async-video/${filename}`;

    const durationParam = formData.get("durationSeconds");
    const durationSeconds =
      durationParam != null ? parseInt(String(durationParam), 10) : null;

    const response = await prisma.asyncVideoResponse.create({
      data: {
        applicationId,
        questionId,
        videoFileUrl,
        durationSeconds: durationSeconds && durationSeconds > 0 ? durationSeconds : null,
      },
    });
    return NextResponse.json(response);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Async video upload error:", e);
    return NextResponse.json({ error: "Erreur lors de l'envoi de la vidéo. Réessayez." }, { status: 500 });
  }
}
