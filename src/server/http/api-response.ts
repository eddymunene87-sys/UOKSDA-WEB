
export function successResponse<T>(
  data: T,
  message = "Request completed successfully.",
  status = 200
): Response {
  return Response.json(
    {
      success: true,
      message,
      data,
    },
    { status }
  );
}

export function createdResponse<T>(
  data: T,
  message = "Resource created successfully."
): Response {
  return successResponse(data, message, 201);
}

export function noContentResponse(): Response {
  return new Response(null, { status: 204 });
}
