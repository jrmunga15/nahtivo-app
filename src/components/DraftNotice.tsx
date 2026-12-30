// Only admins can open a draft, so this is in Spanish like the rest of /admin.
export default function DraftNotice() {
  return (
    <p className="bg-white px-5 py-3 text-center font-bold text-bosque">
      Vista previa: esta página todavía no es pública. Solo vos la podés ver.
    </p>
  );
}
