import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { UnauthorizedError } from "./auth";
import { ForbiddenError, SubscriptionRequiredError } from "./subscription";

export function handleApiError(error: unknown) {
  if (error instanceof UnauthorizedError) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
  if (error instanceof SubscriptionRequiredError) {
    return NextResponse.json(
      { error: error.message, code: "SUBSCRIPTION_REQUIRED" },
      { status: 402 }
    );
  }
  if (error instanceof ForbiddenError) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
  if (error instanceof ZodError) {
    const first = error.issues[0];
    return NextResponse.json(
      { error: first?.message || "Datos inválidos.", issues: error.issues },
      { status: 400 }
    );
  }
  console.error("API Error:", error);
  return NextResponse.json(
    { error: "Ocurrió un error inesperado en el servidor." },
    { status: 500 }
  );
}
