import { headers } from "next/headers";
import { ObjectId } from "mongodb";
import { auth } from "../../lib/auth";
import { db } from "../../lib/mongo";

// Per-user result history. Only the summary of each analysis is stored, never the uploaded EEG file.
const history = () => db.collection("analysis_history");

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const LEVELS = ["low", "medium", "high", "unusable"];

// Everything except Mongo internals and the owner id.
const publicFields = (d: Record<string, unknown>) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== "_id" && k !== "userId"));

async function userId() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.id ?? null;
}

export async function GET() {
  const uid = await userId();
  if (!uid) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await history().find({ userId: uid }).sort({ createdAt: -1 }).limit(100).toArray();
  return Response.json(rows.map((r) => ({ ...publicFields(r), id: r._id.toString() })));
}

export async function POST(req: Request) {
  const uid = await userId();
  if (!uid) return Response.json({ error: "Unauthorized" }, { status: 401 });
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const pct = (b.levelPercentages ?? {}) as Record<string, unknown>;
  const doc = {
    userId: uid,
    createdAt: new Date(),
    fileName: String(b.fileName ?? "recording").slice(0, 200),
    dominantWorkload: LEVELS.includes(String(b.dominantWorkload)) ? String(b.dominantWorkload) : "unusable",
    levelPercentages: Object.fromEntries(LEVELS.map((l) => [l, num(pct[l]) ?? 0])),
    durationSeconds: num(b.durationSeconds),
    totalWindows: num(b.totalWindows),
    usableWindows: num(b.usableWindows),
    avgQuality: num(b.avgQuality),
    avgConfidence: num(b.avgConfidence),
    avgThetaAlpha: num(b.avgThetaAlpha),
    calibrated: b.calibrated === true,
  };
  const { insertedId } = await history().insertOne(doc);
  return Response.json({ ...publicFields(doc), id: insertedId.toString() }, { status: 201 });
}

export async function DELETE(req: Request) {
  const uid = await userId();
  if (!uid) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id || !ObjectId.isValid(id)) return Response.json({ error: "Bad id" }, { status: 400 });
  await history().deleteOne({ _id: new ObjectId(id), userId: uid });
  return new Response(null, { status: 204 });
}
