import { Link } from 'react-router-dom';
import { LogoMark } from '@/components/ui/logo';

interface FooterColumn {
  heading: string;
  /** `internal` links route in-app; the rest are still placeholder anchors. */
  links: { label: string; href: string; internal?: boolean }[];
}

const COLUMNS: FooterColumn[] = [
  {
    heading: 'Product',
    links: [
      { label: 'Features', href: '#features' },
      { label: 'Pricing', href: '#pricing' },
      { label: 'Live demo', href: '#demo' },
      { label: 'FAQ', href: '#faq' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'About', href: '#' },
      { label: 'Contact', href: '/contact', internal: true },
      { label: 'Blog', href: '#' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Privacy', href: '#' },
      { label: 'Terms', href: '#' },
      { label: 'Security & HIPAA', href: '#' },
    ],
  },
];

export default function LandingFooter() {
  return (
    <footer className="border-t border-border2 bg-bg2">
      <div className="mx-auto max-w-[1180px] px-5 pb-10 pt-14 md:px-8 wide:pt-[60px]">
        <div className="grid gap-10 sm:grid-cols-2 wide:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <Link to="/" className="mb-4 flex items-center gap-2.5" aria-label="Receptrix home">
              <LogoMark size={26} />
              <span className="text-[18px] font-bold text-ink">Receptrix</span>
            </Link>
            <p className="max-w-[280px] text-[14px] leading-[1.6] text-ink2">
              The always-on front desk for dental practices. Answer every call, book every
              appointment.
            </p>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.heading}>
              <h4 className="mb-3.5 text-[13px] font-bold text-ink">{column.heading}</h4>
              <div className="flex flex-col gap-2.5">
                {column.links.map((link) =>
                  link.internal ? (
                    <Link
                      key={link.label}
                      to={link.href}
                      className="text-[13.5px] text-ink2 hover:text-ink"
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <a
                      key={link.label}
                      href={link.href}
                      className="text-[13.5px] text-ink2 hover:text-ink"
                    >
                      {link.label}
                    </a>
                  )
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-11 flex flex-col items-center gap-4 border-t border-border2 pt-6 sm:flex-row sm:justify-between">
          <p className="text-[12px] text-ink3">© 2026 Receptrix. All rights reserved.</p>
          <div className="flex gap-[18px]">
            <a href="#" aria-label="Receptrix on X" className="text-ink3 hover:text-ink2">
              <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <a href="#" aria-label="Receptrix on LinkedIn" className="text-ink3 hover:text-ink2">
              <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
