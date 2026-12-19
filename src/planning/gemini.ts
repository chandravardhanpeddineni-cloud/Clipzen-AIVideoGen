import type {Plan, VisualKind} from '../types';
import {illustrationPrompt, parseIllustration} from '../visuals/spec';

const kinds: VisualKind[] = ['flow', 'steps', 'compare', 'cycle', 'highlight'];

function parsePlan(value: unknown): Plan {
  const plan = value as Plan;
  if (!plan || typeof plan.title !== 'string' || !Array.isArray(plan.scenes) || plan.scenes.length < 3 || plan.scenes.length > 8) throw new Error('Gemini returned an invalid plan.');
  for (const scene of plan.scenes) {
    if (!scene || typeof scene.title !== 'string' || typeof scene.narration !== 'string' || !scene.narration.trim() || !kinds.includes(scene.visual) || !Array.isArray(scene.labels) || scene.labels.length < 2 || scene.labels.length > 3 || scene.labels.some(x => typeof x !== 'string')) throw new Error('Gemini returned an invalid scene.');
  }
  const scenes = plan.scenes.map(scene => ({...scene, illustration: parseIllustration(scene.illustration)}));
  if (scenes.some(scene => !scene.illustration)) throw new Error('Gemini returned an invalid visual illustration.');
  return {...plan, scenes};
}

async function generatePlanOnce(topic: string, notes: string, sourceUrl: string | null): Promise<Plan> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('Set GEMINI_API_KEY in .env.local.');
  const model = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', signal: AbortSignal.timeout(90000), headers: {'Content-Type': 'application/json', 'x-goog-api-key': key},
    body: JSON.stringify({contents: [{parts: [{text: `Create a factual educational explainer about ${JSON.stringify(topic)}. Additional user notes: ${JSON.stringify(notes)}. Source link supplied by the user: ${JSON.stringify(sourceUrl)}. The link is context only and has not been fetched. Return JSON with title and scenes. Make 6 scenes totaling about 150 spoken words. Each scene has title (max 5 words), narration (plain spoken text), visual (one of flow, steps, compare, cycle, highlight), labels (2 or 3 short diagram labels), and role (intro, explanation, or recap). The first scene is an intro lasting about 4 to 6 seconds. Name the topic, ask a relatable question, and state what the viewer will learn. The middle scenes explain the concept step by step. The final scene is a concise recap of the key takeaway. Keep the opening and recap brief. No markdown. ${illustrationPrompt}`}]}], generationConfig: {responseMimeType: 'application/json'}}),
  });
  if (!response.ok) throw new Error(`Gemini request failed (HTTP ${response.status}).`);
  const data = await response.json() as {candidates?: {content?: {parts?: {text?: string}[]}}[]};
  const content = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
  if (!content) throw new Error('Gemini returned no text.');
  return parsePlan(JSON.parse(content));
}



export async function generatePlan(topic: string, notes = '', sourceUrl: string | null = null): Promise<Plan> {
  try {return await generatePlanOnce(topic, notes, sourceUrl);}
  catch (error) {
    if (error instanceof SyntaxError || (error instanceof Error && error.message.startsWith('Gemini returned an invalid')))
      return generatePlanOnce(topic, notes, sourceUrl);
    throw error;
  }
}

export async function revisePlan(plan: Plan, instruction: string): Promise<Plan> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('Planner is not configured.');
  const model = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', signal: AbortSignal.timeout(90000), headers: {'Content-Type': 'application/json', 'x-goog-api-key': key},
    body: JSON.stringify({contents: [{parts: [{text: `Revise this educational storyboard according to the instruction. Preserve factual accuracy and 4–7 scenes, about 150 spoken words. Return JSON with title and scenes. Each scene has title, narration, visual (flow, steps, compare, cycle or highlight), labels (2–3 strings), and role (intro, explanation or recap). Keep the opening clear and the recap brief. Storyboard: ${JSON.stringify(plan)}. Instruction: ${JSON.stringify(instruction)}. ${illustrationPrompt}`}]}], generationConfig: {responseMimeType: 'application/json'}}),
  });
  if (!response.ok) throw new Error('Revision is unavailable.');
  const data = await response.json() as {candidates?: {content?: {parts?: {text?: string}[]}}[]};
  const content = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
  if (!content) throw new Error('No revision returned.');
  const result = parsePlan(JSON.parse(content));
  if (result.scenes.length < 4 || result.scenes.length > 7) throw new Error('Invalid scene count.');
  return result;
}
