import AdminShell from "@/components/admin/AdminShell";
import EditorHeader from "@/components/admin/EditorHeader";
import GuideForm from "@/components/admin/GuideForm";
import { requireAdmin } from "@/lib/admin";

export default async function NewGuidePage() {
  await requireAdmin();
  return (
    <AdminShell current="/admin/guias">
      <div className="mx-auto max-w-2xl">
        <EditorHeader
          title="Agregar guía"
          backHref="/admin/guias"
          backLabel="Guías"
        />
        <GuideForm />
      </div>
    </AdminShell>
  );
}
