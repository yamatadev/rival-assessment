'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AxiosError } from 'axios';
import { Blog } from '@/types';
import api from '@/lib/api';
import BlogForm, { BlogFormValues } from '@/components/BlogForm';

export default function NewBlogPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (values: BlogFormValues) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const { data } = await api.post<Blog>('/blogs', {
        title: values.title,
        content: values.content,
        isPublished: values.isPublished,
        coverImageUrl: values.coverImageUrl ?? undefined,
      });
      router.push(values.isPublished ? `/blog/${data.slug}` : '/dashboard');
    } catch (err) {
      if (err instanceof AxiosError && err.response) {
        const msg = err.response.data?.message;
        setError(
          Array.isArray(msg) ? msg.join(', ') : typeof msg === 'string' ? msg : 'Failed to create post',
        );
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BlogForm
      heading="New Post"
      submitLabel="Save"
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
      error={error}
    />
  );
}
