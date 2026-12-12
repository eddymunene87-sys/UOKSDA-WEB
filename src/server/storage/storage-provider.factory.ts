
import "server-only";

import type { StorageProvider } from "./storage-provider";
import { LocalStorageProvider } from "./local-storage.provider";
import { R2StorageProvider } from "./r2-storage.provider";

let storageProvider: StorageProvider | undefined;

export function getStorageProvider(): StorageProvider {
  if (storageProvider) {
    return storageProvider;
  }

  const configuredProvider = process.env.STORAGE_PROVIDER;

  if (configuredProvider === "local") {
    storageProvider = new LocalStorageProvider();
    return storageProvider;
  }

  if (configuredProvider === "r2") {
    storageProvider = new R2StorageProvider();
    return storageProvider;
  }

  if (process.env.NODE_ENV !== "production") {
    storageProvider = new LocalStorageProvider();
    return storageProvider;
  }

  throw new Error(
    "STORAGE_PROVIDER must be configured as 'local' or 'r2' in production."
  );
}
