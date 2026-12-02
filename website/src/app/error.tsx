"use client";

import ErrorTemplate from "@/components/ErrorTemplate";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorTemplate
      code="500"
      title="Something went wrong"
      description="An unexpected error occurred while loading this page. Please try again."
      onRetry={reset}
    />
  );
}
