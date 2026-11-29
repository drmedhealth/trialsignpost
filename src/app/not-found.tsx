import Link from "next/link";

import { LogoMark } from "@/components/layout/Logo";

export default function NotFound() {
  return (
    <div className="container-page grid place-items-center py-24 text-center">
      <div className="card-sticker max-w-lg p-10">
        <LogoMark className="mx-auto size-16 animate-bob" />
        <p className="mt-6 font-mono text-sm font-bold text-pop-ink">404</p>
        <h1 className="mt-2 text-4xl">This signpost points nowhere</h1>
        <p className="mt-3 text-muted">
          The page you were looking for doesn&apos;t exist or has moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/" className="btn btn-primary">
            Go home
          </Link>
          <Link href="/search" className="btn btn-outline">
            Find trials
          </Link>
        </div>
      </div>
    </div>
  );
}
