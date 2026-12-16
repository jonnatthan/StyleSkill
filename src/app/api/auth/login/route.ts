import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signSession, setSessionCookie } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";
import { sanitizePhone } from "@/lib/whatsapp";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.parse(body);
    const rawIdentifier = (parsed.identifier || parsed.email || "").trim();

    let admin = await prisma.adminUser.findUnique({
      where: { email: rawIdentifier.toLowerCase() },
      include: { business: { select: { id: true, name: true, slug: true } } },
    });

    if (!admin) {
      const digits = sanitizePhone(rawIdentifier);
      if (digits.length >= 7) {
        const candidates = await prisma.adminUser.findMany({
          where: { phone: { not: null } },
          include: { business: { select: { id: true, name: true, slug: true } } },
        });
        admin =
          candidates.find((c) => {
            const cDigits = sanitizePhone(c.phone || "");
            return cDigits === digits || cDigits.endsWith(digits) || digits.endsWith(cDigits);
          }) ?? null;
      }
    }

    if (!admin || !verifyPassword(parsed.password, admin.passwordHash)) {
      return NextResponse.json(
        { error: "Correo, celular o contraseña incorrectos." },
        { status: 401 }
      );
    }

    const token = signSession({
      userId: admin.id,
      businessId: admin.businessId,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    });

    await setSessionCookie(token);

    return NextResponse.json({
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        role: admin.role,
        business: admin.business,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
