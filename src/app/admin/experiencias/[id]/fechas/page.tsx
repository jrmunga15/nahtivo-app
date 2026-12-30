import { notFound } from "next/navigation";
import { updateDeparture } from "@/app/admin/departure-actions";
import AddDeparturesForm from "@/components/admin/AddDeparturesForm";
import AdminShell from "@/components/admin/AdminShell";
import DeleteButton from "@/components/admin/DeleteButton";
import EditorHeader from "@/components/admin/EditorHeader";
import { requireAdmin } from "@/lib/admin";
import { formatDay, formatTime, todayInElSalvador } from "@/lib/dates";
import {
  paymentLabels,
  paymentState,
  type PaymentFields,
} from "@/lib/reservations";

type Booking = PaymentFields & {
  id: string;
  full_name: string;
  phone: string;
  people: number;
};

type Departure = {
  id: string;
  starts_on: string;
  start_time: string;
  capacity: number;
  status: "open" | "closed";
  reservations: Booking[];
};

export default async function DeparturesPage({
  params,
  searchParams,
}: PageProps<"/admin/experiencias/[id]/fechas">) {
  const { id } = await params;
  const supabase = await requireAdmin();
  const { data: experience } = await supabase
    .from("experiences")
    .select("title_es, group_size_max, guide_id, guide:guides(name)")
    .eq("id", id)
    .maybeSingle<{
      title_es: string;
      group_size_max: number | null;
      guide_id: string;
      guide: { name: string };
    }>();
  if (!experience) notFound();

  const today = todayInElSalvador();
  const [{ data: departures, error }, { data: guideDays }] = await Promise.all([
    supabase
      .from("departures")
      .select(
        "id, starts_on, start_time, capacity, status, reservations(id, full_name, phone, people, payment_status, payment_is_real, expires_at)",
      )
      .eq("experience_id", id)
      .gte("starts_on", today)
      .order("starts_on")
      .order("start_time")
      .returns<Departure[]>(),
    supabase
      .from("departures")
      .select("starts_on, experience:experiences!inner(guide_id)")
      .eq("experience.guide_id", experience.guide_id)
      .gte("starts_on", today)
      .returns<{ starts_on: string }[]>(),
  ]);
  if (error) throw new Error(`Could not load departures: ${error.message}`);

  return (
    <AdminShell current="/admin/experiencias">
      <div className="mx-auto max-w-2xl">
        <EditorHeader
          title="Fechas"
          backHref={`/admin/experiencias/${id}`}
          backLabel={experience.title_es}
          search={await searchParams}
        />
        <AddDeparturesForm
          experienceId={id}
          today={today}
          defaultCapacity={experience.group_size_max}
          busyDays={[...new Set(guideDays?.map((d) => d.starts_on))]}
        />

        <h2 className="mt-8 mb-3 font-heading text-lg font-bold text-bosque">
          Próximas fechas con {experience.guide.name}
        </h2>
        {departures.length === 0 ? (
          <p className="rounded-xl border border-bosque/10 bg-white p-8 text-center text-bosque/60">
            Todavía no hay fechas. Sin fechas, nadie puede reservar.
          </p>
        ) : (
          <ul className="space-y-3">
            {departures.map((departure) => (
              <DepartureCard
                key={departure.id}
                departure={departure}
                experienceId={id}
              />
            ))}
          </ul>
        )}
      </div>
    </AdminShell>
  );
}

function DepartureCard({
  departure,
  experienceId,
}: {
  departure: Departure;
  experienceId: string;
}) {
  const { id, capacity, status } = departure;
  const active = departure.reservations.filter(
    (r) => paymentState(r) !== "expired",
  );
  const taken = active.reduce((total, r) => total + r.people, 0);
  const small =
    "rounded-full border border-bosque/20 px-4 py-2 text-sm font-semibold text-bosque hover:bg-bosque/5";

  return (
    <li className="rounded-xl border border-bosque/10 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-bosque first-letter:uppercase">
            {formatDay(departure.starts_on, "es")}
          </p>
          <p className="text-sm text-bosque/60">
            {formatTime(departure.start_time, "es")} · {taken} de {capacity}{" "}
            lugares ocupados
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
            status === "closed"
              ? "bg-bosque/10 text-bosque/60"
              : taken >= capacity
                ? "bg-acento/20 text-tronco"
                : "bg-verde/10 text-verde"
          }`}
        >
          {status === "closed"
            ? "Cerrada"
            : taken >= capacity
              ? "Llena"
              : "Abierta"}
        </span>
      </div>

      {taken > capacity && (
        <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
          Hay más personas que lugares. Hablá con el guía o con los viajeros.
        </p>
      )}

      {active.length > 0 && (
        <ul className="mt-3 divide-y divide-bosque/10 border-t border-bosque/10 text-sm">
          {active.map((r) => (
            <li key={r.id} className="flex justify-between gap-3 py-2">
              <span className="text-bosque">
                {r.full_name} ({r.people})
                <a
                  href={`tel:${r.phone}`}
                  className="block text-rios hover:underline"
                >
                  {r.phone}
                </a>
              </span>
              <span className="shrink-0 text-bosque/60">
                {paymentLabels[paymentState(r)]}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <form action={updateDeparture} className="flex items-center gap-2">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="experience_id" value={experienceId} />
          <label
            htmlFor={`capacity-${id}`}
            className="text-sm font-semibold text-bosque"
          >
            Lugares
          </label>
          <input
            key={capacity}
            id={`capacity-${id}`}
            name="capacity"
            inputMode="numeric"
            defaultValue={capacity}
            className="w-14 rounded-lg border border-bosque/20 px-2 py-2 text-center text-base text-bosque focus:border-verde focus:outline-none"
          />
          <button className={small}>Guardar</button>
        </form>
        <form action={updateDeparture} className="ml-auto">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="experience_id" value={experienceId} />
          <button
            name="intent"
            value={status === "open" ? "closed" : "open"}
            className={small}
          >
            {status === "open" ? "Cerrar" : "Abrir"}
          </button>
        </form>
        {departure.reservations.length === 0 && (
          <form action={updateDeparture}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="experience_id" value={experienceId} />
            <input type="hidden" name="intent" value="delete" />
            <DeleteButton />
          </form>
        )}
      </div>
    </li>
  );
}
