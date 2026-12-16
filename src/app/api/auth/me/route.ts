import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const business = await prisma.business.findUnique({
    where: { id: session.businessId },
    select: {
      id: true,
      name: true,
      slug: true,
      category: true,
      accentColor: true,
      currency: true,
      currencySymbol: true,
    },
  });

  if (!business) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: session.userId,
      name: session.name,
      email: session.email,
      role: session.role,
      business,
    },
  });
}
