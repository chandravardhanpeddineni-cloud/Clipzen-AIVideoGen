import {NextResponse} from 'next/server';
import {preferences, updatePreferences} from '../../../src/workflow/publishing-store';
import {body, failure} from '../../../src/projects/http';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {return NextResponse.json(await preferences());} catch (error) {return failure(error);}
}
export async function PATCH(request: Request) {
  try {return NextResponse.json(await updatePreferences(await body(request)));} catch (error) {return failure(error);}
}
