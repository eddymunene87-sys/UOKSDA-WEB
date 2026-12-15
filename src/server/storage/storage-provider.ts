
import "server-only";

export type StorageUploadInput = {
  storageKey: string;
  body: Uint8Array;
  contentType: string;
  contentLength: number;
  checksum?: string;
};

export type StorageUploadResult = {
  storageKey: string;
  checksum?: string;
};

export type StorageDownloadOptions = {
  expiresInSeconds?: number;
  downloadFileName?: string;
  documentId: string;
  versionId: string;
};

export type StorageDownloadObject = {
  body: ReadableStream<Uint8Array>;
  contentLength?: number;
};

export interface StorageProvider {
  /**
   * Upload a file to private object storage.
   */
  uploadObject(
    input: StorageUploadInput
  ): Promise<StorageUploadResult>;

  /**
   * Generate a temporary URL for downloading a private file.
   */
  createDownloadUrl(
    storageKey: string,
    options: StorageDownloadOptions
  ): Promise<string>;

  downloadObject(storageKey: string): Promise<StorageDownloadObject>;

  /**
   * Delete an object from storage.
   */
  deleteObject(storageKey: string): Promise<void>;

  /**
   * Check whether an object exists.
   */
  objectExists(storageKey: string): Promise<boolean>;
}
