import { NextRequest } from "next/server";
import { handleBrandedRedirect } from "@/lib/redirects";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return handleBrandedRedirect(req, "support");
}
