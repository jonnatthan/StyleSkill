import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { TrackingView } from "@/components/booking/TrackingView";

export const dynamic = "force-dynamic";

export default async function TrackAppointmentPage({
  params,
}: {
  params: Promise<{ slug: string; code: string }>;
}) {
  const { slug, code } = await params;

  const appointment = await prisma.appointment.findUnique({
    where: { code: code.trim().toUpperCase() },
    include: {
      business: {
        select: {
          slug: true,
          name: true,
          phone: true,
          whatsappNumber: true,
          address: true,
          currency: true,
          currencySymbol: true,
          accentColor: true,
        },
      },
      client: { select: { name: true, phone: true } },
      specialist: { select: { name: true } },
      services: true,
    },
  });

  if (!appointment || appointment.business.slug !== slug) {
    notFound();
  }

  return <TrackingView initialAppointment={appointment} />;
}
