/** Anything that goes wrong talking to digimoncard.io. `status` is the HTTP status, if any. */
export class DigimonApiError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = "DigimonApiError";
    this.status = status;
  }
}
