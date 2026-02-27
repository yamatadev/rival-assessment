import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { PublicBlog } from '@/types';
import LikeButton from '@/components/LikeButton';
import CommentSection from '@/components/CommentSection';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

async function getBlog(slug: string, token?: string): Promise<PublicBlog | null> {
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}/public/blogs/${slug}`, {
    headers,
    cache: 'no-store',
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Failed to fetch blog');
  return res.json() as Promise<PublicBlog>;
}

function getReadTime(content: string): number {
  return Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 200));
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const token = cookieStore.get('accessToken')?.value;

  const blog = await getBlog(slug, token);
  if (!blog) notFound();

  const date = new Date(blog.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const readTime = getReadTime(blog.content);

  return (
    <article className="max-w-3xl mx-auto">
      {/* Cover image */}
      {blog.coverImageUrl && (
        <div className="rounded-2xl overflow-hidden mb-10 h-72 sm:h-96">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={blog.coverImageUrl}
            alt={blog.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Header */}
      <header className="mb-10">
        <h1 className="text-4xl sm:text-5xl font-bold text-zinc-100 mb-6 leading-tight">
          {blog.title}
        </h1>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center font-bold text-white">
            {blog.author.email[0].toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-200">{blog.author.email}</p>
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <time dateTime={blog.createdAt}>{date}</time>
              <span>·</span>
              <span>{readTime} min read</span>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="mb-12">
        <p className="text-zinc-300 text-lg leading-[1.9] whitespace-pre-wrap">
          {blog.content}
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-4 py-6 border-y border-zinc-800 mb-12">
        <LikeButton
          blogId={blog.id}
          initialCount={blog._count.likes}
          initialLiked={blog.hasLiked}
        />
        <span className="text-sm text-zinc-500">
          {blog._count.comments} comment{blog._count.comments !== 1 ? 's' : ''}
        </span>
      </div>

      <CommentSection blogId={blog.id} />
    </article>
  );
}
