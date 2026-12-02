import ErrorTemplate from "@/components/ErrorTemplate";

export const metadata = {
  title: "404 Not Found",
  description: "The page you are looking for does not exist on VAL-13T.",
};

export default function NotFound() {
  return (
    <ErrorTemplate
      code="404"
      title="Page not found"
      description="The page you are looking for may have been moved, deleted, or never existed."
    />
  );
}
