import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";
import { getCurrentSession } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { DEFAULT_LANGUAGE, LANGUAGES, loadTranslations, type LanguageCode } from "@/lib/i18n";
import { getLabelsForUser } from "@/lib/notes/queries";
import { DEFAULT_DESCRIPTION, getSiteUrl, SITE_NAME } from "@/lib/seo/site";
import type { ThemePreference } from "@/components/providers/ThemeProvider";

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
  const storedTheme = cookieStore.get("keep-notes-theme")?.value;
  const initialTheme: ThemePreference =
    storedTheme === "light" || storedTheme === "dark" || storedTheme === "system"
      ? storedTheme
      : "system";
  const initialLanguage: LanguageCode = LANGUAGES.some((language) => language.code === storedLanguage)
    ? (storedLanguage as LanguageCode)
    : DEFAULT_LANGUAGE;
  const [session, initialTranslations] = await Promise.all([
    getCurrentSession(),
    loadTranslations(initialLanguage)
  ]);
  const [labels, dbUser] = session?.user?.id
    ? await Promise.all([
        getLabelsForUser(session.user.id),
        prisma.user.findUnique({
          where: { id: session.user.id },
          select: { id: true, name: true, email: true, image: true }
        })
      ])
    : [[], null];
  const currentUser = dbUser
    ? {
        ...session?.user,
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        image: dbUser.image
      }
    : null;

  return (
    <html
      lang={initialLanguage}
      data-theme={initialTheme === "dark" ? "dark" : "light"}
      data-keep-sidebar-collapsed={String(initialSidebarCollapsed)}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var k="keep-notes-sidebar-collapsed",v=localStorage.getItem(k);if(v==="true"||v==="false"){document.documentElement.dataset.keepSidebarCollapsed=v;document.cookie=k+"="+v+"; path=/; max-age=31536000; samesite=lax";}var t=localStorage.getItem("keep-notes-theme")||"${initialTheme}",d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme:dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";document.documentElement.style.removeProperty("color-scheme");}catch(e){}`
          }}
        />
      </head>
      <body className={inter.className}>
        <AppShell
          labels={labels}
          initialLanguage={initialLanguage}
          initialTranslations={initialTranslations}
          initialSidebarCollapsed={initialSidebarCollapsed}
          initialTheme={initialTheme}
          user={currentUser}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
