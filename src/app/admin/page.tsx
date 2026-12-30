import { requireAdmin } from "@/lib/admin";
import { BOOKING_SELECT, type Booking } from "@/lib/bookings";
import { deleteSubscriber } from "./actions";
import AdminShell from "@/components/admin/AdminShell";
import BookingCard from "@/components/admin/BookingCard";
import DeleteButton from "@/components/admin/DeleteButton";

type Subscriber = {
  id: string;
  created_at: string;
  full_name: string;
  email: string;
  interest: string;
};

const interestLabels: Record<string, string> = {
  tourist: "Reservar experiencias",
  guide: "Ser guía",
  business: "Buscar creadores",
  creator: "Crear contenido",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("es-SV", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/El_Salvador",
  });
}

export default async function AdminPage({
  searchParams,
}: PageProps<"/admin">) {
  const supabase = await requireAdmin();
  const { estado } = await searchParams;

  const [{ data: reservations, error }, { data: subscribers }] = await Promise.all([
    supabase
      .from("reservations")
      .select(BOOKING_SELECT)
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<Booking[]>(),
    supabase
      .from("subscribers")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<Subscriber[]>(),
  ]);

  if (error) throw new Error(`Could not load reservations: ${error.message}`);

  return (
    <AdminShell current="/admin">
      {estado === "clave" && (
        <p
          role="status"
          className="mb-8 rounded-xl bg-verde/10 px-4 py-3 font-semibold text-verde"
        >
          Tu contraseña cambió. En los otros aparatos hay que ingresar de nuevo.
        </p>
      )}
      <section className="mb-12">
        <h2 className="mb-4 font-heading text-lg font-bold text-bosque">
          Reservas ({reservations.length})
        </h2>
        {reservations.length > 0 ? (
          <ul className="space-y-3">
            {reservations.map((booking) => (
              <BookingCard key={booking.id} booking={booking} />
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-bosque/10 bg-white p-8 text-center text-bosque/60">
            Todavía no hay reservas.
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-4 font-heading text-lg font-bold text-bosque">
          Suscriptores ({subscribers?.length ?? 0})
        </h2>
        <div className="overflow-x-auto rounded-xl border border-bosque/10 bg-white">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-bosque/5 text-xs text-bosque/60 uppercase">
              <tr>
                <th className="px-4 py-3">Recibida</th>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Correo</th>
                <th className="px-4 py-3">Interés</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {subscribers && subscribers.length > 0 ? (
                subscribers.map((s) => (
                  <tr key={s.id} className="border-t border-bosque/5">
                    <td className="px-4 py-3 whitespace-nowrap text-bosque/70">
                      {formatDate(s.created_at)}
                    </td>
                    <td className="px-4 py-3 text-bosque">{s.full_name || "—"}</td>
                    <td className="px-4 py-3 text-bosque/70">{s.email}</td>
                    <td className="px-4 py-3 text-bosque/70">
                      {interestLabels[s.interest] ?? s.interest}
                    </td>
                    <td className="px-4 py-3">
                      <form action={deleteSubscriber}>
                        <input type="hidden" name="id" value={s.id} />
                        <DeleteButton />
                      </form>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-bosque/50"
                  >
                    Todavía no hay suscriptores.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AdminShell>
  );
}
