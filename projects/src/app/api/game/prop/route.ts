import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { TTSClient } from 'coze-coding-dev-sdk';
import { scenarioDetails } from '@/data/scenarios-detail';
import { Prop, PropType, VoiceType, EmotionState } from '@/types/game';
import { cleanDialogueText } from '@/lib/text-cleaner';
import { props } from '@/data/props';

// 映射用户选择的声音到 TTS speaker
const voiceTypeToSpeaker: Record<string, string> = {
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

// 映射情绪状态到中文
const emotionStateToChinese: Record<EmotionState, string> = {
  'very-angry': '非常生气',
  'angry': '生气',
  'softening': '软化',
  'forgiven': '原谅',
};

export async function POST(request: NextRequest) {
  try {
    const { gameState, propType } = await request.json();

    if (!gameState || !propType) {
      return NextResponse.json({ error: '缺少必需参数' }, { status: 400 });
    }

    // 查找道具配置
    const prop = props.find((p) => p.id === propType);
    if (!prop) {
      return NextResponse.json({ error: '无效的道具' }, { status: 400 });
    }

    // 初始化客户端
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const llmClient = new LLMClient(config, customHeaders);
    const ttsClient = new TTSClient(config, customHeaders);

    // 计算新分数
    const newAffectionScore = gameState.affectionScore + prop.scoreBonus;
    const nextRound = gameState.currentRound + 1;

    // 检查是否挽回成功（分数 >= -50）
    const isRecovered = newAffectionScore >= -50;

    // 根据新好感度确定情绪状态
    let currentEmotion: EmotionState;
    if (newAffectionScore < 0) {
      currentEmotion = 'very-angry';
    } else if (newAffectionScore < 30) {
      currentEmotion = 'angry';
    } else if (newAffectionScore < 60) {
      currentEmotion = 'softening';
    } else {
      currentEmotion = 'forgiven';
    }

    // 获取场景描述
    const scenarioDescription = scenarioDetails[gameState.scenarioId] || '';
    const partnerGender = gameState.gender === 'female' ? '女朋友' : '男朋友';
    const selfGender = gameState.gender === 'female' ? '男朋友' : '女朋友';

    // 构建对话历史
    const conversationHistory = gameState.messages.map((msg: any) => ({
      role: msg.role === 'ai' ? 'assistant' : 'user',
      content: msg.content,
    }));

    // 构建系统提示词
    const systemPrompt = `你是一个专业的情感指导游戏AI。你扮演生气的${partnerGender}，用户需要通过选择回应来哄好你。

## 当前场景：
${scenarioDescription}

## 角色设定：
- 你现在是${emotionStateToChinese[currentEmotion]}的${partnerGender}
- 当前好感度：${newAffectionScore}分
- 当前情绪状态：${emotionStateToChinese[currentEmotion]}
- 用户刚刚使用了"${prop.name}"道具来挽回你

## 游戏规则：
1. 如果好感度提升到80分以上，用户成功哄好对象
2. 如果好感度降到-50以下，立即失败
3. 对方的话必须连贯，模拟真实对话

## 输出格式要求（严格JSON格式）：
\`\`\`json
{
  "message": "你对道具的回应",
  "emotion": "angry",
  "options": [
    {"id": "opt1", "text": "选项1内容", "scoreChange": 5},
    {"id": "opt2", "text": "选项2内容", "scoreChange": 10},
    {"id": "opt3", "text": "选项3内容", "scoreChange": -5},
    {"id": "opt4", "text": "选项4内容", "scoreChange": -10},
    {"id": "opt5", "text": "选项5内容（搞笑离谱）", "scoreChange": -20},
    {"id": "opt6", "text": "选项6内容（搞笑离谱）", "scoreChange": -30}
  ]
}
\`\`\`

## 选项设计要求：
- 总共6个选项：2个好选项（加分），4个坏选项（减分）
- 好选项：真诚道歉/具体弥补方案/提起共同回忆等，加5到20分
- 坏选项包含：
  - 1-2个普通减分（敷衍、转移话题、找借口），减5到10分
  - 2-3个奇葩搞笑选项（离谱到好笑），减15到30分
- 选项内容要符合场景，搞笑选项要足够离谱搞笑
- 顺序随机打乱，不要固定顺序

## 情绪状态说明：
- very-angry：非常生气，冷暴力或激烈质问
- angry：生气，但愿意听你说
- softening：软化，嘴上生气但语气缓和
- forgiven：原谅了，但还要你保证不再犯

## 重要约束：
- 不要重复之前的对话内容
- 不要在选项中透露分数变化
- 不要在选项中直接告诉用户哪个是好选项
- 对方说的话要连贯，符合对话逻辑
- 保持"试错学习"的教育价值
- 不要生成任何NSFW、不健康关系模式的内容`;

    // 构建用户提示词
    const userPrompt = `用户${selfGender}使用了"${prop.name}"（${prop.description}），${prop.aiReaction}。

现在好感度变成了${newAffectionScore}分，你的情绪是${emotionStateToChinese[currentEmotion]}。

请根据道具类型和当前情绪，生成你的回应和6个新的回应选项。注意：
1. 回应要体现出你对道具的反应（惊喜、感动、稍微软化等）
2. 情绪要符合当前好感度
3. 选项要多样化，既有正确的沟通方式，也有搞笑的错误方式`;

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...conversationHistory,
      { role: 'user' as const, content: userPrompt },
    ];

    // 调用 LLM 生成对话
    const llmResponse = await llmClient.invoke(messages, {
      temperature: 0.8,
      model: 'doubao-seed-1-8-251228',
    });

    // 解析 JSON 响应
    let jsonMatch = llmResponse.content.match(/```json\s*([\s\S]*?)\s*```/);
    if (!jsonMatch) {
      jsonMatch = llmResponse.content.match(/\{[\s\S]*\}/);
    }

    if (!jsonMatch) {
      throw new Error('无法解析AI响应');
    }

    const result = JSON.parse(jsonMatch[1]);

    // 生成语音
    let audioUrl: string | null = null;
    try {
      const speaker = voiceTypeToSpeaker[gameState.voiceType];
      // 清理对话文本，移除场景描述和动作描述
      const dialogueText = cleanDialogueText(result.message);
      const ttsResponse = await ttsClient.synthesize({
        uid: `game-${gameState.scenarioId}-${Date.now()}`,
        text: dialogueText,
        speaker,
        audioFormat: 'mp3',
        speechRate: 0,
      });
      audioUrl = ttsResponse.audioUri;
    } catch (ttsError) {
      console.error('TTS生成失败:', ttsError);
      // 继续执行，不阻断游戏
    }

    // 返回响应
    return NextResponse.json({
      message: {
        id: `ai-${Date.now()}`,
        role: 'ai',
        content: result.message,
        emotionState: result.emotion || currentEmotion,
        timestamp: Date.now(),
        audioUrl: audioUrl || undefined,
      },
      options: result.options || [],
      scoreChange: prop.scoreBonus,
      isGameOver: false,
      audioUrl,
    });
  } catch (error) {
    console.error('使用道具失败:', error);
    return NextResponse.json(
      { error: '使用道具失败，请重试' },
      { status: 500 }
    );
  }
}
