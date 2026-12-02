"use client";

import ErrorTemplate from "@/components/ErrorTemplate";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#2C2D32] text-white antialiased">
        <ErrorTemplate
          code="500"
          title="Application error"
          description="A critical error occurred. Try reloading the page or return to the home page."
          onRetry={reset}
        />
      </body>
    </html>
  );
}
