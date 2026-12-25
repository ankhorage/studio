import type { StudioAccessResult } from '@/features/studio-project-host/ports/StudioProjectAccess';
import type { StudioResponse } from '@/types/studioOperation';

/*** Return the closed refusal response of a denied access result, or run the next step. */
export async function thenAsync<T>(
  result: StudioAccessResult<T>,
  next: (value: T) => Promise<StudioResponse>,
): Promise<StudioResponse> {
  return result.ok ? next(result.value) : result.denial;
}
