"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cloud, BookOpen, Bookmark, GitCompareArrows, Sliders } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Advisor", icon: Sliders },
  { href: "/how-we-decide", label: "How We Decide", icon: BookOpen },
  { href: "/scenarios", label: "Saved Scenarios", icon: Bookmark },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-sky-600 to-blue-700 flex items-center justify-center shadow-sm group-hover:shadow transition">
            <Cloud className="h-5 w-5 text-white" strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <div className="text-base font-bold tracking-tight text-slate-900 flex items-center gap-1.5">
              CloudWise
              <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                P2
              </span>
            </div>
            <div className="text-[11px] text-slate-500 hidden sm:block">
              ABES Cloud Service &amp; Cost Advisor
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto py-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                  active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
