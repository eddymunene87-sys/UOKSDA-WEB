import { AppError } from "@/server/errors/app-error";

export async function readJsonBody(request: Request): Promise<unknown> {
  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .includes("application/json")
  ) {
    throw new AppError(
      "A JSON request body is required.",
      415,
      "JSON_CONTENT_TYPE_REQUIRED"
    );
  }

  try {
    return await request.json();
  } catch {
    throw new AppError("The request body is invalid JSON.", 400, "INVALID_JSON");
  }
}
