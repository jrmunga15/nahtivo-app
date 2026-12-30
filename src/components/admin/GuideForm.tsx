import { saveGuide } from "@/app/admin/catalog-actions";
import { towns } from "@/data/catalog";
import type { GuideRow } from "@/lib/catalog";
import CatalogForm, {
  FormSection,
  SelectField,
  TextArea,
  TextField,
} from "./CatalogForm";

const languageOptions = ["Español", "English", "Français", "Deutsch", "Náhuat"];

export default function GuideForm({
  guide,
  contact,
}: {
  guide?: GuideRow;
  contact?: { phone: string | null; notes: string | null } | null;
}) {
  return (
    <CatalogForm
      action={saveGuide}
      id={guide?.id}
      status={guide?.status ?? "draft"}
      photoFolder="guias"
      photoUrl={guide?.photo_url ?? null}
    >
      <FormSection title="Sobre la persona">
        <TextField name="name" label="Nombre" defaultValue={guide?.name} />
        <SelectField
          name="town_slug"
          label="¿De qué lugar es?"
          defaultValue={guide?.town_slug}
          options={towns.map((t) => ({ value: t.slug, label: t.name }))}
        />
        <TextArea
          name="bio_es"
          label="Su historia"
          hint="En primera persona, como si le hablara al viajero."
          rows={6}
          defaultValue={guide?.bio_es}
        />
        <TextArea
          name="specialties_es"
          label="¿De qué sabe más? (opcional)"
          hint="Una por línea. Ejemplo: Aves del bosque"
          rows={3}
          defaultValue={guide?.specialties_es.join("\n")}
        />
        <TextField
          name="years_experience"
          label="Años guiando (opcional)"
          inputMode="numeric"
          defaultValue={guide?.years_experience}
        />
        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-bosque">
            Idiomas que habla
          </legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {languageOptions.map((language) => (
              <label
                key={language}
                className="flex items-center gap-2 py-1 text-bosque"
              >
                <input
                  type="checkbox"
                  name="languages"
                  value={language}
                  defaultChecked={
                    guide
                      ? guide.languages.includes(language)
                      : language === "Español"
                  }
                  className="h-5 w-5 accent-verde"
                />
                {language}
              </label>
            ))}
          </div>
        </fieldset>
      </FormSection>

      <FormSection
        title="Solo para el equipo"
        description="Esto nunca se muestra en el sitio."
      >
        <TextField
          name="phone"
          label="Teléfono o WhatsApp"
          inputMode="tel"
          defaultValue={contact?.phone}
        />
        <TextArea
          name="notes"
          label="Notas"
          hint="Lo que hablaron: cuánto quiere ganar, qué días puede, qué falta."
          rows={3}
          defaultValue={contact?.notes}
        />
      </FormSection>

      <FormSection
        title="Versión en inglés (opcional)"
        description="Si la dejás vacía, la página en inglés muestra el texto en español."
      >
        <TextArea
          name="bio_en"
          label="Su historia, en inglés"
          rows={6}
          defaultValue={guide?.bio_en}
        />
        <TextArea
          name="specialties_en"
          label="Especialidades, en inglés"
          hint="Una por línea."
          rows={3}
          defaultValue={guide?.specialties_en.join("\n")}
        />
      </FormSection>
    </CatalogForm>
  );
}
