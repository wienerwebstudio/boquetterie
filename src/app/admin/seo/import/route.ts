import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-session";
import { canPersistData, getSeoCsvImports, saveSeoCsvImports } from "@/lib/cms";
import { buildCsvImport, MAX_IMPORT_BYTES, mergeCsvImports } from "@/lib/seo/csv-import";

export const dynamic = "force-dynamic";

/**
 * POST /admin/seo/import (multipart) – Search Console CSV export → SEO module (docs/SEO-DASHBOARD.md).
 * A route instead of a Server Action because Server Actions accept only 1 MB without extra config.
 * Admin cookie checked here (not only in the proxy), same-origin only, max. 5 MB, CSV/TSV text.
 */
const back = (req: Request, params: Record<string, string>) => {
  const url = new URL("/admin/seo", req.url);
  url.searchParams.set("tab", "daten");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v.slice(0, 600));
  return NextResponse.redirect(url, 303);
};

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  // Same-origin form posts only (the admin cookie is SameSite=Lax; this is a second line).
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  let originHost = "";
  try { originHost = origin ? new URL(origin).host : ""; } catch { originHost = "invalid"; }
  if (origin && originHost !== host) return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_IMPORT_BYTES + 64 * 1024) return back(req, { err: "Upload ist größer als 5 MB." });
  if (!(await canPersistData())) return back(req, { err: "Kein Speicher verfügbar – ohne Datenbank kann nichts importiert werden." });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return back(req, { err: "Upload konnte nicht gelesen werden." });
  }
  const files: { name: string; text: string }[] = [];
  let total = 0;
  for (const v of form.getAll("files")) {
    if (typeof v === "string" || !v.size) continue;
    total += v.size;
    if (total > MAX_IMPORT_BYTES) return back(req, { err: "Upload ist größer als 5 MB." });
    if (!/\.(csv|tsv|txt)$/i.test(v.name)) return back(req, { err: `${v.name}: nur CSV-Dateien (ZIP vorher entpacken).` });
    files.push({ name: v.name.slice(0, 120), text: await v.text() });
  }
  const field = (k: string) => String(form.get(k) ?? "").trim() || undefined;
  const now = new Date().toISOString();
  const result = buildCsvImport({
    files,
    id: `imp-${Date.now().toString(36)}`,
    importedAt: now,
    from: field("from"),
    to: field("to"),
    previousFrom: field("previousFrom"),
    previousTo: field("previousTo"),
    page: field("page"),
  });
  if (!result.ok) return back(req, { err: result.errors.join(" · ") || "Import fehlgeschlagen." });
  await saveSeoCsvImports(mergeCsvImports(await getSeoCsvImports(), result.imports));
  const recognised = result.tables.filter((t) => t.table !== "unknown").map((t) => `${t.name} → ${t.table}`).join(", ");
  return back(req, {
    ok: `Import gespeichert (${result.imports.map((i) => `${i.from} – ${i.to}`).join(" und ")}): ${recognised}.`,
    ...(result.errors.length ? { err: `Übersprungen: ${result.errors.join(" · ")}` } : {}),
  });
}
