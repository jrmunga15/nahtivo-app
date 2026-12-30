// A paper ticket: what you choose on top, what you pay under the perforation.
// The notches take the color behind the ticket.
export default function Ticket({
  children,
  stub,
  tag,
  on = "crema",
}: {
  children: React.ReactNode;
  stub?: React.ReactNode;
  // A dark strip on top, for something the traveler still has to do.
  tag?: string;
  on?: "crema" | "sol";
}) {
  const notch = `absolute top-[-16px] h-7 w-7 rounded-full border-4 border-bosque ${
    on === "sol" ? "bg-sol" : "bg-crema"
  }`;
  return (
    <div className="rounded-2xl border-4 border-bosque bg-white">
      {tag && (
        <p className="rounded-t-[11px] bg-bosque px-5 py-3.5 font-display text-xl text-white sm:px-7">
          {tag}
        </p>
      )}
      <div className="p-5 sm:p-7">{children}</div>
      {stub && (
        <div className="relative border-t-4 border-dashed border-bosque p-5 sm:p-7">
          <span
            aria-hidden
            className={`${notch} left-[-18px] [clip-path:inset(0_0_0_14px)]`}
          />
          <span
            aria-hidden
            className={`${notch} right-[-18px] [clip-path:inset(0_14px_0_0)]`}
          />
          {stub}
        </div>
      )}
    </div>
  );
}
