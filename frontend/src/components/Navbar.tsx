import React, { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ChevronDown, Search } from 'lucide-react';
import type { SiteMeta } from '../types';

interface NavbarProps {
  siteMeta?: SiteMeta | null;
  onOpenSearch: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ siteMeta, onOpenSearch }) => {
  const { pathname } = useLocation();
  const [openMenu, setOpenMenu] = useState<'work' | 'hobby' | null>(null);

  const isWorkActive = pathname.startsWith('/projects');
  const isWritingActive = pathname.startsWith('/writing') || pathname.startsWith('/articles');
  const isHobbyActive = pathname.startsWith('/bookshelf') || pathname.startsWith('/gallery');

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-[49px] bg-black/90 backdrop-blur-md border-b border-white/[0.06]">
      <div className="max-w-3xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        {/* Left: Brand */}
        <Link
          to="/"
          className="text-sm font-medium text-white hover:text-white/80 transition-colors tracking-tight"
        >
          {siteMeta?.name || 'Rohan Ghalib'}
        </Link>

        {/* Right: Search + Dropdowns */}
        <nav className="flex items-center gap-5 text-[13px] text-[#d4d4d4]">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search"
            title="Search (⌘K)"
            className="text-white/50 hover:text-white transition-colors cursor-pointer p-1"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Work dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenMenu('work')}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'work' ? null : 'work')}
              className={`flex items-center gap-1 py-2 transition-colors cursor-pointer ${
                isWorkActive ? 'text-[#6366f1]' : 'hover:text-white'
              }`}
            >
              <span>Work</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-white/40 transition-transform duration-200 ${
                  openMenu === 'work' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openMenu === 'work' && (
              <div className="absolute right-0 top-full pt-1 w-44">
                <div className="rounded-lg border border-white/[0.08] bg-zinc-950 p-1 shadow-xl">
                  <Link
                    to="/projects"
                    onClick={() => setOpenMenu(null)}
                    className="block rounded-md px-3 py-1.5 text-[13px] text-[#d4d4d4] hover:bg-white/[0.04] hover:text-white transition-colors"
                  >
                    Projects
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Writing link */}
          <Link
            to="/writing"
            className={`py-2 transition-colors ${
              isWritingActive ? 'text-[#6366f1]' : 'hover:text-white'
            }`}
          >
            Writing
          </Link>

          {/* Hobby dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenMenu('hobby')}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'hobby' ? null : 'hobby')}
              className={`flex items-center gap-1 py-2 transition-colors cursor-pointer ${
                isHobbyActive ? 'text-[#6366f1]' : 'hover:text-white'
              }`}
            >
              <span>Hobby</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-white/40 transition-transform duration-200 ${
                  openMenu === 'hobby' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openMenu === 'hobby' && (
              <div className="absolute right-0 top-full pt-1 w-44">
                <div className="rounded-lg border border-white/[0.08] bg-zinc-950 p-1 shadow-xl">
                  <Link
                    to="/bookshelf"
                    onClick={() => setOpenMenu(null)}
                    className="block rounded-md px-3 py-1.5 text-[13px] text-[#d4d4d4] hover:bg-white/[0.04] hover:text-white transition-colors"
                  >
                    Bookshelf
                  </Link>
                  <Link
                    to="/gallery"
                    onClick={() => setOpenMenu(null)}
                    className="block rounded-md px-3 py-1.5 text-[13px] text-[#d4d4d4] hover:bg-white/[0.04] hover:text-white transition-colors"
                  >
                    Photos
                  </Link>
                </div>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
};
