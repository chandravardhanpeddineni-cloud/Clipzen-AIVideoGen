import {NextResponse} from 'next/server';
import {ProjectError} from './store';

export async function body(request: Request): Promise<Record<string, unknown>> {
  let value: unknown;
  try {value = await request.json();} catch {throw new ProjectError(400, 'INVALID_JSON', 'Provide a JSON request body.');}
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ProjectError(400, 'INVALID_JSON', 'Provide a JSON object.');
  return value as Record<string, unknown>;
}
export function failure(error: unknown) {
  if (error instanceof ProjectError) return NextResponse.json({code: error.code, message: error.message}, {status: error.status});
  console.error('Project storage operation failed', error);
  return NextResponse.json({code: 'STORAGE_ERROR', message: 'Project storage is unavailable. Please try again.'}, {status: 500});
}
