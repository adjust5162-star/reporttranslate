import { cacheGet, cachePut } from "./db";

export const translationCache = {
  get: cacheGet,
  set: cachePut
};
