import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    if (!slug) {
      return NextResponse.json(
        { error: '缺少文章 slug' },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    // 查询指定 slug 的文章
    const { data: posts, error } = await client
      .from('blog_posts')
      .select('*')
      .eq('slug', slug)
      .limit(1);

    if (error) {
      throw new Error(`查询失败: ${error.message}`);
    }

    if (!posts || posts.length === 0) {
      return NextResponse.json(
        { error: '文章不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      post: posts[0],
    });
  } catch (error) {
    console.error('获取博客文章详情失败:', error);
    return NextResponse.json(
      { error: '获取博客文章详情失败' },
      { status: 500 }
    );
  }
}
