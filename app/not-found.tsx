import { getServerSession } from "next-auth";
import { NotFoundView } from "@/components/errors/NotFoundView";
import { authOptions } from "@/lib/auth/config";

export default async function NotFound() {
  const session = await getServerSession(authOptions);

  return <NotFoundView isAuthenticated={Boolean(session?.user?.id)} />;
}
