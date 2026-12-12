import "@fontsource-variable/inter";
import "./style.css";
export const metadata = {
  title: "ResearchKit — Small Tools. Better Research.",
  description: "Everything you need for everyday research, in one place.",
  manifest: (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/manifest.webmanifest",
  icons: { icon: (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/192.png" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
