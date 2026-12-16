import { NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api-utils";
import {
  setSuperAdminCookie,
  signSuperAdminSession,
  verifySuperAdminCredentials,
} from "@/lib/superadmin-auth";

const superAdminLoginSchema = z.object({
  email: z.string().trim().email("Ingresa tu correo de propietario."),
  password: z.string().min(4, "Ingresa tu contraseña."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = superAdminLoginSchema.parse(body);

    if (!verifySuperAdminCredentials(parsed.email, parsed.password)) {
      return NextResponse.json(
        { error: "Credenciales de propietario incorrectas." },
        { status: 401 }
      );
    }

    const token = signSuperAdminSession(parsed.email);
    await setSuperAdminCookie(token);

    return NextResponse.json({ ok: true, email: parsed.email.toLowerCase() });
  } catch (error) {
    return handleApiError(error);
  }
}
