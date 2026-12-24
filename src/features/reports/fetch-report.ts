const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** A report takes a few seconds: past this, the connection is stuck. */
const TIMEOUT_MS = 45_000;

type Failure = { ok: false; title: string; message: string };
export type ReportResult = { ok: true; file: Blob; name: string } | Failure;

const failed = (message: string): Failure => ({ ok: false, title: "No pudimos bajarlo", message });

const NO_CONNECTION: Failure = {
  ok: false,
  title: "Problemas de conexión",
  message: "Parece que no tenés buena conexión. Revisala y probá de nuevo.",
};

/** Asks for the report and says in plain words what went wrong, if anything did. */
export async function fetchReport(href: string, signal: AbortSignal): Promise<ReportResult> {
  let response: Response;
  let file: Blob;
  try {
    response = await fetch(href, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
    file = await response.blob();
  } catch {
    return NO_CONNECTION;
  }
  // Without a session the request ends up at the sign-in page, which answers 200 too.
  if (response.status === 401 || response.redirected) {
    return failed("Se cerró tu sesión. Ingresá de nuevo para bajarlo.");
  }
  if (response.status === 404) {
    return failed("Ya no tenés acceso a los reportes de esta propiedad.");
  }
  if (!response.ok || !response.headers.get("content-type")?.startsWith(XLSX)) {
    // Offline and still answered: a local server or a proxy that couldn't get any further.
    if (!navigator.onLine) return NO_CONNECTION;
    return failed("Tuvimos un problema de nuestro lado. Probá de nuevo en un rato.");
  }
  const name = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1];
  return { ok: true, file, name: name ?? "reporte.xlsx" };
}
