"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="panel mx-auto grid max-w-xl gap-3 p-6">
      <h1 className="font-display text-3xl font-bold">The card database did not answer</h1>
      <p className="text-muted">
        The Digimon card API may be busy or offline. Wait a few seconds and try again.
      </p>
      <button type="button" onClick={() => retry()} className="btn btn-primary w-fit">
        Try again
      </button>
    </div>
  );
}
