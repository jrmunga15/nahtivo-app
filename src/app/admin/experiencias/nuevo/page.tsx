import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import EditorHeader from "@/components/admin/EditorHeader";
import ExperienceForm from "@/components/admin/ExperienceForm";
import { requireAdmin } from "@/lib/admin";

export default async function NewExperiencePage() {
  const supabase = await requireAdmin();
  const { data: guides } = await supabase
    .from("guides")
    .select("id, name")
    .order("name")
    .returns<{ id: string; name: string }[]>();

  return (
    <AdminShell current="/admin/experiencias">
      <div className="mx-auto max-w-2xl">
        <EditorHeader
          title="Agregar experiencia"
          backHref="/admin/experiencias"
          backLabel="Experiencias"
        />
        {guides?.length ? (
          <ExperienceForm guides={guides} />
        ) : (
          <p className="rounded-xl border border-bosque/10 bg-white p-8 text-center text-bosque/70">
            Cada experiencia necesita un guía.{" "}
            <Link
              href="/admin/guias/nuevo"
              className="font-semibold text-rios hover:underline"
            >
              Agregá uno primero
            </Link>
            .
          </p>
        )}
      </div>
    </AdminShell>
  );
}
