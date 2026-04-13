import { NextRequest, NextResponse } from 'next/server';
import { ImageGenerationClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const { title, description } = await request.json();

    if (!title || !description) {
      return NextResponse.json({ error: '缺少必需参数' }, { status: 400 });
    }

    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new ImageGenerationClient(config, customHeaders);

    // 构建图片生成的提示词
    const prompt = `氛围图，适合情感冲突场景的背景，场景主题：${title}，场景描述：${description}。要求：扁平化插画风格，色彩鲜明，能够体现情感冲突的氛围，适合作为卡片背景使用`;

    // 生成背景图
    const response = await client.generate({
      prompt,
      size: '600x300',
      watermark: false,
    });

    const helper = client.getResponseHelper(response);

    if (!helper.success || helper.imageUrls.length === 0) {
      throw new Error('生成背景图失败');
    }

    // 返回生成的背景图URL
    return NextResponse.json({
      backgroundImage: helper.imageUrls[0],
    });
  } catch (error) {
    console.error('生成场景背景图失败:', error);
    return NextResponse.json(
      { error: '生成场景背景图失败，请重试' },
      { status: 500 }
    );
  }
}
