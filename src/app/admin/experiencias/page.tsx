import AdminShell from "@/components/admin/AdminShell";
import CatalogList from "@/components/admin/CatalogList";
import { getTownName } from "@/data/catalog";
import { requireAdmin } from "@/lib/admin";
import { formatUSD } from "@/lib/money";
import type { ExperienceRow, Status } from "@/lib/catalog";

export default async function ExperiencesPage() {
  const supabase = await requireAdmin();
  const { data, error } = await supabase
    .from("experiences")
    .select("*, guide:guides(name, status)")
    .order("created_at", { ascending: false })
    .returns<(ExperienceRow & { guide: { name: string; status: Status } })[]>();
  if (error) throw new Error(`Could not load experiences: ${error.message}`);

  return (
    <AdminShell current="/admin/experiencias">
      <CatalogList
        title="Experiencias"
        basePath="/admin/experiencias"
        newLabel="Agregar experiencia"
        emptyText="Todavía no hay experiencias. Primero agregá a un guía y después su experiencia."
        items={data.map((experience) => ({
          id: experience.id,
          title: experience.title_es,
          detail: [
            experience.guide.name,
            getTownName(experience.town_slug),
            experience.price_usd && formatUSD(experience.price_usd),
          ]
            .filter(Boolean)
            .join(" · "),
          photoUrl: experience.photo_url,
          status: experience.status,
          warning:
            experience.status === "published" &&
            experience.guide.status === "draft"
              ? "No se ve en el sitio: falta publicar a su guía"
              : undefined,
        }))}
      />
    </AdminShell>
  );
}
