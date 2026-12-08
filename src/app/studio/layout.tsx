export const metadata = { title: "Erga Omnes admin", robots: { index: false, follow: false } };

export default function StudioRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
