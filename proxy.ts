import { getAuth } from "@/lib/auth/server";
import type { NextRequest } from "next/server";

// Resolve Neon Auth only when a matching request reaches the proxy.
export function proxy(request: NextRequest) {
  return getAuth().middleware({ loginUrl: "/auth/sign-in" })(request);
}

export const config = {
  matcher: ["/profile/:path*", "/admin/:path*"],
};
