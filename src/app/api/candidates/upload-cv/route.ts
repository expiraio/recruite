import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCandidate, validateCvFile } from "@/lib/auth-utils";
import { CvParsingStatus } from "@prisma/client";
import { extractTextFromCv } from "@/lib/cv-extract";
import { analyzeCvText } from "@/lib/cv-analyze";
import { parseCvWithOllama, parsedCvToAnalysis } from "@/lib/cv-parse-ai";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "cv");

export async function POST(request: Request) {
  try {
    const { profile } = await requireCandidate();
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }
    const validation = validateCvFile(file);
    if (!validation.ok) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }
    await mkdir(UPLOAD_DIR, { recursive: true });
    const ext = file.name.split(".").pop() ?? "pdf";
    const filename = `${profile.id}-${Date.now()}.${ext}`;
    const filepath = path.join(UPLOAD_DIR, filename);
    const bytes = await file.arrayBuffer();
    await writeFile(filepath, Buffer.from(bytes));
    const cvFileUrl = `/uploads/cv/${filename}`;

    await prisma.candidateProfile.update({
      where: { id: profile.id },
      data: {
        cvFileUrl,
        cvFileName: file.name,
        cvParsingStatus: CvParsingStatus.processing,
        cvParsedAt: null,
      },
    });

    let status: CvParsingStatus = CvParsingStatus.completed;
    let extractedText: string | null = null;
    let analysis: { summary: string; skills: string[]; score: number } | null = null;

    try {
      extractedText = await extractTextFromCv(filepath);
      if (!extractedText) {
        status = CvParsingStatus.failed;
      } else {
        const aiParsed = await parseCvWithOllama(extractedText);
        if (aiParsed) {
          analysis = parsedCvToAnalysis(aiParsed);
        } else {
          analysis = analyzeCvText(extractedText);
        }
      }
    } catch (parseErr) {
      console.error("CV extraction/analysis error:", parseErr);
      status = CvParsingStatus.failed;
      if (extractedText && !analysis) {
        try {
          analysis = analyzeCvText(extractedText);
          status = CvParsingStatus.completed;
        } catch {
          // keep status failed
        }
      }
    }

    const updateData: Prisma.CandidateProfileUpdateInput & { cvExtractedText?: string | null } = {
      cvParsingStatus: status,
      cvParsedAt: new Date(),
    };
    if (extractedText != null) updateData.cvExtractedText = extractedText;
    if (analysis != null) {
      updateData.aiSummary = analysis.summary || null;
      updateData.aiSkillsExtracted =
        analysis.skills.length > 0 ? analysis.skills : Prisma.JsonNull;
      updateData.aiProfileScore = analysis.score;
    }

    await prisma.candidateProfile.update({
      where: { id: profile.id },
      data: updateData as Prisma.CandidateProfileUpdateInput,
    });

    const { generateAndStoreEmbedding } = await import("@/lib/embedding-service");
    generateAndStoreEmbedding(profile.id).catch(() => {});

    return NextResponse.json({
      message: status === CvParsingStatus.completed ? "CV uploaded and analyzed." : "CV uploaded; analysis failed.",
      cvFileUrl,
      cvFileName: file.name,
      status: status === CvParsingStatus.completed ? "completed" : "failed",
      ...(analysis && { skillsCount: analysis.skills.length }),
    });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("Upload CV error:", e);
    return NextResponse.json(
      { error: "Upload failed" },
      { status: 500 }
    );
  }
}
