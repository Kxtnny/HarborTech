export interface CareerResponse {
  message: string;
  career_path?: string;
  development?: {
    skills: string[];
    actions: string[];
  };
}

export interface NormalizedResponse {
  structured: CareerResponse | null;
  text: string | null;
  raw: any;
}