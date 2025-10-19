import { CareerResponse } from './types/response';

export type Message = {
  role: 'user' | 'assistant';
  content: string;
  structuredData?: CareerResponse | null;
};