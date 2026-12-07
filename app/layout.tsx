import type { Metadata } from "next";
import { PaneIntro } from "@/components/pane-intro";
import "./globals.css";
import "./profile.css";
import "./landing.css";
import "./studio.css";
import "./cosmic.css";

export const metadata: Metadata = {
  title: { default: "Pane", template: "%s · Pane" },
  description: "Create a personal homepage for your links with Pane.",
  metadataBase: new URL(process.env.PANE_SITE_URL || "http://localhost:3000"),
  icons: { icon: { url: "/pane-icon.svg", type: "image/svg+xml" } },
  other: { "site-kind": "software", "page-type": "software" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" data-type="software" data-radius="round" data-buttons="tonal" data-motion="live" data-ground="sky" data-scroll-behavior="smooth" suppressHydrationWarning>
    <head>
      {/* The design kit serves this stylesheet directly so its browser checker can identify it. */}
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <link rel="stylesheet" href="/assets/motion/motion.css" precedence="default"/>
    </head>
    <body>{children}<PaneIntro/></body>
  </html>;
}
