import { NextResponse } from "next/server";
import { EksporGagalError, toUserMessage } from "@/domain/errors";
import { buildReportCsv } from "@/features/reports/format";
import { getCurrentUser } from "@/server/auth/dal";
import { getReportPageData } from "@/server/queries/reports";

export const dynamic = "force-dynamic";

/**
 * Endpoint Ekspor CSV Laporan (khusus Admin).
 * Memakai try/catch dan custom error EksporGagalError sesuai ketentuan tugas.
 */
export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }
    if (user.role !== "ADMIN") {
      return NextResponse.json({ message: "Kamu tidak punya akses ke fitur ini" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const data = await getReportPageData({
      preset: searchParams.get("preset") ?? undefined,
      dari: searchParams.get("dari") ?? undefined,
      sampai: searchParams.get("sampai") ?? undefined,
    });

    const csv = buildReportCsv(data.transactions);
    const filename = `laporan-servisin-${data.fromIso}-sd-${data.toIso}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[api/laporan/csv]", error);
    const err = error instanceof EksporGagalError ? error : new EksporGagalError();
    return NextResponse.json({ message: toUserMessage(err) }, { status: 500 });
  }
}
