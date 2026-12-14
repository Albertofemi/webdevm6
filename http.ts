import { DigimonApiError } from "@/lib/digimon/errors";

export function jsonError(status: number, message: string, extra: Record<string, unknown> = {}) {
  return Response.json({ error: message, ...extra }, { status });
}

/** Maps a failure from the card API onto an honest HTTP status for our own clients. */
export function upstreamErrorResponse(error: unknown): Response {
  if (error instanceof DigimonApiError) {
    if (error.status === 429) {
      return Response.json(
        { error: error.message },
        { status: 429, headers: { "Retry-After": "10" } },
      );
    }
    return jsonError(502, error.message);
  }
  console.error(error);
  return jsonError(500, "Something went wrong on the server.");
}
