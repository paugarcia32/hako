// "all" spans every library: the jobs runner, sweepers and the admin CLI. Anything a user can reach gets "user".
export type LibraryScope = { kind: "user"; userId: string } | { kind: "all" };
