export type ShareCache = {
  match(url: string): Promise<Response | undefined>;
  delete(url: string): Promise<boolean>;
};

export type ShareCacheStorage = {
  open(name: string): Promise<ShareCache>;
};
