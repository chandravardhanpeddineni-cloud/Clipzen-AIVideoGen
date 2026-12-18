import {NextResponse} from 'next/server';
import {getPublishJob} from '../../../../src/workflow/publishing-store';
import {failure} from '../../../../src/projects/http';
export const dynamic = 'force-dynamic';
export async function GET(_request: Request, {params}: {params: Promise<{id: string}>}) {
  try {return NextResponse.json(await getPublishJob((await params).id));} catch (error) {return failure(error);}
}
