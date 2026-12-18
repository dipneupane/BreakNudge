import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: `${site.extensionName} — ${site.tagline}`,
  description: site.description,
  icons: {
    icon: [
      {
        url:
          "data:image/svg+xml," +
          encodeURIComponent(
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#4f46e5"/><circle cx="16" cy="16" r="7" fill="none" stroke="white" stroke-width="4.5"/></svg>`
          ),
      },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="container">
            <Link href="/" className="brand">
              <span className="brand-logo">
                <svg viewBox="0 0 32 32" width="60%" height="60%" aria-hidden="true"><circle cx="16" cy="16" r="10" fill="none" stroke="#fff" strokeWidth="6" /></svg>
              </span>
              {site.extensionName}
            </Link>
            <nav className="nav">
              <Link href="/#features" data-hide-mobile>
                Features
              </Link>
              <Link href="/#how" data-hide-mobile>
                How it works
              </Link>
              <a
                className="btn btn-primary btn-sm"
                href={site.chromeStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Add to Chrome
              </a>
            </nav>
          </div>
        </header>

        <main>{children}</main>

        <footer className="site-footer">
          <div className="container footer-inner">
            <div>
              <Link href="/" className="brand" style={{ fontSize: 16 }}>
                <span className="brand-logo" style={{ width: 28, height: 28 }}>
                  <svg viewBox="0 0 32 32" width="60%" height="60%" aria-hidden="true"><circle cx="16" cy="16" r="10" fill="none" stroke="#fff" strokeWidth="6" /></svg>
                </span>
                {site.extensionName}
              </Link>
            </div>
            <div className="footer-links">
              <Link href="/#features">Features</Link>
              <Link href="/privacy">Privacy Policy</Link>
              <a href={`mailto:${site.email}`}>Contact</a>
            </div>
            <div className="footer-copy">
              © {new Date().getFullYear()}{" "}
              <a href={site.developerUrl} target="_blank" rel="noopener noreferrer">
                {site.developer}
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
