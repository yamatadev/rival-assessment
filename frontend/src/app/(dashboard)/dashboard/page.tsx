'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AxiosError } from 'axios';
import { Blog } from '@/types';
import api from '@/lib/api';
import { useAuth } from '@/lib/auth';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    api
      .get<Blog[]>('/blogs')
      .then(({ data }) => setBlogs(data))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [user]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this blog post permanently?')) return;
    setDeletingId(id);
    try {
      await api.delete(`/blogs/${id}`);
      setBlogs((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      if (err instanceof AxiosError) {
        alert(err.response?.data?.message ?? 'Failed to delete');
      }
    } finally {
      setDeletingId(null);
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner />
      </div>
    );
  }

  const published = blogs.filter((b) => b.isPublished);
  const drafts = blogs.filter((b) => !b.isPublished);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-bold text-zinc-100">My Posts</h1>
          <p className="text-zinc-500 text-sm mt-1">
            {published.length} published · {drafts.length} draft{drafts.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link href="/dashboard/new" className="btn-primary flex items-center gap-2">
          <span>+</span>
          <span>New Post</span>
        </Link>
      </div>

      {blogs.length === 0 ? (
        <EmptyState message="No posts yet. Create your first one!" />
      ) : (
        <div className="space-y-3">
          {blogs.map((blog) => (
            <div
              key={blog.id}
              className="card p-5 flex items-center gap-4 hover:border-zinc-700 transition-all"
            >
              {/* Cover thumbnail */}
              {blog.coverImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={blog.coverImageUrl}
                  alt=""
                  className="w-16 h-16 rounded-xl object-cover shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-900/40 to-zinc-800 flex items-center justify-center text-2xl font-black text-zinc-600 shrink-0">
                  {blog.title[0].toUpperCase()}
                </div>
              )}

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="font-semibold text-zinc-100 truncate">{blog.title}</h2>
                  <span
                    className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium border ${
                      blog.isPublished
                        ? 'bg-emerald-900/40 text-emerald-400 border-emerald-800'
                        : 'bg-yellow-900/30 text-yellow-400 border-yellow-900'
                    }`}
                  >
                    {blog.isPublished ? 'Published' : 'Draft'}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm text-zinc-500">
                  <span>{new Date(blog.createdAt).toLocaleDateString()}</span>
                  {blog.isPublished && (
                    <Link
                      href={`/blog/${blog.slug}`}
                      className="text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      View →
                    </Link>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href={`/dashboard/${blog.id}/edit`}
                  className="btn-ghost text-sm py-1.5 px-3"
                >
                  Edit
                </Link>
                <button
                  onClick={() => handleDelete(blog.id)}
                  disabled={deletingId === blog.id}
                  className="btn-danger"
                >
                  {deletingId === blog.id ? '…' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
