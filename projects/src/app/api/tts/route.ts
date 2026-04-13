import { NextRequest, NextResponse } from 'next/server';
import { TTSClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { VoiceType } from '@/types/game';

// 映射用户选择的声音到 TTS speaker
const voiceTypeToSpeaker: Record<VoiceType, string> = {
  'gentle-female': 'zh_female_xiaohe_uranus_bigtts',
  'cool-female': 'zh_female_meilinvyou_saturn_bigtts',
  'cute-female': 'saturn_zh_female_keainvsheng_tob',
  'sweet-female': 'zh_female_xiaohe_uranus_bigtts',
  'mature-female': 'zh_female_meilinvyou_saturn_bigtts',
  'lively-female': 'saturn_zh_female_keainvsheng_tob',
  'gentle-young-female': 'zh_female_xiaohe_uranus_bigtts',
  'elegant-female': 'zh_female_meilinvyou_saturn_bigtts',
  'deep-male': 'zh_male_dayi_saturn_bigtts',
  'gentle-male': 'zh_male_m191_uranus_bigtts',
  'cool-male': 'zh_male_dayi_saturn_bigtts',
  'sunshine-male': 'zh_male_m191_uranus_bigtts',
  'mature-male': 'zh_male_dayi_saturn_bigtts',
  'humorous-male': 'zh_male_m191_uranus_bigtts',
  'calm-male': 'zh_male_dayi_saturn_bigtts',
  'warm-male': 'zh_male_m191_uranus_bigtts',
};

// 试听文本
const sampleTexts: Record<VoiceType, string> = {
  'gentle-female': '你好，我是你的对象。你现在还记得今天是什么日子吗？',
  'cool-female': '你还有什么话好说的？我真的受够了！',
  'cute-female': '哼，你居然忘了这么重要的事情，罚你今天给我买奶茶！',
  'sweet-female': '亲爱的，你终于来了，我好想你呀~',
  'mature-female': '这种事情不应该发生，我们需要冷静地谈谈。',
  'lively-female': '哎呀，你太坏了！不过看在你这么诚恳的份上，原谅你了~',
  'gentle-young-female': '对不起，我不该发脾气，但你要理解我的感受。',
  'elegant-female': '我认为我们需要重新审视我们之间的沟通方式。',
  'deep-male': '我在乎你，但你不能这样对我，我们需要好好谈谈。',
  'gentle-male': '宝贝，别生气了好不好？我错了，下次一定记得。',
  'cool-male': '行，我知道错了，你还要怎么样？',
  'sunshine-male': '哈哈，别生气嘛，开心一点！我请你吃饭好不好？',
  'mature-male': '这种行为确实不合适，希望你能理解我的立场。',
  'humorous-male': '哎呀，我都道歉了，给个面子呗！下次我一定改！',
  'calm-male': '我们先冷静一下，等情绪平复了再讨论这个问题。',
  'warm-male': '我知道你很难过，让我来安慰你，一切都好说。',
};

export async function POST(request: NextRequest) {
  try {
    const { voiceType } = await request.json();

    if (!voiceType) {
      return NextResponse.json({ error: '缺少voiceType参数' }, { status: 400 });
    }

    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const ttsClient = new TTSClient(config, customHeaders);

    // 获取对应的speaker
    const speaker = voiceTypeToSpeaker[voiceType as VoiceType];
    const text = sampleTexts[voiceType as VoiceType] || '你好，我是你的对象。';

    // 生成语音
    const response = await ttsClient.synthesize({
      uid: `preview-${voiceType}-${Date.now()}`,
      text,
      speaker,
      audioFormat: 'mp3',
      speechRate: 0,
    });

    return NextResponse.json({
      audioUrl: response.audioUri,
      text,
    });
  } catch (error) {
    console.error('生成试听语音失败:', error);
    return NextResponse.json(
      { error: '生成试听语音失败，请重试' },
      { status: 500 }
    );
  }
}
