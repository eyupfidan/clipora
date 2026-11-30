import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/auth/login"
  }
});

export const config = {
  matcher: [
    "/archive/:path*",
    "/trash/:path*",
    "/work/:path*",
    "/labels/:path*",
    "/settings/:path*",
    "/api/link-previews/:path*",
    "/api/jobs/:path*"
  ]
};
