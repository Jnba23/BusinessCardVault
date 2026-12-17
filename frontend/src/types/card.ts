export type TemplateEnum =
  | "executive"
  | "tech_modern"
  | "creative_studio"
  | "warm_local";

export type AccentEnum =
  | "slate"
  | "emerald"
  | "indigo"
  | "amber"
  | "rose"
  | "teal";

export interface VisualProfile {
  template: TemplateEnum;
  accent_token: AccentEnum;
  tagline: string;
}

export interface Card {
  id: string;
  full_name: string;
  role: string;
  company: string;
  email: string | null;
  phone: string | null;
  website: string | null;
  location: string | null;
  tags: string[];
  semantic_summary: string;
  raw_input: string | null;
  visual_profile: VisualProfile;
  created_at: string;
}

export interface CardSearchResult extends Card {
  similarity_score: number;
}

export interface CardIngestPayload {
  raw_text?: string;
  image_base64?: string;
  image_mime_type?: string;
}
