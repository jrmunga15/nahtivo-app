import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteExperience } from "@/app/admin/catalog-actions";
import AdminShell from "@/components/admin/AdminShell";
import DeleteButton from "@/components/admin/DeleteButton";
import EditorHeader from "@/components/admin/EditorHeader";
import ExperienceForm from "@/components/admin/ExperienceForm";
import { requireAdmin } from "@/lib/admin";
import type { ExperienceRow } from "@/lib/catalog";

export default async function EditExperiencePage({
  params,
  searchParams,
}: PageProps<"/admin/experiencias/[id]">) {
  const { id } = await params;
  const supabase = await requireAdmin();
  const [{ data: experience }, { data: guides }] = await Promise.all([
    supabase
      .from("experiences")
      .select("*")
      .eq("id", id)
      .maybeSingle<ExperienceRow>(),
    supabase
      .from("guides")
      .select("id, name")
      .order("name")
      .returns<{ id: string; name: string }[]>(),
  ]);
  if (!experience) notFound();

  return (
    <AdminShell current="/admin/experiencias">
      <div className="mx-auto max-w-2xl">
        <EditorHeader
          title={experience.title_es}
          backHref="/admin/experiencias"
          backLabel="Experiencias"
          previewHref={`/es/experiencias/${experience.slug}`}
          search={await searchParams}
        />
        <Link
          href={`/admin/experiencias/${experience.id}/fechas`}
          className="mb-5 flex items-center justify-between rounded-2xl border border-verde bg-white p-5 font-semibold text-verde hover:bg-verde/5"
        >
          Fechas y lugares
          <span aria-hidden>→</span>
        </Link>
        <ExperienceForm experience={experience} guides={guides ?? []} />
        <form action={deleteExperience} className="mt-6 text-right">
          <input type="hidden" name="id" value={experience.id} />
          <DeleteButton />
        </form>
      </div>
    </AdminShell>
  );
}
