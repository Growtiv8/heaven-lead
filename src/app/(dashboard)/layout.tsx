'use client';

import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ReactNode, useState } from 'react';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Redirect to login if not authenticated
  if (status === 'unauthenticated') {
    router.push('/login');
    return null;
  }

  if (status === 'loading') {
    return <div className="p-8">Loading...</div>;
  }

  const navLinks = [
    { href: '/deals', label: '📊 Deals' },
    { href: '/halo-links', label: '🔗 Halo Links' },
    { href: '/contacts', label: '👥 Contacts' },
    { href: '/contracts', label: '📋 Templates' },
    { href: '/settings', label: '⚙️ Settings' },
  ];

  return (
    <div className="flex flex-col md:flex-row h-screen bg-gray-50">
      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <h1 className="text-lg font-bold text-blue-600">Heaven Lead</h1>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 hover:bg-gray-100 rounded-lg transition"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 md:hidden z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? 'block' : 'hidden'
        } md:block md:w-64 bg-white border-r border-gray-200 shadow-sm md:shadow-none fixed md:relative inset-y-0 left-0 z-50 md:z-auto w-64 flex flex-col`}
      >
        {/* Desktop Header */}
        <div className="hidden md:block p-6 border-b border-gray-200">
          <h1 className="text-xl font-bold text-blue-600">Heaven Lead</h1>
          <p className="text-sm text-gray-500 mt-1">MVP Dashboard</p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 mt-8 space-y-2 px-4">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setSidebarOpen(false)}
              className="block px-4 py-3 rounded-lg hover:bg-blue-50 text-gray-700 hover:text-blue-600 transition font-medium"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* User Section */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 space-y-3">
          <div className="text-sm px-2">
            <p className="font-medium text-gray-900 truncate">{session?.user?.email}</p>
            <p className="text-xs text-gray-500">Account</p>
          </div>
          <button
            onClick={() => {
              setSidebarOpen(false);
              signOut({ redirect: true, callbackUrl: '/login' });
            }}
            className="w-full px-4 py-2 text-sm bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition font-medium"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto flex flex-col">
        <div className="hidden md:block bg-white border-b border-gray-200">
          <div className="px-6 md:px-8 py-4">
            <p className="text-sm text-gray-600">
              Logged in as <span className="font-medium">{session?.user?.email}</span>
            </p>
          </div>
        </div>
        <main className="flex-1 p-4 md:p-8 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
