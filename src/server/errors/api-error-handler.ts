
import "server-only";

import { Prisma } from "../../../generated/prisma/client";
import { ZodError } from "zod";
import { AppError } from "./app-error";

export function handleApiError(error: unknown): Response {
  if (error instanceof ZodError) {
    return Response.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "The submitted data is invalid.",
          details: error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
      },
      { status: 400 }
    );
  }

  if (error instanceof AppError) {
    return Response.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        return Response.json(
          {
            success: false,
            error: {
              code: "DUPLICATE_RESOURCE",
              message: "A record with the supplied information already exists.",
            },
          },
          { status: 409 }
        );

      case "P2003":
        return Response.json(
          {
            success: false,
            error: {
              code: "RELATION_CONSTRAINT_ERROR",
              message: "The operation conflicts with an existing record relationship.",
            },
          },
          { status: 409 }
        );

      case "P2025":
        return Response.json(
          {
            success: false,
            error: {
              code: "RESOURCE_NOT_FOUND",
              message: "The requested record could not be found.",
            },
          },
          { status: 404 }
        );

      case "P2034":
        return Response.json(
          {
            success: false,
            error: {
              code: "TRANSACTION_CONFLICT",
              message: "The operation encountered a transaction conflict. Please retry.",
            },
          },
          { status: 409 }
        );
    }
  }

  console.error("Unexpected API error:", error);

  return Response.json(
    {
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    },
    { status: 500 }
  );
}
