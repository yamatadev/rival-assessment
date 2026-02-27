'use client';

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';

export default function Navbar() {
  const { user, logout, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    logout();
    router.push('/feed');
  };

  const isActive = (path: string) =>
    pathname.startsWith(path)
      ? 'text-white'
      : 'text-zinc-400 hover:text-zinc-100';

  return (
    <nav className="bg-zinc-900/80 backdrop-blur-md border-b border-zinc-800 sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Brand */}
        <Link
          href="/feed"
          className="text-xl font-bold bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent"
        >
          Rival Blog
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-6">
          <Link
            href="/feed"
            className={`text-sm font-medium transition-colors ${isActive('/feed')}`}
          >
            Feed
          </Link>

          {!isLoading && (
            <>
              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    className={`text-sm font-medium transition-colors ${isActive('/dashboard')}`}
                  >
                    Dashboard
                  </Link>
                  <div className="flex items-center gap-3 pl-2 border-l border-zinc-800">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white">
                        {user.email[0].toUpperCase()}
                      </div>
                      <span className="text-sm text-zinc-400 hidden sm:block">
                        {user.email}
                      </span>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="text-sm text-zinc-400 hover:text-zinc-100 transition-colors"
                    >
                      Logout
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-3">
                  <Link
                    href="/login"
                    className="text-sm text-zinc-400 hover:text-zinc-100 transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    className="btn-primary text-sm py-1.5 px-4"
                  >
                    Register
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
