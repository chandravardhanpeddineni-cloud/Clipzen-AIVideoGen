import {NextResponse} from 'next/server';
import {listVersions} from '../../../../../src/projects/store';
import {failure} from '../../../../../src/projects/http';
export const dynamic = 'force-dynamic';
export async function GET(_request: Request, {params}: {params: Promise<{id: string}>}) {
  try {return NextResponse.json({items: await listVersions((await params).id)});} catch (error) {return failure(error);}
}
