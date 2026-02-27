'use client';

import { FormEvent, useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import { Comment } from '@/types';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import CommentItem from './CommentItem';
import LoadingSpinner from './LoadingSpinner';

interface CommentSectionProps {
  blogId: string;
}

export default function CommentSection({ blogId }: CommentSectionProps) {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Comment[]>(`/blogs/${blogId}/comments`)
      .then(({ data }) => setComments(data))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [blogId]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const { data } = await api.post<Comment>(`/blogs/${blogId}/comments`, {
        content: content.trim(),
      });
      setComments((prev) => [data, ...prev]);
      setContent('');
    } catch (err) {
      if (err instanceof AxiosError && err.response) {
        const msg = err.response.data?.message;
        setError(typeof msg === 'string' ? msg : 'Failed to post comment');
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section>
      <h2 className="text-xl font-bold text-zinc-100 mb-6">
        Comments{' '}
        {comments.length > 0 && (
          <span className="text-zinc-500 font-normal text-base">
            ({comments.length})
          </span>
        )}
      </h2>

      {user ? (
        <form onSubmit={handleSubmit} className="mb-8">
          {error && (
            <div className="bg-red-900/30 border border-red-800 text-red-400 px-4 py-2 rounded-xl text-sm mb-3">
              {error}
            </div>
          )}
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share your thoughts…"
            rows={3}
            maxLength={2000}
            required
            className="input-dark resize-none text-sm mb-3"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || !content.trim()}
              className="btn-primary text-sm"
            >
              {isSubmitting ? 'Posting…' : 'Post Comment'}
            </button>
          </div>
        </form>
      ) : (
        <p className="text-sm text-zinc-500 mb-8 p-4 bg-zinc-900 border border-zinc-800 rounded-xl">
          <a href="/login" className="text-blue-400 hover:underline">
            Sign in
          </a>{' '}
          to leave a comment.
        </p>
      )}

      {isLoading ? (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      ) : comments.length === 0 ? (
        <p className="text-zinc-500 text-sm text-center py-10">
          No comments yet. Be the first to share your thoughts!
        </p>
      ) : (
        <div>
          {comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} />
          ))}
        </div>
      )}
    </section>
  );
}
