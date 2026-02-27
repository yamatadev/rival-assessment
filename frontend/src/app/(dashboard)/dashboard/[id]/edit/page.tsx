'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { AxiosError } from 'axios';
import { Blog } from '@/types';
import api from '@/lib/api';
import BlogForm, { BlogFormValues } from '@/components/BlogForm';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function EditBlogPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [blog, setBlog] = useState<Blog | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api
      .get<Blog>(`/blogs/${id}`)
      .then(({ data }) => setBlog(data))
      .catch(() => setError('Failed to load blog post'))
      .finally(() => setIsLoading(false));
  }, [id]);

  const handleSubmit = async (values: BlogFormValues) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const { data } = await api.patch<Blog>(`/blogs/${id}`, {
        title: values.title,
        content: values.content,
        isPublished: values.isPublished,
        // Send null to remove image, string to set, undefined to leave unchanged
        coverImageUrl: values.coverImageUrl,
      });
      router.push(values.isPublished ? `/blog/${data.slug}` : '/dashboard');
    } catch (err) {
      if (err instanceof AxiosError && err.response) {
        const msg = err.response.data?.message;
        setError(
          Array.isArray(msg) ? msg.join(', ') : typeof msg === 'string' ? msg : 'Failed to update post',
        );
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner />
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="text-center py-20 text-red-400">
        {error ?? 'Blog post not found'}
      </div>
    );
  }

  return (
    <BlogForm
      heading="Edit Post"
      submitLabel="Save"
      initialValues={{
        title: blog.title,
        content: blog.content,
        isPublished: blog.isPublished,
        coverImageUrl: blog.coverImageUrl,
      }}
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
      error={error}
    />
  );
}
