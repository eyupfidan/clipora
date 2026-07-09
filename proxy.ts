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
    "/labels/:path*",
    "/api/link-previews/:path*"
  ]
};
