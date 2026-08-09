import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Logo } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';

const LINKS = [
  { href: '#how', label: 'How it works' },
  { href: '#demo', label: 'Live demo' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
];

export default function LandingNav() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 border-b border-border2 bg-nav-bg backdrop-blur-[14px]">
      <div className="mx-auto flex max-w-[1180px] items-center justify-between px-5 py-[15px] md:px-8">
        <Link to="/" aria-label="Receptrix home">
          <Logo size={30} />
        </Link>

        <div className="hidden gap-[30px] wide:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[14px] font-medium text-ink2 transition-colors hover:text-ink"
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-3.5">
          <ThemeToggle />
          <Link
            to="/signin"
            className="hidden text-[14px] font-semibold text-ink hover:opacity-80 wide:block"
          >
            Sign in
          </Link>
          {/* ink-on-surface rather than the brand blue, so it stays legible in both themes. */}
          <Link
            to="/contact"
            className="rx-press hidden rounded-chip bg-ink px-[18px] py-2.5 text-[14px] font-semibold text-surface hover:opacity-90 wide:block"
          >
            Book a demo
          </Link>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            className="inline-flex size-[42px] items-center justify-center rounded-field border border-border bg-surface text-ink wide:hidden"
          >
            {open ? <X className="size-[18px]" /> : <Menu className="size-[18px]" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border2 bg-surface px-5 py-4 wide:hidden">
          <div className="flex flex-col gap-1">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-field px-3 py-3 text-[15px] font-medium text-ink2 hover:bg-surface2"
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/signin"
              className="rounded-field px-3 py-3 text-[15px] font-semibold text-ink hover:bg-surface2"
            >
              Sign in
            </Link>
            <Link
              to="/contact"
              onClick={() => setOpen(false)}
              className="rx-press mt-2 rounded-chip bg-ink px-4 py-3.5 text-center text-[15px] font-semibold text-surface"
            >
              Book a demo
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
