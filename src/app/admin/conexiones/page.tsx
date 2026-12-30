import { sendTestEmail } from "@/app/admin/actions";
import AdminShell from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin";
import { isEmailConfigured, notifyEmails } from "@/lib/email";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { checkWompiLogin } from "@/lib/wompi";

type Check = { ok: boolean; detail: string };

async function checkDatabase(): Promise<Check> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, detail: "Falta SUPABASE_SERVICE_ROLE_KEY en Vercel." };
  }
  const { error } = await getSupabaseAdminClient()
    .from("reservations")
    .select("commission_usd, cancelled_at")
    .limit(1);
  if (!error) return { ok: true, detail: "El sitio puede guardar reservas." };
  return {
    ok: false,
    detail:
      error.code === "42703"
        ? "Falta correr el SQL del paso 4 en Supabase."
        : `Supabase respondió: ${error.message}`,
  };
}

async function checkWompi(): Promise<Check> {
  if (!process.env.WOMPI_APP_ID || !process.env.WOMPI_API_SECRET) {
    return {
      ok: false,
      detail: "Falta WOMPI_APP_ID o WOMPI_API_SECRET en Vercel.",
    };
  }
  try {
    await checkWompiLogin();
    return { ok: true, detail: "Wompi aceptó las claves." };
  } catch (error) {
    console.error("Wompi check failed", error);
    return {
      ok: false,
      detail: "Wompi no aceptó las claves. Revisá que estén bien copiadas.",
    };
  }
}

export default async function ConnectionsPage({
  searchParams,
}: PageProps<"/admin/conexiones">) {
  await requireAdmin();
  const [{ correo }, database, wompi] = await Promise.all([
    searchParams,
    checkDatabase(),
    checkWompi(),
  ]);
  const missingEmail = [
    !process.env.RESEND_API_KEY && "RESEND_API_KEY",
    !process.env.EMAIL_FROM && "EMAIL_FROM",
    notifyEmails().length === 0 && "NOTIFY_EMAILS",
  ].filter(Boolean);
  const canTestEmail = isEmailConfigured() && notifyEmails().length > 0;

  return (
    <AdminShell current="/admin/conexiones">
      <div className="mx-auto max-w-2xl">
        <h1 className="font-heading text-2xl font-bold text-bosque">
          Conexiones
        </h1>
        <p className="mt-2 text-bosque/70">
          Lo que el sitio necesita para cobrar y avisar.
        </p>
        <ul className="mt-5 space-y-3">
          <Row title="Base de datos" check={database} />
          <Row title="Pagos (Wompi)" check={wompi} />
          <Row
            title="Correos (Resend)"
            check={
              missingEmail.length > 0
                ? {
                    ok: false,
                    detail: `Falta en Vercel: ${missingEmail.join(", ")}.`,
                  }
                : {
                    ok: true,
                    detail:
                      "Las claves están puestas. Mandate un correo para comprobar que funcionan.",
                  }
            }
          >
            {canTestEmail && (
              <form action={sendTestEmail} className="mt-3">
                <button className="min-h-11 rounded-full bg-verde px-5 text-sm font-semibold text-white hover:bg-bosque">
                  Mandarme un correo de prueba
                </button>
              </form>
            )}
            {correo && (
              <p
                role="status"
                className="mt-3 text-sm font-semibold break-words text-bosque"
              >
                {correo === "enviado"
                  ? "Enviado. Revisá tu correo, también la carpeta de spam."
                  : `No salió. Resend respondió: ${correo}`}
              </p>
            )}
          </Row>
        </ul>
      </div>
    </AdminShell>
  );
}

function Row({
  title,
  check,
  children,
}: {
  title: string;
  check: Check;
  children?: React.ReactNode;
}) {
  return (
    <li className="rounded-xl border border-bosque/10 bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-bosque">{title}</p>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            check.ok ? "bg-verde/10 text-verde" : "bg-red-50 text-red-700"
          }`}
        >
          {check.ok ? "Lista" : "Falta algo"}
        </span>
      </div>
      <p className="mt-1 text-sm text-bosque/70">{check.detail}</p>
      {children}
    </li>
  );
}
