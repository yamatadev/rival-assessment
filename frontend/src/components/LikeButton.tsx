'use client';

import { useState } from 'react';
import { AxiosError } from 'axios';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';

interface LikeButtonProps {
  blogId: string;
  initialCount: number;
  initialLiked: boolean;
}

export default function LikeButton({
  blogId,
  initialCount,
  initialLiked,
}: LikeButtonProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [isLoading, setIsLoading] = useState(false);

  const handleToggle = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    if (isLoading) return;

    const prevLiked = liked;
    const prevCount = count;
    setLiked(!liked);
    setCount(liked ? count - 1 : count + 1);
    setIsLoading(true);

    try {
      if (prevLiked) {
        const { data } = await api.delete<{ liked: boolean; likeCount: number }>(`/blogs/${blogId}/like`);
        setLiked(data.liked);
        setCount(data.likeCount);
      } else {
        const { data } = await api.post<{ liked: boolean; likeCount: number }>(`/blogs/${blogId}/like`);
        setLiked(data.liked);
        setCount(data.likeCount);
      }
    } catch (err) {
      setLiked(prevLiked);
      setCount(prevCount);
      if (err instanceof AxiosError && err.response?.status === 409) {
        setLiked(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleToggle}
      disabled={isLoading}
      aria-label={liked ? 'Unlike' : 'Like'}
      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-all active:scale-95 ${
        liked
          ? 'bg-red-900/30 border-red-800 text-red-400 hover:bg-red-900/50'
          : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100'
      } disabled:opacity-50`}
    >
      <span className="text-base">{liked ? '♥' : '♡'}</span>
      <span>{count}</span>
    </button>
  );
}
