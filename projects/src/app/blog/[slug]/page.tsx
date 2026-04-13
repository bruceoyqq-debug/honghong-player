'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Heart, Calendar, Clock } from 'lucide-react';

interface BlogPost {
  id: number;
  title: string;
  summary: string;
  content: string;
  slug: string;
  created_at: string;
}

export default function BlogDetailPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (slug) {
      fetchPost(slug);
    }
  }, [slug]);

  const fetchPost = async (postSlug: string) => {
    try {
      const response = await fetch(`/api/blog/${postSlug}`);
      const data = await response.json();
      if (data.success) {
        setPost(data.post);
      } else {
        setNotFound(true);
      }
    } catch (error) {
      console.error('获取文章详情失败:', error);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const calculateReadTime = (content: string) => {
    const words = content.length;
    const minutes = Math.ceil(words / 500);
    return minutes;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-pink-200 border-t-pink-500"></div>
      </div>
    );
  }

  if (notFound || !post) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50">
        <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-pink-100">
          <div className="max-w-4xl mx-auto px-4 py-4">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-gray-600 hover:text-pink-500 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-medium">返回攻略列表</span>
            </Link>
          </div>
        </header>
        <div className="flex flex-col items-center justify-center py-20">
          <Heart className="w-16 h-16 text-gray-300 mb-4" />
          <p className="text-gray-500 text-lg">文章不存在</p>
          <Link
            href="/blog"
            className="mt-4 text-pink-500 hover:text-pink-600 font-medium"
          >
            返回攻略列表
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-pink-100">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-pink-500 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">返回攻略列表</span>
          </Link>
        </div>
      </header>

      {/* 文章内容 */}
      <main className="max-w-3xl mx-auto px-4 py-8">
        {/* 文章头部 */}
        <article>
          <header className="mb-8">
            {/* 标签 */}
            <div className="inline-flex items-center gap-2 bg-pink-100 text-pink-600 px-3 py-1 rounded-full text-sm font-medium mb-4">
              <Heart className="w-4 h-4" />
              情感攻略
            </div>

            {/* 标题 */}
            <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4 leading-tight">
              {post.title}
            </h1>

            {/* 摘要 */}
            <p className="text-lg text-gray-500 mb-4 italic">
              {post.summary}
            </p>

            {/* 元信息 */}
            <div className="flex items-center gap-4 text-sm text-gray-400">
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                {formatDate(post.created_at)}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                约 {calculateReadTime(post.content)} 分钟阅读
              </span>
            </div>
          </header>

          {/* 分隔线 */}
          <div className="h-px bg-gradient-to-r from-pink-200 via-purple-200 to-pink-200 mb-8"></div>

          {/* 文章正文 */}
          <div className="prose prose-lg max-w-none">
            <div className="text-gray-700 leading-relaxed whitespace-pre-line text-lg">
              {post.content}
            </div>
          </div>

          {/* 文章底部 */}
          <div className="mt-12 pt-8 border-t border-pink-100">
            <div className="bg-gradient-to-r from-pink-50 to-purple-50 rounded-2xl p-6 text-center">
              <p className="text-2xl mb-2">💕</p>
              <p className="text-gray-600 mb-4">
                觉得有用吗？快去试试这些技巧吧！
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-pink-500 to-purple-500 text-white px-6 py-3 rounded-full font-medium hover:shadow-lg hover:scale-105 transition-all"
              >
                <Heart className="w-5 h-5" />
                开始练习
              </Link>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
