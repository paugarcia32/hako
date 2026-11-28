import type { LibraryProfile } from "./library-profile.js";

export type SeedItemInput = {
  id: string;
  n: number;
  createdAt: Date;
  age: number;
  projectIds: string[];
  tagIds: string[];
  profile: LibraryProfile;
};
