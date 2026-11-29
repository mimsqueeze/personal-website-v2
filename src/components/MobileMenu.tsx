import { useState } from "react";
import { Menu, X, FileText } from "lucide-react";

interface Props {
  currentPath: string;
  resumePath: string;
}

const links = [
  { label: "Home", href: "/" },
  { label: "Work", href: "/work" },
  { label: "Projects", href: "/projects" },
  { label: "Personal", href: "/personal" },
];

export default function MobileMenu({ currentPath, resumePath }: Props) {
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? currentPath === "/" : currentPath.startsWith(href);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-surface text-ink transition-colors hover:border-hairline-strong"
      >
        {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-hairline bg-surface p-2 shadow-lg">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive(link.href)
                    ? "bg-subtle text-ink"
                    : "text-ink-secondary hover:bg-subtle/70 hover:text-ink"
                }`}
              >
                {link.label}
              </a>
            ))}
            <div className="my-1 border-t border-hairline" />
            <a
              href={resumePath}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-accent transition-colors hover:bg-accent-soft"
            >
              <FileText className="h-4 w-4" />
              Resume PDF
            </a>
          </nav>
        </div>
      )}
    </div>
  );
}
