/** Dev-only in-memory state shared by the memory pitch store and the sample content source. No imports, so no cycles. */
export type DevMem = { pitches: Map<string, import("./types").PitchView>; claims: Map<string, { pitchId: string; until: number }> };
const g = globalThis as unknown as { __pitchMemory?: DevMem };
export const devMem = (): DevMem => (g.__pitchMemory ??= { pitches: new Map(), claims: new Map() });
export const devClaimedTopicIds = (): Set<string> => new Set([...devMem().claims].filter(([, v]) => v.until > Date.now()).map(([k]) => k));
