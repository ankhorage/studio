import { createContext } from 'react';

import type { StudioResultSlots } from '@/types/studioResultSlots';

/*** Carries newer project results from the routed screen up to the workspace that outlives it. */
export const StudioProjectResultsContext = createContext<
  (resultSlots: StudioResultSlots | undefined) => void
>(() => undefined);
