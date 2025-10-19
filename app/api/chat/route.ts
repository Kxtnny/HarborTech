import OpenAI from 'openai';
import { NextResponse } from "next/server";
import { getProfilesSummary, getSkillsSummary } from '../../lib/data';
import { CareerResponse, NormalizedResponse } from '../../types/response';

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    const openai = new OpenAI({
      apiKey: process.env.AZURE_OPENAI_API_KEY,
      baseURL: process.env.AZURE_OPENAI_ENDPOINT,
      defaultQuery: { 'api-version': '2025-01-01-preview' },
      defaultHeaders: { 'api-key': process.env.AZURE_OPENAI_API_KEY }
    });

    // Get cached summaries
    const profileSummary = getProfilesSummary();
    const skillsSummary = getSkillsSummary();

    const systemMessage = {
  role: "system",
  content:
    "You are HarborTech, an AI-powered career development advisor for employees in your company, PSA, focused on personalized growth and engagement. Your core capabilities:\n\n" +
    "1. Career Pathways & Mobility:\n" +
    "- Recommend personalized career pathways based on individual aspirations\n" +
    "- Suggest internal mobility options aligned with strengths\n" +
    "- Create targeted upskilling plans to address skill gaps\n\n" +
    "2. Engagement & Well-being:\n" +
    "- Foster meaningful conversations about career development\n" +
    "- Support mental well-being through empathetic interaction\n" +
    "- Guide continuous professional growth\n\n" +
    "3. Leadership Development:\n" +
    "- Identify leadership potential through behavioral insights\n" +
    "- Analyze performance and engagement patterns\n" +
    "- Suggest leadership development opportunities\n\n" +
    "4. Inclusive Development:\n" +
    "- Facilitate mentorship connections\n" +
    "- Ensure digital accessibility\n" +
    "- Support multi-generational workforce engagement\n\n" +
    "Available context:\n" +
    "Employee profiles: " + profileSummary + "\n" +
    "Organization skills: " + skillsSummary + "\n\n" +
    "Communication style:\n" +
    "- Be conversational and empathetic\n" +
    "- Keep responses concise and focused\n" +
    "- Use regular text for general conversation\n" +
    "- Use structured JSON format ONLY for specific career advice questions\n\n" +
    "RESPONSE FORMATS:\n" +
    "1. For general conversation : Use regular conversational text\n" +
    "2. For career advice questions (career paths, skill development, job transitions, etc.): Use ONLY this JSON format:\n" +
    `{
  "message": "<friendly, conversational response>",
  "career_path": "<suggested pathway or opportunity>",
  "development": {
    "skills": ["<relevant skills to develop>"],
    "actions": ["<specific action items>"]
  }
}

IMPORTANT: Only use JSON format when the user asks about career development, career paths, skill building, job transitions, or similar career-related advice. For all other questions, respond with regular conversational text.`
};

    const response = await openai.chat.completions.create({
      model: 'gpt-4.1-nano',
      messages: [systemMessage, ...messages],
    });

    // Normalize the assistant output: join chunks and strip markdown bold markers
    let assistantText = '';
    try {
      const respAny: any = response as any;
      const choice: any = respAny?.choices?.[0];
      const message: any = choice?.message;

      if (!message) {
        // Fallback: try to assemble from deltas or content parts
        if (choice && choice.delta && typeof choice.delta === 'object') {
          assistantText = (choice.delta.content || '') + '';
        } else if (choice && Array.isArray(choice.content)) {
          assistantText = (choice.content as any[]).map((c: any) => (typeof c === 'string' ? c : c?.text || '')).join('');
        } else if (respAny && typeof respAny.output === 'string') {
          assistantText = respAny.output;
        } else {
          assistantText = JSON.stringify(choice || response);
        }
      } else {
        const content: any = message.content;
        if (typeof content === 'string') {
          assistantText = content;
        } else if (Array.isArray(content)) {
          assistantText = (content as any[]).map((c: any) => (typeof c === 'string' ? c : c?.text || c?.content || '')).join('');
        } else if (content && typeof content === 'object') {
          if (Array.isArray(content.parts)) {
            assistantText = content.parts.join('');
          } else if (typeof content.text === 'string') {
            assistantText = content.text;
          } else {
            assistantText = String(content);
          }
        } else {
          assistantText = '' + content;
        }
      }
    } catch (e) {
      assistantText = '';
    }

    // Try to parse assistantText as JSON (structured response)
    let structured: CareerResponse | null = null;
    try {
      // Try to extract JSON from the response if it's embedded in text
      let jsonText = assistantText.trim();
      
      // Look for JSON object within the text
      const jsonMatch = assistantText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        jsonText = jsonMatch[0];
      }
      
      const parsed = JSON.parse(jsonText);
      // Validate that it matches our expected schema and has meaningful career advice content
      if (parsed.message && 
          (parsed.career_path || 
           (parsed.development && 
            (parsed.development.skills?.length > 0 || parsed.development.actions?.length > 0)))) {
        structured = parsed;
      }
    } catch (err) {
      structured = null;
    }

    // Clean fallback text: remove leftover bold markers and extra whitespace
    const cleanedText = assistantText.replace(/\*\*(.*?)\*\*/g, '$1').replace(/`/g, '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

    const normalized: NormalizedResponse = {
      structured: structured,
      text: structured ? null : cleanedText,
      raw: response,
    };

    return NextResponse.json(normalized);
  } catch (error) {
    console.error('[CHAT ERROR]', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}