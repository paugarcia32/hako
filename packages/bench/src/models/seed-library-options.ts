export type SeedLibraryOptions = {
  userId: string;
  seed: number;
  // Offsets the ids, so a second library never reuses the first one's.
  firstSequence?: number;
};
