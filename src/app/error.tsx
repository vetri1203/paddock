"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl py-16">
      <div className="error-panel" role="alert">
        <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em]">Red flag · application error</div>
        <h1 className="font-heading text-xl font-bold">This view could not be rendered.</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#e5b7b4]">
          The application hit an unexpected error. Your selected filters have not been intentionally changed.
        </p>
        <button type="button" className="btn mt-5" onClick={reset}>
          Retry view
        </button>
      </div>
    </div>
  );
}
