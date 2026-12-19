import {withMemberRoute} from '../../../src/auth/server';
import {NextResponse} from 'next/server';
import {preferences, updatePreferences} from '../../../src/workflow/publishing-store';
import {body, failure} from '../../../src/projects/http';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  return withMemberRoute(request, async () => {
  try {return NextResponse.json(await preferences());} catch (error) {return failure(error);}

  });
}
export async function PATCH(request: Request) {
  return withMemberRoute(request, async member => {
  try {
    const input = await body(request);
    if (member.role !== 'admin' && 'instagramEnabled' in input)
      return NextResponse.json({code: 'ADMIN_REQUIRED', message: 'Only the workspace owner can manage the shared Instagram connection.'}, {status: 403});
    return NextResponse.json(await updatePreferences(input));
  } catch (error) {return failure(error);}

  });
}
