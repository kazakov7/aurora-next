const CACHE_NAME = "aurora-hero-slides-v1";

/** Session-persistent in-memory map: original image path -> local blob ObjectURL */
const memoryUrlMap = new Map<string, string>();
/** Keep decoded HTMLImageElement refs alive so the browser does not evict GPU/RAM bitmaps */
const decodedBitmaps = new Map<string, HTMLImageElement>();
/** Deduplicate concurrent requests for the same URL */
const inflightMap = new Map<string, Promise<string>>();

function decodeBitmap(src: string): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (decodedBitmaps.has(src)) return Promise.resolve();

  return new Promise((resolve) => {
    const img = new window.Image();
    img.decoding = "async";
    img.src = src;
    const finish = () => {
      decodedBitmaps.set(src, img);
      resolve();
    };
    if (typeof img.decode === "function") {
      img.decode().then(finish).catch(finish);
    } else {
      img.onload = finish;
      img.onerror = finish;
    }
  });
}

/** Synchronously returns cached ObjectURL if already warmed in memory, else original URL */
export function getCachedHeroImageSync(url: string): string {
  return memoryUrlMap.get(url) ?? url;
}

/**
 * Loads an image from (1) in-memory map, (2) persistent browser CacheStorage,
 * or (3) network once -> persists into CacheStorage -> decodes bitmap into RAM.
 */
export async function loadAndCacheHeroImage(url: string): Promise<string> {
  if (typeof window === "undefined") return url;

  const existing = memoryUrlMap.get(url);
  if (existing) return existing;

  const inflight = inflightMap.get(url);
  if (inflight) return inflight;

  const task = (async (): Promise<string> => {
    try {
      let response: Response | undefined;
      const canUseCacheStorage =
        "caches" in window && typeof window.caches?.open === "function";

      if (canUseCacheStorage) {
        const cache = await window.caches.open(CACHE_NAME);
        response = (await cache.match(url)) ?? undefined;
        if (!response) {
          const fetched = await fetch(url, { cache: "force-cache" });
          if (fetched.ok) {
            await cache.put(url, fetched.clone());
            response = fetched;
          }
        }
      } else {
        const fetched = await fetch(url, { cache: "force-cache" });
        if (fetched.ok) response = fetched;
      }

      if (response) {
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        memoryUrlMap.set(url, objectUrl);
        await decodeBitmap(objectUrl);
        return objectUrl;
      }
    } catch {
      // Fallback safely to original URL if CacheStorage or fetch fails
    }

    await decodeBitmap(url);
    return url;
  })();

  inflightMap.set(url, task);
  try {
    return await task;
  } finally {
    inflightMap.delete(url);
  }
}

/**
 * Warms the active slide immediately, then caches and decodes the remaining slides
 * in the background so switching slides is instant and reloads hit local CacheStorage.
 */
export function warmHeroImageCache(
  urls: string[],
  onResolved?: (originalUrl: string, cachedUrl: string) => void,
): () => void {
  let cancelled = false;

  const run = async () => {
    for (let i = 0; i < urls.length; i++) {
      if (cancelled) return;
      const url = urls[i];
      const resolved = await loadAndCacheHeroImage(url);
      if (!cancelled && onResolved) {
        onResolved(url, resolved);
      }
    }
  };

  void run();

  return () => {
    cancelled = true;
  };
}
