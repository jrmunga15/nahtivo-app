import Image from "next/image";
import Link from "next/link";

export type CatalogItem = {
  id: string;
  title: string;
  detail: string;
  photoUrl: string | null;
  status: "draft" | "published";
  warning?: string;
};

export default function CatalogList({
  title,
  basePath,
  newLabel,
  emptyText,
  items,
}: {
  title: string;
  basePath: string;
  newLabel: string;
  emptyText: string;
  items: CatalogItem[];
}) {
  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-bold text-bosque">{title}</h1>
        <Link
          href={`${basePath}/nuevo`}
          className="shrink-0 rounded-full bg-verde px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          {newLabel}
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl border border-bosque/10 bg-white p-8 text-center text-bosque/60">
          {emptyText}
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={`${basePath}/${item.id}`}
                className="flex items-center gap-4 rounded-xl border border-bosque/10 bg-white p-3 hover:border-verde"
              >
                <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-bosque/10">
                  {item.photoUrl && (
                    <Image
                      src={item.photoUrl}
                      alt=""
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-bosque">
                    {item.title}
                  </span>
                  <span className="block text-sm text-bosque/60">
                    {item.detail}
                  </span>
                  {item.warning && (
                    <span className="block text-sm font-medium text-tronco">
                      {item.warning}
                    </span>
                  )}
                </span>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                    item.status === "published"
                      ? "bg-verde/10 text-verde"
                      : "bg-bosque/10 text-bosque/60"
                  }`}
                >
                  {item.status === "published" ? "Publicado" : "Borrador"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
