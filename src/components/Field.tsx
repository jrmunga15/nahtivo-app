type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  multiline?: boolean;
  // On a green or blue block, where red text alone would be hard to read.
  onDark?: boolean;
  // A button inside the field, such as "Show" for a password.
  trailing?: React.ReactNode;
} & React.InputHTMLAttributes<HTMLInputElement> &
  Pick<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "rows">;

// A form field with its label, hint and error tied together, so screen
// readers announce all three. See "Forms" in docs/design.md.
export default function Field({
  id,
  label,
  hint,
  error,
  multiline = false,
  onDark = false,
  trailing,
  ...input
}: FieldProps) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`]
    .filter(Boolean)
    .join(" ");
  const props = {
    ...input,
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
    className: `min-h-12 w-full rounded-lg border-2 bg-white px-3 py-2 text-lg text-bosque placeholder:text-bosque/75 focus:border-verde focus:outline-none focus:ring-2 focus:ring-verde ${
      error ? "border-red-700" : "border-bosque/65"
    } ${trailing ? "pr-28" : ""}`,
  };

  return (
    <div>
      <label className="mb-1.5 block text-lg font-bold" htmlFor={id}>
        {label}
      </label>
      {multiline ? (
        <textarea
          {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
        />
      ) : trailing ? (
        <div className="relative">
          <input {...props} />
          {trailing}
        </div>
      ) : (
        <input {...props} />
      )}
      {error && (
        <FieldError id={`${id}-error`} onDark={onDark}>
          {error}
        </FieldError>
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-[17px] text-bosque/80">
          {hint}
        </p>
      )}
    </div>
  );
}

export function FieldError({
  id,
  onDark = false,
  children,
}: {
  id: string;
  onDark?: boolean;
  children: React.ReactNode;
}) {
  return (
    <p
      id={id}
      className={`mt-1.5 text-lg font-bold text-red-700 ${
        onDark ? "rounded-lg bg-white px-3 py-2" : ""
      }`}
    >
      {children}
    </p>
  );
}
