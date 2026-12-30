import Link from "next/link";

const saved: Record<string, string> = {
  draft: "Borrador guardado. Todavía no se ve en el sitio.",
  published: "Guardado y publicado.",
  "sin-contacto":
    "Se guardó, pero no el teléfono ni las notas. Intentá guardar de nuevo.",
};

const failed: Record<string, string> = {
  "tiene-experiencias":
    "No se puede borrar: este guía tiene experiencias. Borralas o pasalas a otro guía primero.",
  "tiene-reservas":
    "No se puede borrar: ya tiene reservas. Podés ocultarla del sitio.",
  "fecha-con-reservas":
    "No se puede borrar: alguien ya intentó reservarla. Cerrala para que nadie más reserve.",
  "no-guardado": "No se pudo guardar. Intentá de nuevo.",
  lugares:
    "No se guardó: los lugares van de 1 al máximo de personas de la experiencia.",
  "no-borrada": "No se pudo borrar. Intentá de nuevo.",
};

export default function EditorHeader({
  title,
  backHref,
  backLabel,
  previewHref,
  search,
}: {
  title: string;
  backHref: string;
  backLabel: string;
  previewHref?: string;
  search?: Record<string, string | string[] | undefined>;
}) {
  const ok = saved[String(search?.guardado)];
  const error = failed[String(search?.error)];

  return (
    <div className="mb-5">
      <Link
        href={backHref}
        className="text-sm font-semibold text-rios hover:underline"
      >
        ← {backLabel}
      </Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-bold text-bosque">{title}</h1>
        {previewHref && (
          <a
            href={previewHref}
            target="_blank"
            className="text-sm font-semibold text-rios hover:underline"
          >
            Ver como viajero ↗
          </a>
        )}
      </div>
      {ok && (
        <p
          role="status"
          className="mt-3 rounded-lg bg-verde/10 px-4 py-3 text-sm font-semibold text-verde"
        >
          {ok}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}
