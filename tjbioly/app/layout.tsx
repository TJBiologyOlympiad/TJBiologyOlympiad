import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import NavbarManager from "./components/NavbarManager";
import WinterTheme from "./components/WinterTheme";
import Footer from "./components/Footer";
import { cookies } from "next/headers";
import { AuthProvider } from "@/hooks/useAuth";
import { NAV_SESSION_COOKIE, parseNavUser } from "@/lib/nav-session";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const description =
  "TJ Biology Olympiad advances the knowledge of biology at Thomas Jefferson High School, preparing students for the USA Biology Olympiad and hosting our own contests. Meetings every Friday 8B.";

export const metadata: Metadata = {
  title: "TJ Biology Olympiad",
  description,
  metadataBase: new URL("https://tjbo.org"),
  icons: {
    icon: "/logo.svg",
    apple: "/logo.svg",
  },
  openGraph: {
    title: "TJ Biology Olympiad",
    description,
    images: ["/images/preview.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "TJ Biology Olympiad",
    description,
    images: ["/images/preview.png"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialNavUser = cookieStore.has("ion_access_token") ? parseNavUser(cookieStore.get(NAV_SESSION_COOKIE)?.value) : null;
  return (
    <html lang="en" className={`${geistSans.variable} antialiased`}>
      <body className="min-h-screen flex flex-col font-sans bg-[#f6f6f3] text-neutral-800">
        <AuthProvider initialNavUser={initialNavUser}>
          <NavbarManager />
          <WinterTheme />
          <main className="flex-grow">{children}</main>
        </AuthProvider>
        <Footer />
      </body>
    </html>
  );
}
