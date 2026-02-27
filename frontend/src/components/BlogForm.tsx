'use client';

import { FormEvent, useRef, useState } from 'react';
import Link from 'next/link';
import { uploadImage } from '@/lib/api';

export interface BlogFormValues {
  title: string;
  content: string;
  isPublished: boolean;
  coverImageUrl: string | null;
}

interface BlogFormProps {
  initialValues?: Partial<BlogFormValues>;
  onSubmit: (values: BlogFormValues) => Promise<void>;
  submitLabel: string;
  isSubmitting: boolean;
  error: string | null;
  backHref?: string;
  heading: string;
}

export default function BlogForm({
  initialValues,
  onSubmit,
  submitLabel,
  isSubmitting,
  error,
  backHref = '/dashboard',
  heading,
}: BlogFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [content, setContent] = useState(initialValues?.content ?? '');
  const [isPublished, setIsPublished] = useState(
    initialValues?.isPublished ?? false,
  );
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(
    initialValues?.coverImageUrl ?? null,
  );
  const [isUploading, setIsUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImageChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const url = await uploadImage(file);
      setCoverImageUrl(url);
    } catch {
      alert('Image upload failed. Check the file size (max 5 MB) and type.');
    } finally {
      setIsUploading(false);
      // Reset file input so the same file can be re-selected
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await onSubmit({ title, content, isPublished, coverImageUrl });
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Back + heading */}
      <div className="flex items-center gap-4 mb-8">
        <Link
          href={backHref}
          className="text-zinc-500 hover:text-zinc-300 transition-colors text-sm"
        >
          ← Back
        </Link>
        <h1 className="text-2xl font-bold text-zinc-100">{heading}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Error */}
        {error !== null && (
          <div className="bg-red-900/40 border border-red-800 text-red-300 px-4 py-3 rounded-xl text-sm flex items-start gap-2">
            <span className="text-red-400 mt-0.5">⚠</span>
            <span>{error}</span>
          </div>
        )}

        {/* Title */}
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-medium text-zinc-300 mb-1.5"
          >
            Title
          </label>
          <input
            id="title"
            type="text"
            required
            minLength={3}
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-dark text-lg font-semibold"
            placeholder="Give your post a title…"
          />
        </div>

        {/* Content */}
        <div>
          <label
            htmlFor="content"
            className="block text-sm font-medium text-zinc-300 mb-1.5"
          >
            Content
          </label>
          <textarea
            id="content"
            required
            minLength={10}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={18}
            className="input-dark resize-y font-mono text-sm leading-relaxed"
            placeholder="Write your post content here…"
          />
        </div>

        {/* Cover image */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">
            Cover Image
            <span className="text-zinc-600 font-normal ml-1">
              (JPG, PNG, GIF, WebP — max 5 MB)
            </span>
          </label>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            className="hidden"
            onChange={handleImageChange}
          />

          {coverImageUrl ? (
            <div className="relative group rounded-xl overflow-hidden border border-zinc-700">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverImageUrl}
                alt="Cover preview"
                className="w-full h-52 object-cover"
              />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="bg-zinc-800 text-zinc-100 px-4 py-2 rounded-xl text-sm font-medium hover:bg-zinc-700 transition-colors"
                >
                  Change
                </button>
                <button
                  type="button"
                  onClick={() => setCoverImageUrl(null)}
                  className="bg-red-900 text-red-300 px-4 py-2 rounded-xl text-sm font-medium hover:bg-red-800 transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={isUploading}
              className="w-full border-2 border-dashed border-zinc-700 hover:border-blue-600 rounded-xl p-10 text-center transition-colors group disabled:opacity-50"
            >
              {isUploading ? (
                <div className="flex items-center justify-center gap-2 text-zinc-400">
                  <div className="w-5 h-5 border-2 border-zinc-600 border-t-blue-500 rounded-full animate-spin" />
                  <span className="text-sm">Uploading…</span>
                </div>
              ) : (
                <>
                  <div className="text-3xl mb-2 opacity-30 group-hover:opacity-50 transition-opacity">
                    🖼
                  </div>
                  <p className="text-zinc-500 text-sm group-hover:text-zinc-400 transition-colors">
                    Click to upload cover image
                  </p>
                </>
              )}
            </button>
          )}
        </div>

        {/* Publish toggle */}
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <div
            onClick={() => setIsPublished((v) => !v)}
            className={`relative w-11 h-6 rounded-full transition-colors ${
              isPublished ? 'bg-blue-600' : 'bg-zinc-700'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                isPublished ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </div>
          <span className="text-sm text-zinc-300">
            {isPublished ? 'Publish immediately' : 'Save as draft'}
          </span>
        </label>

        {/* Actions */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={isSubmitting || isUploading}
            className="btn-primary"
          >
            {isSubmitting
              ? 'Saving…'
              : isPublished
                ? submitLabel + ' & Publish'
                : submitLabel + ' Draft'}
          </button>
          <Link href={backHref} className="btn-ghost">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
