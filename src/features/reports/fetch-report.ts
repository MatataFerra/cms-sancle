const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export type ReportResult = { ok: true; file: Blob; name: string } | { ok: false; message: string };

/** Asks for the report and says in plain words what went wrong, if anything did. */
export async function fetchReport(href: string, signal: AbortSignal): Promise<ReportResult> {
  let response: Response;
  let file: Blob;
  try {
    response = await fetch(href, { signal });
    file = await response.blob();
  } catch {
    return { ok: false, message: "No pudimos conectarnos. Revisá tu conexión y probá de nuevo." };
  }
  // Without a session the request ends up at the sign-in page, which answers 200 too.
  if (response.status === 401 || response.redirected) {
    return { ok: false, message: "Se cerró tu sesión. Ingresá de nuevo para bajarlo." };
  }
  if (response.status === 404) {
    return { ok: false, message: "Ya no tenés acceso a los reportes de esta propiedad." };
  }
  if (!response.ok || !response.headers.get("content-type")?.startsWith(XLSX)) {
    return {
      ok: false,
      message: "Tuvimos un problema de nuestro lado. Probá de nuevo en un rato.",
    };
  }
  const name = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1];
  return { ok: true, file, name: name ?? "reporte.xlsx" };
}
