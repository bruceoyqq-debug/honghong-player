import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 博客文章配置
const blogPostsConfig = [
  {
    title: '吵架之后的黄金 30 分钟',
    slug: 'golden-30-minutes-after-argument',
    summary: '吵架后如何利用黄金时间修复感情？教你把握最佳时机，让矛盾不再升级。',
    prompt: `请为这篇恋爱攻略文章生成内容：
标题：吵架之后的黄金 30 分钟

要求：
1. 风格轻松幽默，像和朋友聊天
2. 300-500字
3. 内容要实用，有具体建议
4. 包含一些小技巧和注意事项
5. 结尾要有温暖的收尾

主题是关于：吵架后如何利用黄金30分钟修复感情，包括：
- 为什么是30分钟？
- 这段时间应该做什么/不应该做什么
- 如何正确道歉和沟通
- 避免踩雷`,
  },
  {
    title: '为什么「你说得对」是最烂的回复',
    slug: 'why-you-are-right-is-worst-response',
    summary: '你以为敷衍认同能平息战火？大错特错！这种回复可能是感情杀手。',
    prompt: `请为这篇恋爱攻略文章生成内容：
标题：为什么「你说得对」是最烂的回复

要求：
1. 风格轻松幽默，像和朋友聊天
2. 300-500字
3. 内容要实用，有具体建议
4. 包含一些小技巧和注意事项
5. 结尾要有温暖的收尾

主题是关于：为什么敷衍的认同（如"你说得对"）是恋爱中的大忌，以及：
- 这种回复为什么会让对方更生气
- 对方真正想要的是什么
- 正确的回应方式是什么
- 如何真正理解对方的感受`,
  },
  {
    title: '道歉的正确打开方式',
    slug: 'the-right-way-to-apologize',
    summary: '一句"对不起"可能换来更大的白眼？道歉也是需要技巧的。',
    prompt: `请为这篇恋爱攻略文章生成内容：
标题：道歉的正确打开方式

要求：
1. 风格轻松幽默，像和朋友聊天
2. 300-500字
3. 内容要实用，有具体建议
4. 包含一些小技巧和注意事项
5. 结尾要有温暖的收尾

主题是关于：如何正确地道歉，包括：
- 为什么有些人道歉反而火上浇油
- 道歉的正确步骤
- 常见的道歉雷区
- 如何让对方感受到你的诚意`,
  },
];

export async function POST(request: NextRequest) {
  try {
    const { apiKey, onlyGenerate } = await request.json().catch(() => ({}));

    const config = apiKey ? new Config({ apiKey }) : new Config();
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const client = new LLMClient(config, customHeaders);

    const generatedPosts: Array<{
      title: string;
      summary: string;
      content: string;
      slug: string;
    }> = [];

    console.log('开始生成博客文章...');

    for (const postConfig of blogPostsConfig) {
      console.log(`生成文章: ${postConfig.title}`);

      const response = await client.invoke(
        [{ role: 'user', content: postConfig.prompt }],
        { temperature: 0.8 }
      );

      generatedPosts.push({
        title: postConfig.title,
        summary: postConfig.summary,
        content: response.content.trim(),
        slug: postConfig.slug,
      });

      console.log(`完成: ${postConfig.title}`);
    }

    // 如果不是只生成模式，则保存到数据库
    if (!onlyGenerate) {
      console.log('保存文章到数据库...');

      const supabase = getSupabaseClient();

      for (const post of generatedPosts) {
        // 检查是否已存在
        const { data: existing } = await supabase
          .from('blog_posts')
          .select('id')
          .eq('slug', post.slug)
          .limit(1);

        if (!existing || existing.length === 0) {
          const { error } = await supabase
            .from('blog_posts')
            .insert({
              title: post.title,
              summary: post.summary,
              content: post.content,
              slug: post.slug,
            });

          if (error) {
            console.error(`保存失败: ${post.title}`, error);
          } else {
            console.log(`已保存: ${post.title}`);
          }
        } else {
          console.log(`已存在，跳过: ${post.title}`);
        }
      }

      console.log('博客文章初始化完成！');
    }

    return NextResponse.json({
      success: true,
      posts: generatedPosts,
      message: onlyGenerate ? '文章已生成' : '文章已生成并保存到数据库',
    });
  } catch (error) {
    console.error('初始化博客文章失败:', error);
    return NextResponse.json(
      { error: '初始化博客文章失败', details: String(error) },
      { status: 500 }
    );
  }
}
