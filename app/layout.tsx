import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Inter } from "next/font/google";
import { getServerSession } from "next-auth";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";
import { authOptions } from "@/lib/auth/config";
import { DEFAULT_LANGUAGE, LANGUAGES, type LanguageCode } from "@/lib/i18n";
import { getLabelsForUser } from "@/lib/notes/queries";
import { DEFAULT_DESCRIPTION, getSiteUrl, SITE_NAME } from "@/lib/seo/site";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  applicationName: SITE_NAME,
  title: {
    default: "Clipora – Private, self-hosted notes",
    template: "%s | Clipora"
  },
  description: DEFAULT_DESCRIPTION,
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "productivity",
  formatDetection: {
    email: false,
    address: false,
    telephone: false
  },
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg"
  }
};

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const storedLanguage = cookieStore.get("keep-notes-language")?.value;
  const initialSidebarCollapsed =
    cookieStore.get("keep-notes-sidebar-collapsed")?.value === "true";
  const initialLanguage: LanguageCode = LANGUAGES.some((language) => language.code === storedLanguage)
    ? (storedLanguage as LanguageCode)
    : DEFAULT_LANGUAGE;
  const session = await getServerSession(authOptions);
  const labels = session?.user?.id ? await getLabelsForUser(session.user.id) : [];

  return (
    <html
      lang={initialLanguage}
      data-keep-sidebar-collapsed={String(initialSidebarCollapsed)}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var k="keep-notes-sidebar-collapsed";var v=localStorage.getItem(k);if(v==="true"||v==="false"){document.documentElement.dataset.keepSidebarCollapsed=v;document.cookie=k+"="+v+"; path=/; max-age=31536000; samesite=lax";}}catch(e){}`
          }}
        />
      </head>
      <body className={inter.className}>
        <AppShell
          labels={labels}
          initialLanguage={initialLanguage}
          initialSidebarCollapsed={initialSidebarCollapsed}
          user={session?.user ?? null}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
