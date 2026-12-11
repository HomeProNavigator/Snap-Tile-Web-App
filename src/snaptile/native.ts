import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import type { Tier } from "./tiles";

type PurchaseResult = { tier: Tier; pending?: boolean };

type SnapBilling = {
  purchase(options: { id: string }): Promise<PurchaseResult>;
  restore(): Promise<{ tier: Tier }>;
  current(): Promise<{ tier: Tier }>;
  prices(): Promise<Record<string, string>>;
  manage(): Promise<void>;
  addListener(event: "tier", listener: (data: { tier?: Tier }) => void): Promise<PluginListenerHandle>;
};

const SnapBilling = registerPlugin<SnapBilling>("SnapBilling");

const IDS: Record<Exclude<Tier, "free">, string> = {
  builder: "com.buildlings.builder",
  master: "com.buildlings.master",
  yearly: "com.buildlings.yearly",
  lifetime: "com.buildlings.lifetime",
};

let tierWatch: Promise<void> | null = null;

/** True only inside the iPhone app. The Windows and Mac dev server stays false. */
export function isNativeApp(): boolean {
  return typeof window !== "undefined" && Capacitor.getPlatform() === "ios";
}

export async function purchaseNative(tier: Exclude<Tier, "free">): Promise<Tier> {
  if (!isNativeApp()) return tier;
  const result = await SnapBilling.purchase({ id: IDS[tier] });
  if (result?.pending) throw new Error("pending");
  if (!result?.tier || result.tier === "free") throw new Error("Purchase did not unlock a plan");
  return result.tier;
}

export async function restoreNative(): Promise<Tier | null> {
  if (!isNativeApp()) return null;
  const result = await SnapBilling.restore();
  return result?.tier ?? null;
}

export async function currentNative(): Promise<Tier | null> {
  if (!isNativeApp()) return null;
  try {
    const result = await SnapBilling.current();
    return result?.tier ?? null;
  } catch {
    return null;
  }
}

export function watchNativeTier(onTier: (tier: Tier) => void) {
  if (!isNativeApp() || tierWatch) return;
  tierWatch = SnapBilling.addListener("tier", (data) => {
    if (data?.tier) onTier(data.tier);
  }).then(() => undefined);
}

export async function storePrices(): Promise<Partial<Record<Exclude<Tier, "free">, string>>> {
  if (!isNativeApp()) return {};
  try {
    const result = await SnapBilling.prices();
    return {
      builder: result?.["com.buildlings.builder"],
      master: result?.["com.buildlings.master"],
      yearly: result?.["com.buildlings.yearly"],
      lifetime: result?.["com.buildlings.lifetime"],
    };
  } catch {
    return {};
  }
}

export async function manageSubscription(): Promise<void> {
  if (!isNativeApp()) {
    window.open("https://apps.apple.com/account/subscriptions", "_blank", "noopener");
    return;
  }
  await SnapBilling.manage();
}

export async function prepareStatusBar(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const { StatusBar, Style } = await import("@capacitor/status-bar");
    await StatusBar.setOverlaysWebView({ overlay: true });
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setBackgroundColor({ color: "#f4efe6" });
  } catch {
    /* plugin missing until the iOS project syncs */
  }
}
