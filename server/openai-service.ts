import OpenAI from "openai";
import type { GenerateStoryRequest } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function buildPrompt(request: GenerateStoryRequest): string {
  const formatInstructions: Record<string, string> = {
    "Short Story": "Write this as a narrative short story with descriptive prose. Must have a clear beginning, middle, and conclusive ending that resolves the story.",
    "Screenplay": "Write this as a screenplay with scene descriptions, character names, and dialogue in proper screenplay format. Must end with a final scene that provides closure - include FADE OUT or THE END.",
    "Dialogue": "Write this as pure dialogue between characters with minimal stage directions. The conversation must reach a natural conclusion - do not stop mid-conversation.",
    "Character Profile": "Write detailed character profiles including background, personality, motivations, and relationships. Must conclude with a summary or final thoughts about the character's role in the story.",
  };

  const endingInstructions: Record<string, string> = {
    "Short Story": "End with a clear resolution that ties up the main plot threads.",
    "Screenplay": "End with FADE OUT or THE END after the final scene concludes.",
    "Dialogue": "End with a natural conclusion to the conversation - final words that feel like closure.",
    "Character Profile": "End with concluding remarks about the character's significance or future potential.",
  };

  const lengthGuidance = `Write EXACTLY ${request.length} words (±50 words).`;
  const formatGuide = formatInstructions[request.format] || "Write this as a creative narrative.";
  const endingGuide = endingInstructions[request.format] || "End with a satisfying conclusion.";
  const languageInstruction = request.language !== "English" 
    ? `\nIMPORTANT: Write the entire story in ${request.language}.` 
    : "";

  let prompt = `You are a creative writing assistant. Generate a ${request.genre.toLowerCase()} story with a ${request.tone.toLowerCase()} tone.\n\n`;
  prompt += `Author: ${request.authorName}\n`;
  prompt += `${formatGuide}\n`;
  prompt += `${lengthGuidance}${languageInstruction}\n\n`;
  prompt += `Plot: ${request.plot}\n`;
  
  if (request.characters) {
    prompt += `Characters: ${request.characters}\n`;
  }

  prompt += `\nFirst, create a DRAMATIC, POWERFUL, and COMPELLING TITLE that captures the essence and emotional intensity of this story. Make it memorable, evocative, and impactful. Start with "TITLE: " on its own line.`;
  prompt += `\nThen write a blank line, followed by the story content.`;
  prompt += `\nCRITICAL FORMATTING RULES:`;
  prompt += `\n- Do NOT use asterisks (*) for emphasis. Use regular text only.`;
  prompt += `\n- Write in plain, clean prose without markdown or special formatting.`;
  prompt += `\n- NEVER end abruptly or mid-scene. ${endingGuide}`;
  prompt += `\n- Plan your pacing to ensure you complete the full narrative arc within the word count.`;
  prompt += `\n- The last paragraph/section MUST provide closure and resolution.`;
  prompt += `\nCreate an engaging, well-structured story that brings this concept to life. Include vivid descriptions, compelling dialogue, and strong character development. Remember: COMPLETE ENDINGS ARE MANDATORY.`;

  return prompt;
}

export async function generateStory(request: GenerateStoryRequest): Promise<string> {
  const prompt = buildPrompt(request);

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "You are a talented creative writer who crafts COMPLETE stories with satisfying endings. CRITICAL: Never end stories abruptly or mid-scene. Every story, screenplay, dialogue, or character profile you write MUST have a proper conclusion. For screenplays, always end with FADE OUT or THE END. For dialogue, end conversations naturally. For stories, provide resolution. For character profiles, conclude with final thoughts. You never use asterisks or markdown formatting. Your writing is vivid, emotionally resonant, and professionally polished.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
    temperature: 0.8,
    max_tokens: Math.min(Math.ceil(request.length * 1.5), 4000),
  });

  const rawContent = completion.choices[0]?.message?.content || "";
  return removeAsterisks(rawContent);
}

export async function* generateStoryStream(request: GenerateStoryRequest): AsyncGenerator<string> {
  const prompt = buildPrompt(request);

  const stream = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "You are a talented creative writer who crafts COMPLETE stories with satisfying endings. CRITICAL: Never end stories abruptly or mid-scene. Every story, screenplay, dialogue, or character profile you write MUST have a proper conclusion. For screenplays, always end with FADE OUT or THE END. For dialogue, end conversations naturally. For stories, provide resolution. For character profiles, conclude with final thoughts. You never use asterisks or markdown formatting. Your writing is vivid, emotionally resonant, and professionally polished.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
    temperature: 0.8,
    max_tokens: Math.min(Math.ceil(request.length * 1.5), 4000),
    stream: true,
  });

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content || "";
    if (content) {
      yield removeAsterisks(content);
    }
  }
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(word => word.length > 0).length;
}

export function removeAsterisks(text: string): string {
  return text.replace(/\*+/g, '');
}

export function extractTitle(text: string): { title: string; content: string } {
  const cleanText = removeAsterisks(text);
  const lines = cleanText.trim().split('\n');
  const firstLine = lines[0] || '';
  
  if (firstLine.startsWith('TITLE:')) {
    const title = firstLine.replace('TITLE:', '').trim();
    const content = lines.slice(1).join('\n').trim();
    return { title, content };
  }
  
  return { 
    title: 'Untitled Story', 
    content: cleanText 
  };
}
