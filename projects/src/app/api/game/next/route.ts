import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { TTSClient } from 'coze-coding-dev-sdk';
import { scenarioDetails } from '@/data/scenarios-detail';
import { GameState, VoiceType, EmotionState } from '@/types/game';
import { cleanDialogueText } from '@/lib/text-cleaner';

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
    const { gameState, selectedOptionId, customText } = await request.json();

    if (!gameState) {
      return NextResponse.json({ error: '缺少必需参数' }, { status: 400 });
    }

    // 判断是选择选项模式还是自定义回复模式
    const isCustomReply = !!customText;
    if (!isCustomReply && !selectedOptionId) {
      return NextResponse.json({ error: '缺少必需参数' }, { status: 400 });
    }

    let userText = '';
    let scoreChange = 0;

    if (isCustomReply) {
      // 自定义回复模式：使用AI评估用户回复并给出分数
      userText = customText;
      scoreChange = await evaluateCustomReply(customText, gameState);
    } else {
      // 选择选项模式：使用预设选项的分数
      const selectedOption = gameState.currentOptions.find((opt: { id: string }) => opt.id === selectedOptionId);
      if (!selectedOption) {
        return NextResponse.json({ error: '无效的选项' }, { status: 400 });
      }
      userText = selectedOption.text;
      scoreChange = selectedOption.scoreChange;
    }

    // 初始化客户端
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const llmClient = new LLMClient(config, customHeaders);
    const ttsClient = new TTSClient(config, customHeaders);

    // 计算新分数
    const newAffectionScore = gameState.affectionScore + scoreChange;
    const nextRound = gameState.currentRound + 1;

    // 判断游戏是否结束（移除轮数限制，只根据好感度判断）
    // 只在好感度低于-50时判定为失败，好感度达到80分后允许用户继续聊天
    const isGameOver = newAffectionScore < -50;

    // 如果游戏结束，生成结束语
    if (isGameOver) {
      let endMessage = '我真的受够了！看来你根本不在乎我，我们还是分开一段时间吧。';
      let endEmotion: EmotionState = 'very-angry';

      // 生成结束语语音
      let audioUrl: string | null = null;
      try {
        const speaker = voiceTypeToSpeaker[gameState.voiceType];
        // 清理对话文本，移除场景描述和动作描述
        const dialogueText = cleanDialogueText(endMessage);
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
      }

      return NextResponse.json({
        message: {
          id: `ai-${Date.now()}`,
          role: 'ai',
          content: endMessage,
          emotionState: endEmotion,
          timestamp: Date.now(),
          audioUrl: audioUrl || undefined,
        },
        options: [],
        scoreChange: scoreChange,
        isGameOver: true,
        gameResult: 'failure',
        audioUrl,
      });
    }

    // 根据好感度确定情绪状态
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
    const conversationHistory = gameState.messages.map((msg: { role: string; content: string }) => ({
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
- 你说的话要符合情绪，语气要真实

## 游戏规则：
1. 没有轮数限制，用户可以选择随时结束会话
2. 如果好感度提升到80分以上，用户成功哄好对象
3. 如果好感度降到-50以下，立即失败
4. 对方的话必须连贯，模拟真实对话

## 输出格式要求（严格JSON格式）：
\`\`\`json
{
  "message": "你的回应",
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
    const userPrompt = `用户说了："${userText}"，这导致了${scoreChange}分的变化，现在好感度是${newAffectionScore}分，你的情绪是${emotionStateToChinese[currentEmotion]}。

请根据对话历史和当前情绪，生成你的回应和6个新的回应选项。注意：
1. 回应要针对用户说的话，要有连贯性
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
      scoreChange: scoreChange,
      isGameOver: false,
      audioUrl,
    });
  } catch (error) {
    console.error('处理下一轮失败:', error);
    return NextResponse.json(
      { error: '处理失败，请重试' },
      { status: 500 }
    );
  }
}

// 评估自定义回复的质量并返回分数变化
async function evaluateCustomReply(customText: string, gameState: GameState): Promise<number> {
  const config = new Config();
  const llmClient = new LLMClient(config, {});

  const prompt = `你是一个专业的情感沟通评估师。请评估用户在面对生气的${gameState.gender === 'female' ? '女朋友' : '男朋友'}时的回复质量。

当前场景：${scenarioDetails[gameState.scenarioId] || '生活场景'}
当前好感度：${gameState.affectionScore}分

用户回复："${customText}"

请评估这个回复的质量，给出一个分数变化值（-20到+20之间）：
- 非常好的回复：真诚道歉、理解对方感受、提出具体解决方案等：+10到+20分
- 好的回复：表达歉意、愿意沟通等：+5到+10分
- 一般的回复：简单道歉、没有深入交流：0到+5分
- 差的回复：敷衍、找借口、转移话题：-5到0分
- 很差的回复：激化矛盾、冷漠、指责：-20到-5分

只返回一个数字，不要其他内容。`;

  try {
    const response = await llmClient.invoke([
      { role: 'user', content: prompt }
    ], {
      temperature: 0.3,
      model: 'doubao-seed-1-8-251228',
    });

    // 提取数字
    const scoreMatch = response.content.match(/-?\d+/);
    if (scoreMatch) {
      const score = parseInt(scoreMatch[0], 10);
      // 限制在 -20 到 +20 之间
      return Math.max(-20, Math.min(20, score));
    }

    // 默认返回 0
    return 0;
  } catch (error) {
    console.error('评估自定义回复失败:', error);
    return 0;
  }
}
