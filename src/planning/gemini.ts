import type {Plan, VisualKind} from '../types';
import {illustrationPrompt, parseIllustration} from '../visuals/spec';

const kinds: VisualKind[] = ['flow', 'steps', 'compare', 'cycle', 'highlight'];

export class GeminiProviderError extends Error {
  constructor(public code: string, message: string, public retryable: boolean) {super(message);}
}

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
  let response: Response;
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', signal: AbortSignal.timeout(90000), headers: {'Content-Type': 'application/json', 'x-goog-api-key': key},
      body: JSON.stringify({contents: [{parts: [{text: `Create a factual educational explainer about ${JSON.stringify(topic)}. Additional user notes: ${JSON.stringify(notes)}. Source link supplied by the user: ${JSON.stringify(sourceUrl)}. The link is context only and has not been fetched. Return JSON with title and scenes. Make 6 scenes totaling about 150 spoken words. Each scene has title (max 5 words), narration (plain spoken text), visual (one of flow, steps, compare, cycle, highlight), labels (2 or 3 short diagram labels), and role (intro, explanation, or recap). The first scene is an intro lasting about 4 to 6 seconds. Name the topic, ask a relatable question, and state what the viewer will learn. The middle scenes explain the concept step by step. The final scene is a concise recap of the key takeaway. Keep the opening and recap brief. No markdown. ${illustrationPrompt}`}]}], generationConfig: {responseMimeType: 'application/json'}}),
    });
  } catch {
    throw new GeminiProviderError('GEMINI_CONNECTION_FAILED', 'Could not connect to Gemini. Check the network and retry.', true);
  }
  if (!response.ok) {
    if (response.status === 401) throw new GeminiProviderError('GEMINI_UNAUTHORIZED', 'Gemini rejected the API key. Check GEMINI_API_KEY.', false);
    if (response.status === 403) throw new GeminiProviderError('GEMINI_ACCESS_DENIED', 'Gemini denied access to this model or project. Check API access and billing.', false);
    if (response.status === 404) throw new GeminiProviderError('GEMINI_MODEL_NOT_FOUND', `Gemini model “${model}” is unavailable. Check GEMINI_MODEL.`, false);
    if (response.status === 429) throw new GeminiProviderError('GEMINI_RATE_LIMITED', 'Gemini is rate limiting requests or the project quota is exhausted. Wait and retry.', true);
    if (response.status >= 500) throw new GeminiProviderError('GEMINI_TEMPORARILY_UNAVAILABLE', `Gemini returned HTTP ${response.status}. Please retry.`, true);
    throw new GeminiProviderError('GEMINI_REQUEST_REJECTED', `Gemini rejected the request (HTTP ${response.status}). Check the model and request configuration.`, false);
  }
  const data = await response.json() as {candidates?: {content?: {parts?: {text?: string}[]}}[]};
  const content = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
  if (!content) throw new Error('Gemini returned no text.');
  return parsePlan(JSON.parse(content));
}



export async function generatePlan(topic: string, notes = '', sourceUrl: string | null = null): Promise<Plan> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {return await generatePlanOnce(topic, notes, sourceUrl);}
    catch (error) {
      const invalidResponse = error instanceof SyntaxError || (error instanceof Error &&
        (error.message.startsWith('Gemini returned an invalid') || error.message === 'Gemini returned no text.'));
      const retryable = error instanceof GeminiProviderError ? error.retryable : invalidResponse;
      if (!retryable || attempt === 3) {
        if (error instanceof SyntaxError) throw new Error('Gemini returned invalid JSON for the storyboard.');
        if (invalidResponse) throw new Error('Gemini repeatedly returned an invalid storyboard. Try again.');
        throw error;
      }
      await new Promise(resolve => setTimeout(resolve, attempt * 700));
    }
  }
  throw new Error('Could not generate the storyboard.');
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
