import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const client = getSupabaseClient();

    // 获取所有博客文章，按创建时间倒序
    const { data: posts, error } = await client
      .from('blog_posts')
      .select('id, title, summary, slug, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`查询失败: ${error.message}`);
    }

    return NextResponse.json({
      success: true,
      posts: posts || [],
    });
  } catch (error) {
    console.error('获取博客列表失败:', error);
    return NextResponse.json(
      { error: '获取博客列表失败' },
      { status: 500 }
    );
  }
}

// 创建博客文章
export async function POST(request: NextRequest) {
  try {
    const { title, summary, content, slug } = await request.json();

    if (!title || !summary || !content || !slug) {
      return NextResponse.json(
        { error: '缺少必需参数' },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    // 检查 slug 是否已存在
    const { data: existing } = await client
      .from('blog_posts')
      .select('id')
      .eq('slug', slug)
      .limit(1);

    if (existing && existing.length > 0) {
      return NextResponse.json(
        { error: '该文章已存在' },
        { status: 400 }
      );
    }

    // 插入新文章
    const { data: result, error } = await client
      .from('blog_posts')
      .insert({
        title,
        summary,
        content,
        slug,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`插入失败: ${error.message}`);
    }

    return NextResponse.json({
      success: true,
      post: result,
    });
  } catch (error) {
    console.error('创建博客文章失败:', error);
    return NextResponse.json(
      { error: '创建博客文章失败' },
      { status: 500 }
    );
  }
}
