import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <div className="eyebrow">404 / Off track</div>
      <h1 className="mt-2 font-heading text-3xl font-bold">No data at this address.</h1>
      <p className="mt-3 text-sm text-muted">The route does not exist. Return to the overview to select a season and session.</p>
      <Link href="/" className="btn btn-primary mt-6">
        Back to overview
      </Link>
    </div>
  );
}
