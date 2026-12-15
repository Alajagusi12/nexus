import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await prisma.workspace.deleteMany({ where: { slug: { startsWith: "demo-" }, createdAt: { lt: cutoff } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: "@demo.nexus.app" }, createdAt: { lt: cutoff } } });
    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
