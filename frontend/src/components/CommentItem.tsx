import { Comment } from '@/types';

interface CommentItemProps {
  comment: Comment;
}

export default function CommentItem({ comment }: CommentItemProps) {
  const date = new Date(comment.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="flex gap-3 py-5 border-b border-zinc-800 last:border-0">
      {/* Avatar */}
      <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-300 shrink-0">
        {comment.author.email[0].toUpperCase()}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-sm font-medium text-zinc-200">
            {comment.author.email}
          </span>
          <span className="text-zinc-600 text-xs">·</span>
          <time className="text-xs text-zinc-500" dateTime={comment.createdAt}>
            {date}
          </time>
        </div>
        <p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">
          {comment.content}
        </p>
      </div>
    </div>
  );
}
