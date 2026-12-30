"use client";

import Image from "next/image";
import { useState, type ChangeEvent } from "react";
import { createBrowserClient } from "@supabase/ssr";

const MAX_SIDE = 1600;

// Phone photos weigh several MB: shrink them before uploading. Redrawing the
// photo also drops hidden data such as the GPS location.
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("toBlob failed"))),
      "image/jpeg",
      0.85,
    ),
  );
}

export default function PhotoField({
  folder,
  initialUrl,
  error,
  onBusyChange,
}: {
  folder: "guias" | "experiencias";
  initialUrl: string | null;
  error?: string;
  onBusyChange: (busy: boolean) => void;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    setUploadError(null);
    setBusy(true);
    onBusyChange(true);
    try {
      const photo = await shrink(file);
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      );
      const path = `${folder}/${crypto.randomUUID()}.jpg`;
      const bucket = supabase.storage.from("photos");
      const { error } = await bucket.upload(path, photo, {
        contentType: "image/jpeg",
        cacheControl: "31536000",
      });
      if (error) throw error;
      setUrl(bucket.getPublicUrl(path).data.publicUrl);
    } catch (error) {
      console.error("Photo upload failed", error);
      setUploadError("No se pudo subir la foto. Probá con otra (JPG o PNG).");
    } finally {
      input.value = "";
      setBusy(false);
      onBusyChange(false);
    }
  };

  const message = uploadError ?? error;

  return (
    <div>
      <p className="mb-1 text-sm font-semibold text-bosque">Foto</p>
      <input type="hidden" name="photo_url" value={url ?? ""} />
      <div className="flex items-center gap-4">
        <span className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-bosque/10">
          {url && (
            <Image
              src={url}
              alt="Foto actual"
              fill
              sizes="112px"
              className="object-cover"
            />
          )}
        </span>
        <label className="cursor-pointer rounded-full border border-bosque/20 px-4 py-2 text-sm font-semibold text-bosque focus-within:ring-2 focus-within:ring-verde hover:bg-bosque/5">
          {busy ? "Subiendo..." : url ? "Cambiar foto" : "Subir foto"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleChange}
            disabled={busy}
            className="sr-only"
          />
        </label>
      </div>
      {message && (
        <p className="mt-1 text-sm font-medium text-red-600">{message}</p>
      )}
    </div>
  );
}
