import AdminShell from "@/components/admin/AdminShell";
import CatalogList from "@/components/admin/CatalogList";
import { getTownName } from "@/data/catalog";
import { requireAdmin } from "@/lib/admin";
import type { GuideRow } from "@/lib/catalog";

export default async function GuidesPage() {
  const supabase = await requireAdmin();
  const { data, error } = await supabase
    .from("guides")
    .select("*, experiences(count)")
    .order("created_at", { ascending: false })
    .returns<(GuideRow & { experiences: { count: number }[] })[]>();
  if (error) throw new Error(`Could not load guides: ${error.message}`);

  return (
    <AdminShell current="/admin/guias">
      <CatalogList
        title="Guías"
        basePath="/admin/guias"
        newLabel="Agregar guía"
        emptyText="Todavía no hay guías. Agregá a la primera persona, aunque no tengás todos sus datos."
        items={data.map((guide) => {
          const count = guide.experiences[0]?.count ?? 0;
          return {
            id: guide.id,
            title: guide.name,
            detail: `${getTownName(guide.town_slug)} · ${count} ${count === 1 ? "experiencia" : "experiencias"}`,
            photoUrl: guide.photo_url,
            status: guide.status,
          };
        })}
      />
    </AdminShell>
  );
}
