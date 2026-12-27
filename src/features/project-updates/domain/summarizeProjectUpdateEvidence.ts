import type { ProjectUpdateLifecycleState } from './projectUpdateLifecycleState';

interface EvidenceSummary {
  readonly facts: readonly string[];
  readonly problems: readonly string[];
}

/*** Summarize only the fields APM actually returned; absent fields produce no line. */
export function summarizeProjectUpdateEvidence(
  state: Pick<ProjectUpdateLifecycleState, 'execution' | 'plan' | 'status' | 'verification'>,
): Readonly<{
  execution?: EvidenceSummary;
  plan?: EvidenceSummary;
  status?: EvidenceSummary;
  verification?: EvidenceSummary;
}> {
  return {
    execution: summarize(state.execution, describeExecution),
    plan: summarize(state.plan, describePlan),
    status: summarize(state.status, describeStatus),
    verification: summarize(state.verification, describeVerification),
  };
}

/*** Add the owner's diagnostics to one result summary. */
function summarize(
  result: unknown,
  describe: (value: unknown) => EvidenceSummary,
): EvidenceSummary | undefined {
  if (result === undefined) return undefined;
  const { facts, problems } = describe(result);
  return {
    facts,
    problems: [...problems, ...readList(result, 'diagnostics').map(describeProblem)],
  };
}

/*** Describe returned currency, completeness, inventory and findings. */
function describeStatus(value: unknown): EvidenceSummary {
  const dependencies = readList(value, 'dependencies');
  const shown = dependencies.filter(
    (entry) => readField(entry, 'direct') === true || readList(entry, 'findings').length > 0,
  );
  return {
    facts: [
      ...describeField(value, 'currency', 'Currency'),
      ...describeField(value, 'complete', 'Inventory complete'),
      ...(dependencies.length === 0 ? [] : [`Returned dependencies: ${dependencies.length}`]),
      ...shown.map(describeDependency),
    ],
    problems: readList(value, 'findings').map(describeProblem),
  };
}

/*** Describe one returned dependency with whichever versions APM reported. */
function describeDependency(entry: unknown): string {
  const availability = readField(entry, 'availability');
  return [
    readText(entry, 'name') ?? readText(entry, 'packageId') ?? 'Unnamed package',
    ...describeField(entry, 'lockedVersion', 'locked'),
    ...describeField(availability, 'compatibleVersion', 'compatible'),
    ...describeField(availability, 'latestVersion', 'latest'),
  ].join(' · ');
}

/*** Describe the returned plan's targets, size and blockers. */
function describePlan(value: unknown): EvidenceSummary {
  return {
    facts: [
      ...describeField(value, 'complete', 'Plan complete'),
      ...readList(value, 'targets').map(describeTarget),
      ...describeCount(value, 'steps', 'Planned steps'),
      ...describeCount(value, 'files', 'Planned file changes'),
      ...describeCount(value, 'effects', 'Declared effects'),
    ],
    problems: readList(value, 'blockers').map(describeProblem),
  };
}

/*** Describe one returned dependency target. */
function describeTarget(target: unknown): string {
  const from = readText(target, 'currentVersion');
  const to = readText(target, 'targetVersion');
  const name = readText(target, 'name') ?? 'Unnamed package';
  return to === undefined ? name : `${name}: ${from === undefined ? '' : `${from} `}→ ${to}`;
}

/*** Describe the returned apply or recovery outcome, journal steps and blockers. */
function describeExecution(value: unknown): EvidenceSummary {
  const journal = readField(value, 'journal');
  const failure = readField(journal, 'failure');
  return {
    facts: [
      ...describeField(value, 'status', 'Status'),
      ...describeField(value, 'operationId', 'Operation ID'),
      ...describeField(value, 'complete', 'Complete'),
      ...readList(journal, 'steps').map(
        (step) =>
          `${readText(step, 'stepId') ?? 'step'}: ${readText(step, 'state') ?? 'state not returned'}`,
      ),
    ],
    problems: [
      ...readList(value, 'blockers').map(describeProblem),
      ...(failure === undefined ? [] : [describeProblem(failure)]),
    ],
  };
}

/*** Describe the returned verification verdict, checks and findings. */
function describeVerification(value: unknown): EvidenceSummary {
  return {
    facts: [
      ...describeField(value, 'verified', 'Verified'),
      ...describeField(value, 'operationId', 'Operation ID'),
      ...readList(value, 'checks').map((check) =>
        [
          `${readText(check, 'id') ?? 'check'}: ${readText(check, 'status') ?? 'status not returned'}`,
          ...(readText(check, 'reason') === undefined ? [] : [readText(check, 'reason')]),
        ].join(' · '),
      ),
    ],
    problems: readList(value, 'findings').map(describeProblem),
  };
}

/*** Render one blocker, finding or diagnostic from its returned code and reason. */
function describeProblem(problem: unknown): string {
  if (typeof problem === 'string') return problem;
  const text = [
    readText(problem, 'code'),
    readText(problem, 'reason') ?? readText(problem, 'message'),
  ].filter((part) => part !== undefined);
  return text.length === 0 ? JSON.stringify(problem) : text.join(': ');
}

/*** Render a returned scalar field, or nothing when it is absent. */
function describeField(value: unknown, key: string, label: string): readonly string[] {
  const field = readField(value, key);
  if (typeof field === 'boolean') return [`${label}: ${field ? 'yes' : 'no'}`];
  return typeof field === 'string' ? [`${label}: ${field}`] : [];
}

/*** Render the size of a returned list, or nothing when the list is absent. */
function describeCount(value: unknown, key: string, label: string): readonly string[] {
  return Array.isArray(readField(value, key)) ? [`${label}: ${readList(value, key).length}`] : [];
}

/*** Read a returned list without trusting its shape. */
function readList(value: unknown, key: string): readonly unknown[] {
  const field = readField(value, key);
  return Array.isArray(field) ? field : [];
}

/*** Read a returned string without trusting its shape. */
function readText(value: unknown, key: string): string | undefined {
  const field = readField(value, key);
  return typeof field === 'string' ? field : undefined;
}

/*** Read one property from an unknown object value. */
function readField(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined;
}
