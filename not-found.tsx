import Link from "next/link";

export default function NotFound() {
  return (
    <div className="panel mx-auto grid max-w-xl gap-3 p-6">
      <h1 className="font-display text-3xl font-bold">Page not found</h1>
      <p className="text-muted">
        There is no card or page at this address. Card numbers look like BT4-016.
      </p>
      <Link href="/" className="btn btn-primary w-fit">
        Back to the card browser
      </Link>
    </div>
  );
}
