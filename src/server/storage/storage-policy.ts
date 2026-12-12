
export const DOCUMENT_STORAGE_POLICY = {
  maxFileSizeBytes: 20 * 1024 * 1024,

  allowedMimeTypes: [
    "application/pdf",

    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",

    "image/jpeg",
    "image/png",
  ],

  allowedExtensions: [
    ".pdf",
    ".doc",
    ".docx",
    ".xls",
    ".xlsx",
    ".ppt",
    ".pptx",
    ".jpg",
    ".jpeg",
    ".png",
  ],
} as const;

export function isAllowedDocumentMimeType(mimeType: string): boolean {
  return (
    DOCUMENT_STORAGE_POLICY.allowedMimeTypes as readonly string[]
  ).includes(mimeType.toLowerCase());
}

export function isAllowedDocumentExtension(fileName: string): boolean {
  const extension = fileName
    .slice(fileName.lastIndexOf("."))
    .toLowerCase();

  return (
    DOCUMENT_STORAGE_POLICY.allowedExtensions as readonly string[]
  ).includes(extension);
}

export function isAllowedDocumentSize(fileSize: number): boolean {
  return (
    Number.isSafeInteger(fileSize) &&
    fileSize > 0 &&
    fileSize <= DOCUMENT_STORAGE_POLICY.maxFileSizeBytes
  );
}
