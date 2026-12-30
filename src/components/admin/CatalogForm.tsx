"use client";

import {
  createContext,
  startTransition,
  useActionState,
  useContext,
  useState,
  type FormEvent,
} from "react";
import type { FormState } from "@/app/admin/catalog-actions";
import PhotoField from "./PhotoField";

const ErrorsContext = createContext<Record<string, string>>({});

const inputClass =
  "w-full rounded-lg border border-bosque/20 bg-white px-3 py-2.5 text-base text-bosque focus:border-verde focus:ring-1 focus:ring-verde focus:outline-none";

type FieldProps = {
  name: string;
  label: string;
  hint?: string;
  defaultValue?: string | number | null;
};

function FieldShell({
  name,
  label,
  hint,
  children,
}: FieldProps & { children: React.ReactNode }) {
  const error = useContext(ErrorsContext)[name];
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-1 block text-sm font-semibold text-bosque"
      >
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-bosque/60">{hint}</p>}
      {error && (
        <p className="mt-1 text-sm font-medium text-red-600">{error}</p>
      )}
    </div>
  );
}

export function TextField({
  inputMode,
  ...props
}: FieldProps & { inputMode?: "decimal" | "numeric" | "tel" }) {
  return (
    <FieldShell {...props}>
      <input
        id={props.name}
        name={props.name}
        type="text"
        inputMode={inputMode}
        defaultValue={props.defaultValue ?? ""}
        className={inputClass}
      />
    </FieldShell>
  );
}

export function TextArea({
  rows = 4,
  ...props
}: FieldProps & { rows?: number }) {
  return (
    <FieldShell {...props}>
      <textarea
        id={props.name}
        name={props.name}
        rows={rows}
        defaultValue={props.defaultValue ?? ""}
        className={inputClass}
      />
    </FieldShell>
  );
}

export function SelectField({
  options,
  ...props
}: FieldProps & { options: { value: string; label: string }[] }) {
  return (
    <FieldShell {...props}>
      <select
        id={props.name}
        name={props.name}
        defaultValue={props.defaultValue ?? ""}
        className={inputClass}
      >
        <option value="">Elegí una opción</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-bosque/10 bg-white p-5 sm:p-6">
      <h2 className="font-heading text-lg font-bold text-bosque">{title}</h2>
      {description && (
        <p className="mt-1 text-sm text-bosque/60">{description}</p>
      )}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export default function CatalogForm({
  action,
  id,
  status,
  photoFolder,
  photoUrl,
  children,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  id?: string;
  status: "draft" | "published";
  photoFolder: "guias" | "experiencias";
  photoUrl: string | null;
  children: React.ReactNode;
}) {
  const [state, submit, pending] = useActionState(action, { errors: {} });
  const [uploading, setUploading] = useState(false);
  const hasErrors = Object.keys(state.errors).length > 0;

  // Submitting by hand instead of <form action>: React clears the fields after
  // an action, which would lose what was typed whenever there is an error.
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { submitter } = event.nativeEvent as SubmitEvent;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => submit(formData));
  };

  const disabled = pending || uploading;
  const primary =
    "rounded-full bg-verde px-6 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60";
  const secondary =
    "rounded-full border border-bosque/20 bg-white px-6 py-3 text-sm font-semibold text-bosque hover:bg-bosque/5 disabled:opacity-60";

  return (
    <ErrorsContext value={state.errors}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {id && <input type="hidden" name="id" value={id} />}
        <FormSection title="Foto principal">
          <PhotoField
            folder={photoFolder}
            initialUrl={photoUrl}
            error={state.errors.photo_url}
            onBusyChange={setUploading}
          />
        </FormSection>

        {children}

        <div className="sticky bottom-0 -mx-4 border-t border-bosque/10 bg-[#F4FAF7] px-4 py-4 sm:mx-0 sm:px-0">
          {hasErrors && !pending && (
            <p role="alert" className="mb-3 text-sm font-medium text-red-600">
              {state.errors.form ??
                "No se guardó todavía: revisá los campos marcados en rojo."}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            {status === "published" ? (
              <>
                <button
                  name="status"
                  value="published"
                  disabled={disabled}
                  className={primary}
                >
                  {pending ? "Guardando..." : "Guardar cambios"}
                </button>
                <button
                  name="status"
                  value="draft"
                  disabled={disabled}
                  className={secondary}
                >
                  Ocultar del sitio
                </button>
              </>
            ) : (
              <>
                {/* First in the form, so pressing Enter saves a draft. */}
                <button
                  name="status"
                  value="draft"
                  disabled={disabled}
                  className={secondary}
                >
                  {pending ? "Guardando..." : "Guardar borrador"}
                </button>
                <button
                  name="status"
                  value="published"
                  disabled={disabled}
                  className={primary}
                >
                  Publicar
                </button>
              </>
            )}
          </div>
        </div>
      </form>
    </ErrorsContext>
  );
}
