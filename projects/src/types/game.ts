// 游戏类型定义

export type Gender = 'female' | 'male';

export type VoiceType =
  | 'gentle-female'
  | 'cool-female'
  | 'cute-female'
  | 'sweet-female'
  | 'mature-female'
  | 'lively-female'
  | 'gentle-young-female'
  | 'elegant-female'
  | 'deep-male'
  | 'gentle-male'
  | 'cool-male'
  | 'sunshine-male'
  | 'mature-male'
  | 'humorous-male'
  | 'calm-male'
  | 'warm-male';

export type EmotionState = 'very-angry' | 'angry' | 'softening' | 'forgiven';

export type PropType =
  | 'gift'
  | 'flowers'
  | 'cake'
  | 'kiss'
  | 'apology';

export interface Prop {
  id: PropType;
  name: string;
  icon: string;
  description: string;
  scoreBonus: number;
  aiReaction: string; // AI 对道具的反应提示
}

export interface Scenario {
  id: string;
  title: string;
  description: string;
  backgroundImage?: string; // 场景背景图
}

export interface Option {
  id: string;
  text: string;
  scoreChange: number; // AI 生成的分数变化
}

export interface Message {
  id: string;
  role: 'ai' | 'user';
  content: string;
  emotionState: EmotionState;
  timestamp: number;
  audioUrl?: string; // TTS 音频 URL
}

export interface GameState {
  scenarioId: string;
  scenarioTitle?: string; // 场景标题（包括自定义场景）
  gender: Gender;
  voiceType: VoiceType;
  affectionScore: number;
  currentRound: number;
  messages: Message[];
  currentOptions: Option[];
  isGameOver: boolean;
  gameResult?: 'success' | 'failure';
  savedAt?: string; // 保存时间（ISO格式字符串）
}
