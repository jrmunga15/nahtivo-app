import Link from "next/link";
import { signOut } from "@/app/admin/actions";
import { homePath } from "@/lib/siteMode";

const sections = [
  { href: "/admin", label: "Reservas" },
  { href: "/admin/guias", label: "Guías" },
  { href: "/admin/experiencias", label: "Experiencias" },
  { href: "/admin/conexiones", label: "Conexiones" },
] as const;

export default function AdminShell({
  current,
  children,
}: {
  current: (typeof sections)[number]["href"];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F4FAF7]">
      <header className="border-b border-bosque/10 bg-white">
        <div className="flex items-center justify-between px-4 py-4 sm:px-6">
          <p className="font-heading text-xl font-bold text-bosque">
            Panel de Nahtivo
          </p>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-full border border-bosque/20 px-4 py-2 text-sm font-semibold text-bosque hover:bg-bosque/5"
            >
              Cerrar sesión
            </button>
          </form>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-1 px-4 sm:px-6">
          {sections.map((section) => (
            <Link
              key={section.href}
              href={section.href}
              aria-current={section.href === current ? "page" : undefined}
              className={`border-b-2 pb-3 text-sm font-semibold ${
                section.href === current
                  ? "border-verde text-verde"
                  : "border-transparent text-bosque/60 hover:text-bosque"
              }`}
            >
              {section.label}
            </Link>
          ))}
          <a
            href={homePath("es")}
            target="_blank"
            className="ml-auto pb-3 text-sm font-semibold text-rios hover:underline"
          >
            Ver el sitio ↗
          </a>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
