import { log } from "./log";

type Service = "game" | "website";

const baseURL =
  "https://raw.githubusercontent.com/mathematicalbasedefenders/information/main/";

interface Entry {
  text: string;
  refreshAt: number;
  pending?: Promise<string>;
}

export function createChangelogLoader(request = fetch, now = Date.now) {
  const cache: Record<Service, Entry> = {
    game: { text: "Failed to load game changelog!", refreshAt: 0 },
    website: { text: "Failed to load website changelog!", refreshAt: 0 }
  };

  async function refresh(service: Service, entry: Entry) {
    try {
      const response = await request(
        baseURL + service.toUpperCase() + "_CHANGELOG.md",
        { signal: AbortSignal.timeout(10000) }
      );
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      entry.text = await response.text();
      entry.refreshAt = now() + 60 * 60 * 1000;
    } catch (error) {
      // Keep the last successful text and avoid retrying on every page view.
      entry.refreshAt = now() + 30000;
      log.error(`Failed to load ${service} changelog: ${error}`);
    }
    return entry.text;
  }

  return async (service: Service) => {
    const entry = cache[service];
    if (now() < entry.refreshAt) return entry.text;
    if (!entry.pending) {
      entry.pending = refresh(service, entry).finally(() => {
        delete entry.pending;
      });
    }
    return entry.pending;
  };
}
