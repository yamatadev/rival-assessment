export interface User {
  id: string;
  email: string;
}

export interface Blog {
  id: string;
  userId: string;
  title: string;
  slug: string;
  content: string;
  summary: string | null;
  coverImageUrl: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Author {
  id: string;
  email: string;
}

export interface BlogCounts {
  likes: number;
  comments: number;
}

export interface FeedBlog {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  content: string;
  coverImageUrl: string | null;
  createdAt: string;
  author: Author;
  _count: BlogCounts;
}

export interface PublicBlog {
  id: string;
  title: string;
  slug: string;
  content: string;
  summary: string | null;
  coverImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  author: Author;
  _count: BlogCounts;
  hasLiked: boolean;
}

export interface Comment {
  id: string;
  content: string;
  createdAt: string;
  author: Author;
}

export interface FeedResponse {
  blogs: FeedBlog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: User;
}
