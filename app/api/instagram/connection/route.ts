import {NextResponse} from 'next/server';
import {connectionView, updatePreferences} from '../../../../src/workflow/publishing-store';
import {failure} from '../../../../src/projects/http';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {return NextResponse.json({connection: await connectionView()});} catch (error) {return failure(error);}
}
export async function DELETE() {
  try {await updatePreferences({instagramEnabled: false}); return NextResponse.json({disconnected: true});} catch (error) {return failure(error);}
}
