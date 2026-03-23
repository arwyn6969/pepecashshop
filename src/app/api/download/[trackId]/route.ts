import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getPresignedDownloadUrl } from "@/lib/storage";
import { generateTrackList } from "@/lib/constants";

const allTracks = generateTrackList();

/**
 * GET /api/download/[trackId]
 * Validates that the user has purchased the track, then returns a presigned download URL.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ trackId: string }> }
) {
  const { trackId } = await params;

  // Verify session
  const sessionCookie = request.cookies.get("pepecash_session");
  if (!sessionCookie?.value) {
    return NextResponse.json(
      { error: "Not authenticated" },
      { status: 401 }
    );
  }

  let session: { address: string };
  try {
    session = JSON.parse(
      Buffer.from(sessionCookie.value, "base64").toString("utf-8")
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid session" },
      { status: 401 }
    );
  }

  // Check if user has purchased this track
  const purchases = await prisma.purchase.findMany({
    where: { address: session.address },
  });

  const ownedTrackIds = new Set<string>();
  for (const purchase of purchases) {
    const ids = JSON.parse(purchase.trackIds) as string[];
    ids.forEach((id) => ownedTrackIds.add(id));
  }

  if (!ownedTrackIds.has(trackId)) {
    return NextResponse.json(
      { error: "You haven't purchased this track." },
      { status: 403 }
    );
  }

  // Find the track to get its file key
  const track = allTracks.find((t) => t.id === trackId);
  if (!track) {
    return NextResponse.json(
      { error: "Track not found" },
      { status: 404 }
    );
  }

  // Generate presigned URL
  try {
    const downloadUrl = await getPresignedDownloadUrl(track.fileKey);
    return NextResponse.json({ downloadUrl });
  } catch (err) {
    console.error("Download URL generation failed:", err);
    return NextResponse.json(
      {
        error: "Download service not configured. Please set up R2 credentials.",
        details: err instanceof Error ? err.message : "Unknown error",
      },
      { status: 503 }
    );
  }
}
