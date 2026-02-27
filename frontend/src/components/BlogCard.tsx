import Link from 'next/link';
import { FeedBlog } from '@/types';

interface BlogCardProps {
  blog: FeedBlog;
}

function getExcerpt(blog: FeedBlog): string {
  const text = blog.summary ?? blog.content;
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > 150 ? clean.substring(0, 147) + '…' : clean;
}

function getReadTime(content: string): number {
  return Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 200));
}

function AvatarInitial({ email }: { email: string }) {
  const colors = [
    'bg-blue-600',
    'bg-purple-600',
    'bg-emerald-600',
    'bg-rose-600',
    'bg-amber-600',
  ];
  const idx = email.charCodeAt(0) % colors.length;
  return (
    <div
      className={`w-6 h-6 rounded-full ${colors[idx]} flex items-center justify-center text-[11px] font-bold text-white shrink-0`}
    >
      {email[0].toUpperCase()}
    </div>
  );
}

export default function BlogCard({ blog }: BlogCardProps) {
  const date = new Date(blog.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const readTime = getReadTime(blog.content);

  return (
    <article className="card group hover:border-zinc-700 transition-all overflow-hidden">
      {/* Cover image */}
      {blog.coverImageUrl ? (
        <Link href={`/blog/${blog.slug}`}>
          <div className="h-52 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={blog.coverImageUrl}
              alt={blog.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>
        </Link>
      ) : (
        <Link href={`/blog/${blog.slug}`}>
          <div className="h-36 bg-gradient-to-br from-blue-900/30 via-zinc-900 to-purple-900/20 flex items-center justify-center border-b border-zinc-800">
            <span className="text-5xl font-black text-zinc-700 select-none">
              {blog.title[0].toUpperCase()}
            </span>
          </div>
        </Link>
      )}

      {/* Content */}
      <div className="p-6">
        <Link href={`/blog/${blog.slug}`}>
          <h2 className="text-lg font-bold text-zinc-100 group-hover:text-blue-400 transition-colors mb-2 leading-snug">
            {blog.title}
          </h2>
        </Link>

        <p className="text-zinc-400 text-sm leading-relaxed mb-5">
          {getExcerpt(blog)}
        </p>

        {/* Meta */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-zinc-500">
            <AvatarInitial email={blog.author.email} />
            <span>{blog.author.email}</span>
            <span className="text-zinc-700">&middot;</span>
            <time dateTime={blog.createdAt}>{date}</time>
            <span className="text-zinc-700">&middot;</span>
            <span>{readTime} min read</span>
          </div>

          <div className="flex items-center gap-3 text-sm text-zinc-500">
            <span className="flex items-center gap-1">
              <span>♡</span>
              <span>{blog._count.likes}</span>
            </span>
            <span className="flex items-center gap-1">
              <span>💬</span>
              <span>{blog._count.comments}</span>
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
