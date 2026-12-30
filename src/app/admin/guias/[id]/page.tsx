import { notFound } from "next/navigation";
import { deleteGuide } from "@/app/admin/catalog-actions";
import AdminShell from "@/components/admin/AdminShell";
import DeleteButton from "@/components/admin/DeleteButton";
import EditorHeader from "@/components/admin/EditorHeader";
import GuideForm from "@/components/admin/GuideForm";
import { requireAdmin } from "@/lib/admin";
import type { GuideRow } from "@/lib/catalog";

export default async function EditGuidePage({
  params,
  searchParams,
}: PageProps<"/admin/guias/[id]">) {
  const { id } = await params;
  const supabase = await requireAdmin();
  const [{ data: guide }, { data: contact }] = await Promise.all([
    supabase.from("guides").select("*").eq("id", id).maybeSingle<GuideRow>(),
    supabase
      .from("guide_contacts")
      .select("phone, notes")
      .eq("guide_id", id)
      .maybeSingle<{ phone: string | null; notes: string | null }>(),
  ]);
  if (!guide) notFound();

  return (
    <AdminShell current="/admin/guias">
      <div className="mx-auto max-w-2xl">
        <EditorHeader
          title={guide.name}
          backHref="/admin/guias"
          backLabel="Guías"
          previewHref={`/es/guias/${guide.slug}`}
          search={await searchParams}
        />
        <GuideForm guide={guide} contact={contact} />
        <form action={deleteGuide} className="mt-6 text-right">
          <input type="hidden" name="id" value={guide.id} />
          <DeleteButton />
        </form>
      </div>
    </AdminShell>
  );
}
