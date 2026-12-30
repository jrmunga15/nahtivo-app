// Only admins can open a draft, so this is in Spanish like the rest of /admin.
export default function DraftNotice() {
  return (
    <p className="mb-4 rounded-xl border-2 border-sol bg-sol/10 px-4 py-3 text-sm font-semibold text-bosque">
      Vista previa: esta página todavía no es pública. Solo vos la podés ver.
    </p>
  );
}
