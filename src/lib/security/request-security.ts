export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");

  if (!origin) {
    return false;
  }

  try {
    const parsedRequestOrigin = new URL(request.url);
    const parsedSuppliedOrigin = new URL(origin);
    const allowedProtocols = ["http:", "https:"];

    return (
      allowedProtocols.includes(parsedRequestOrigin.protocol) &&
      allowedProtocols.includes(parsedSuppliedOrigin.protocol) &&
      parsedSuppliedOrigin.origin === parsedRequestOrigin.origin
    );
  } catch {
    return false;
  }
}