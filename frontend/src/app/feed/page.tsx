import { FeedResponse } from '@/types';
import BlogCard from '@/components/BlogCard';
import Pagination from '@/components/Pagination';
import EmptyState from '@/components/EmptyState';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

async function getFeed(page: number, limit: number): Promise<FeedResponse> {
  const res = await fetch(
    `${API_URL}/public/feed?page=${page}&limit=${limit}`,
    { cache: 'no-store' },
  );
  if (!res.ok) throw new Error('Failed to fetch feed');
  return res.json() as Promise<FeedResponse>;
}

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? '1', 10) || 1);

  let feed: FeedResponse;
  try {
    feed = await getFeed(page, 10);
  } catch {
    return (
      <div className="text-center text-red-400 py-12">
        Failed to load feed. Is the backend running?
      </div>
    );
  }

  return (
    <div>
      <div className="mb-10">
        <h1 className="text-4xl font-bold text-zinc-100 mb-2">Latest Posts</h1>
        <p className="text-zinc-500">Discover stories from our community</p>
      </div>

      {feed.blogs.length === 0 ? (
        <EmptyState message="No posts published yet. Be the first to write one!" />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2">
            {feed.blogs.map((blog) => (
              <BlogCard key={blog.id} blog={blog} />
            ))}
          </div>

          {feed.totalPages > 1 && (
            <div className="mt-12">
              <Pagination
                currentPage={feed.page}
                totalPages={feed.totalPages}
                basePath="/feed"
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
