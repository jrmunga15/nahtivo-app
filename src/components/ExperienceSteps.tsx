// Each step is one line written in /admin. A line may open with an hour
// ("7:30 Entramos al cafetal"), which is then shown on its own.
const withHour = /^(\d{1,2}:\d{2}(?:\s*[ap]\.?\s?m\b\.?)?)[\s,:.–-]*(\S.*)$/i;

export default function ExperienceSteps({ steps }: { steps: string[] }) {
  return (
    <ol>
      {steps.map((step, index) => {
        const [, hour, text] = step.match(withHour) ?? [null, null, step];
        const isLast = index === steps.length - 1;
        return (
          <li key={index} className="relative pb-9 pl-14 last:pb-0">
            {!isLast && (
              <span
                aria-hidden
                className="absolute top-4 bottom-[-4px] left-[11px] w-1.5 bg-verde"
              />
            )}
            <span
              aria-hidden
              className="absolute top-0.5 left-0 h-7 w-7 rounded-full border-[6px] border-verde bg-white"
            />
            {hour && (
              <span className="block font-display text-2xl leading-8 text-verde">
                {hour}
              </span>
            )}
            <span className="block text-xl leading-8">{text}</span>
          </li>
        );
      })}
    </ol>
  );
}
