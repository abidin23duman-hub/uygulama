import { requireCtx } from "@/lib/auth";
import { exportTenant } from "@/lib/export";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  // Aboneliği biten firma da verisini alabilmeli.
  const ctx = await requireCtx({ allowLocked: true });
  if (ctx.role !== "owner") return new Response("Verileri yalnızca firma sahibi indirebilir.", { status: 403 });
  return new Response(await exportTenant(ctx.tenant.id), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="pusula-veri-${new Date().toISOString().slice(0, 10)}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
