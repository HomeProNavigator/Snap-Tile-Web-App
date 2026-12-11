import { registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { isNativeApp } from "./native";

type SnapCloud = {
  load(): Promise<{ json?: string }>;
  save(options: { json: string }): Promise<void>;
  addListener(event: "change", listener: (data: { json?: string }) => void): Promise<PluginListenerHandle>;
};

const SnapCloud = registerPlugin<SnapCloud>("SnapCloud");

/** Stay under the 1 MB iCloud key-value cap, with room for Apple's overhead. */
export const CLOUD_MAX = 700_000;

let cloudWatch: Promise<void> | null = null;

export async function loadCloud(): Promise<string | null> {
  if (!isNativeApp()) return null;
  try {
    const result = await SnapCloud.load();
    return result?.json || null;
  } catch {
    return null;
  }
}

export async function saveCloud(json: string): Promise<void> {
  if (!isNativeApp() || json.length > CLOUD_MAX) return;
  try {
    await SnapCloud.save({ json });
  } catch {
    /* iCloud is off until the capability is signed */
  }
}

export function watchCloud(onJson: (json: string) => void) {
  if (!isNativeApp() || cloudWatch) return;
  cloudWatch = SnapCloud.addListener("change", (data) => {
    if (data?.json) onJson(data.json);
  }).then(() => undefined);
}

type CloudSaved = { at?: number };

/** Drop the oldest builds until the blob fits. The on-device copy is unchanged. */
export function cloudPayload<T extends { saved: CloudSaved[] }>(state: T): string {
  let saved = [...state.saved];
  let json = JSON.stringify({ ...state, saved });
  if (json.length <= CLOUD_MAX) return json;
  saved.sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  while (saved.length > 0 && json.length > CLOUD_MAX) {
    saved = saved.slice(1);
    json = JSON.stringify({ ...state, saved });
  }
  if (json.length > CLOUD_MAX) json = JSON.stringify({ ...state, saved: [] });
  return json;
}
