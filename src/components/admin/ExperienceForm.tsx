import { saveExperience } from "@/app/admin/catalog-actions";
import { categories, towns } from "@/data/catalog";
import type { ExperienceRow } from "@/lib/catalog";
import CatalogForm, {
  FormSection,
  SelectField,
  TextArea,
  TextField,
} from "./CatalogForm";

export default function ExperienceForm({
  experience,
  guides,
}: {
  experience?: ExperienceRow;
  guides: { id: string; name: string }[];
}) {
  return (
    <CatalogForm
      action={saveExperience}
      id={experience?.id}
      status={experience?.status ?? "draft"}
      photoFolder="experiencias"
      photoUrl={experience?.photo_url ?? null}
    >
      <FormSection title="Lo básico">
        <TextField
          name="title_es"
          label="Título"
          hint="Que diga qué van a hacer y dónde."
          defaultValue={experience?.title_es}
        />
        <SelectField
          name="guide_id"
          label="¿Quién la guía?"
          defaultValue={experience?.guide_id}
          options={guides.map((g) => ({ value: g.id, label: g.name }))}
        />
        <SelectField
          name="town_slug"
          label="¿Dónde es?"
          defaultValue={experience?.town_slug}
          options={towns.map((t) => ({ value: t.slug, label: t.name }))}
        />
        <SelectField
          name="category_slug"
          label="Tipo de experiencia"
          defaultValue={experience?.category_slug}
          options={categories.map((c) => ({
            value: c.slug,
            label: `${c.emoji} ${c.name.es}`,
          }))}
        />
      </FormSection>

      <FormSection title="Precio y grupo">
        <TextField
          name="price_usd"
          label="Precio por persona (US$)"
          inputMode="decimal"
          defaultValue={experience?.price_usd}
        />
        <TextField
          name="duration_hours"
          label="Duración en horas"
          hint="Ejemplo: 3.5"
          inputMode="decimal"
          defaultValue={experience?.duration_hours}
        />
        <TextField
          name="group_size_max"
          label="Máximo de personas"
          inputMode="numeric"
          defaultValue={experience?.group_size_max}
        />
        <SelectField
          name="difficulty"
          label="Dificultad"
          defaultValue={experience?.difficulty ?? "easy"}
          options={[
            { value: "easy", label: "Fácil" },
            { value: "moderate", label: "Moderada" },
            { value: "challenging", label: "Exigente" },
          ]}
        />
      </FormSection>

      <FormSection title="Qué va a vivir el viajero">
        <TextArea
          name="short_description_es"
          label="Resumen"
          hint="Una frase. Se ve en la lista de experiencias."
          rows={2}
          defaultValue={experience?.short_description_es}
        />
        <TextArea
          name="description_es"
          label="Descripción"
          rows={6}
          defaultValue={experience?.description_es}
        />
        <TextArea
          name="highlights_es"
          label="Paso a paso (opcional)"
          hint="Un paso por línea, en orden. Si querés, empezá con la hora: 7:30 Entramos al cafetal. Si tenés salidas a distintas horas, dejalos sin hora."
          defaultValue={experience?.highlights_es.join("\n")}
        />
        <TextArea
          name="includes_es"
          label="Qué incluye (opcional)"
          hint="Una cosa por línea."
          defaultValue={experience?.includes_es.join("\n")}
        />
        <TextArea
          name="meeting_point_es"
          label="Punto de encuentro"
          rows={2}
          defaultValue={experience?.meeting_point_es}
        />
      </FormSection>

      <FormSection
        title="Versión en inglés (opcional)"
        description="Lo que dejés vacío se muestra en español en la página en inglés."
      >
        <TextField
          name="title_en"
          label="Título, en inglés"
          defaultValue={experience?.title_en}
        />
        <TextArea
          name="short_description_en"
          label="Resumen, en inglés"
          rows={2}
          defaultValue={experience?.short_description_en}
        />
        <TextArea
          name="description_en"
          label="Descripción, en inglés"
          rows={6}
          defaultValue={experience?.description_en}
        />
        <TextArea
          name="highlights_en"
          label="Paso a paso, en inglés"
          defaultValue={experience?.highlights_en.join("\n")}
        />
        <TextArea
          name="includes_en"
          label="Qué incluye, en inglés"
          defaultValue={experience?.includes_en.join("\n")}
        />
        <TextArea
          name="meeting_point_en"
          label="Punto de encuentro, en inglés"
          rows={2}
          defaultValue={experience?.meeting_point_en}
        />
      </FormSection>
    </CatalogForm>
  );
}
