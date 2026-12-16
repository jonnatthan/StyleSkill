import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  requireAdminSession,
  setSessionCookie,
  signSession,
} from "@/lib/auth";
import { updateCredentialsSchema } from "@/lib/validators";
import { sanitizePhone } from "@/lib/whatsapp";
import { handleApiError } from "@/lib/api-utils";

export async function PATCH(request: Request) {
  try {
    const session = await requireAdminSession();
    const body = await request.json();
    const parsed = updateCredentialsSchema.parse(body);

    const normalizedEmail = parsed.email.toLowerCase();
    const cleanPhone = sanitizePhone(parsed.phone);

    const conflictingEmail = await prisma.adminUser.findFirst({
      where: {
        email: normalizedEmail,
        id: { not: session.userId },
      },
    });
    if (conflictingEmail) {
      return NextResponse.json(
        { error: "Ese correo ya está siendo usado por otra cuenta." },
        { status: 409 }
      );
    }

    const updateData: {
      email: string;
      phone: string;
      passwordHash?: string;
    } = {
      email: normalizedEmail,
      phone: cleanPhone,
    };

    if (parsed.newPassword && parsed.newPassword.length >= 4) {
      updateData.passwordHash = hashPassword(parsed.newPassword);
    }

    const updated = await prisma.adminUser.update({
      where: { id: session.userId },
      data: updateData,
      select: {
        id: true,
        businessId: true,
        email: true,
        phone: true,
        name: true,
        role: true,
      },
    });

    const newCookieToken = signSession({
      userId: updated.id,
      businessId: updated.businessId,
      email: updated.email,
      name: updated.name,
      role: updated.role,
    });
    await setSessionCookie(newCookieToken);

    return NextResponse.json({
      adminUser: {
        id: updated.id,
        email: updated.email,
        phone: updated.phone,
        name: updated.name,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
