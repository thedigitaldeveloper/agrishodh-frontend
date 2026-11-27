/**
 * Structured programme guide content types stored on Strapi `program.programme_content`.
 */
export interface ProgrammeSource {
  id: string;
  url: string;
  title: string;
  kind?: string;
  access?: string;
  checked_on?: string;
  notes?: string | null;
}

export interface ProgrammeContent {
  slug: string;
  name: string;
  short_name?: string;
  level: string;
  discipline?: string;
  duration?: string | null;
  duration_note?: string | null;
  mode?: string | null;
  regulator?: string | null;
  hero?: { eyebrow?: string; summary?: string };
  overview?: {
    heading?: string;
    paragraphs?: string[];
    highlights?: { label: string; value: string }[];
  };
  who_should_apply?: string[];
  curriculum?: {
    heading?: string;
    intro?: string;
    structure?: { stage: string; focus?: string; courses?: string[] }[];
    specialisations?: string[];
    practical_learning?: { name: string; description: string }[];
  };
  eligibility?: { points?: string[] };
  admission?: {
    routes?: { name: string; description: string }[];
    exams?: { name: string; conducting_body?: string | null; url?: string | null; note?: string | null }[];
    steps?: { title: string; text: string }[];
    documents?: string[];
  };
  fees?: {
    summary?: string;
    observed_examples?: {
      institution: string;
      amount_inr: number | null;
      period?: string | null;
      academic_year?: string | null;
    }[];
    verification?: string;
  };
  careers?: {
    heading?: string;
    intro?: string;
    roles?: { title: string; description: string }[];
    sectors?: string[];
    public_sector_routes?: string[];
    higher_study?: string[];
  };
  skills?: string[];
  faqs?: { question: string; answer: string }[];
  seo?: { title?: string; description?: string; keywords?: string[] };
  related?: string[];
  sources?: ProgrammeSource[];
  editorial_status?: string;
}

export interface ProgrammeUniversity {
  slug: string;
  name: string;
  city: string;
  state: string;
  logo: string | null;
  summary: string | null;
}
