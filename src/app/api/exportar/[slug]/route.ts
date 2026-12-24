import { getSession } from "@/auth/current-user";
import { loadPropertyView } from "@/data/server/queries";
import { guestReport } from "@/domain/guest-report";
import { can } from "@/domain/permissions";
import { periodReport, rangeFromDays } from "@/domain/period-report";
import { guestReportWorkbook } from "@/features/reports/guest-workbook";
import { reportWorkbook } from "@/features/reports/workbook";
import { parsePlainDate } from "@/lib/dates";

/**
 * A report of the property's period as an Excel file, for its owners only.
 * `?desde=2026-12-01&hasta=2026-12-31`, both days included; `&reporte=huespedes` for the
 * detail by guest instead of the general one, and `&detalle=1` to break its expenses down.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/exportar/[slug]">) {
  const { slug } = await ctx.params;
  if (!(await getSession())) return new Response("Unauthorized", { status: 401 });

  // Same answer for "doesn't exist", "not yours" and "not an owner".
  const view = await loadPropertyView(slug);
  if (!view || !can(view.role, "finance:view")) return new Response("Not found", { status: 404 });

  const query = new URL(request.url).searchParams;
  const first = parsePlainDate(query.get("desde"));
  const last = parsePlainDate(query.get("hasta"));
  const range = first && last && rangeFromDays(first, last);
  if (!range) return new Response("Período inválido", { status: 400 });

  const { property, data, today } = view;
  const { contacts } = data;
  const byGuest = query.get("reporte") === "huespedes";
  const file = byGuest
    ? await guestReportWorkbook({
        report: guestReport(data, range),
        property,
        contacts,
        today,
        detailed: query.get("detalle") === "1",
      })
    : await reportWorkbook({ report: periodReport(data, range), property, contacts, today });
  return new Response(file, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      // The slug is [a-z0-9-], so the name needs no escaping.
      "Content-Disposition": `attachment; filename="${property.slug}${byGuest ? "_huespedes" : ""}_${first}_${last}.xlsx"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
