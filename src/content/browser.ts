import {
  loadCurrentLibrary,
  loadReleaseVersions,
  type ContentLibrary,
} from './library';

async function readBrowserJson(path: string): Promise<unknown> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/${path}`, {
    cache: 'no-cache',
  });
  if (!response.ok)
    throw new Error(`Unable to read ${path} (${response.status})`);
  return response.json() as Promise<unknown>;
}

/** Cold boot fetches only releases.json and the active frozen bundle. */
export function loadBrowserContent() {
  return loadCurrentLibrary(readBrowserJson);
}

/** Older frozen release bundles load lazily when viewing past dailies or saved history. */
export function loadBrowserReleaseVersions(
  library: ContentLibrary,
  contentVersions: Iterable<string>,
) {
  return loadReleaseVersions(library, contentVersions, readBrowserJson);
}
