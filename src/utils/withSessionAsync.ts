import type {
  StudioApiRequest,
  StudioProjectAccess,
  StudioProjectSession,
} from '@/features/studio-project-host/ports/StudioProjectAccess';
import type { StudioResponse } from '@/types/studioOperation';

import { thenAsync } from './thenAsync';

/*** Open the access session of one request, or return its closed refusal. */
export async function withSessionAsync(
  access: StudioProjectAccess,
  request: StudioApiRequest,
  next: (session: StudioProjectSession) => Promise<StudioResponse>,
): Promise<StudioResponse> {
  return thenAsync(await access.beginAsync(request), next);
}
