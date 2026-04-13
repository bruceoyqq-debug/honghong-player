import { Scenario, VoiceType } from '@/types/game';

export const scenarios: Scenario[] = [
  {
    id: 'anniversary',
    title: '忘记纪念日',
    description: '今天是你们在一起三周年，你完全忘了',
    backgroundImage: '/scenario-anniversary.jpg',
  },
  {
    id: 'late-night',
    title: '深夜不回消息',
    description: '你昨晚打游戏到凌晨三点，对方发了十几条消息你都没回',
    backgroundImage: '/scenario-late-night.jpg',
  },
  {
    id: 'flirting',
    title: '被发现和异性聊天',
    description: '对方看到你和异性朋友的暧昧聊天记录',
    backgroundImage: '/scenario-flirting.jpg',
  },
  {
    id: 'lost-cat',
    title: '把对方的猫弄丢了',
    description: '你帮对方照顾猫的时候，猫跑丢了',
    backgroundImage: '/scenario-lost-cat.jpg',
  },
  {
    id: 'embarrass',
    title: '当众让对方没面子',
    description: '你在朋友聚会上开了一个过分的玩笑',
    backgroundImage: '/scenario-embarrass.jpg',
  },
];



// 性别头像
export const genderAvatars = {
  female: 'https://coze-coding-project.tos.coze.site/coze_storage_7622317732997955636/image/generate_image_c159fd06-120f-4911-b22a-cd4d822dc570.jpeg?sign=1806249546-46a975a7d6-0-85e7306e6db04620a3939555b405a7b4ee0da20c92b3fa6417b7036f7b0940c9',
  male: 'https://coze-coding-project.tos.coze.site/coze_storage_7622317732997955636/image/generate_image_7dab0099-1f0d-4b5d-acf2-85c30a52f592.jpeg?sign=1806249547-9c0f5c82cf-0-7e5bd13a2629808df28c0bd2d04edb9026c5e0ad928a6cc786056d1c3ca00397',
};

// 声音类型选项
export const voiceOptions: Array<{
  value: string;
  label: string;
  avatar: string;
  gender: 'female' | 'male';
}> = [
  // 女声（8种）
  {
    value: 'gentle-female',
    label: '温柔女声',
    avatar: '/voice-gentle-female.png',
    gender: 'female',
  },
  {
    value: 'cool-female',
    label: '霸道御姐',
    avatar: '/voice-cool-female.png',
    gender: 'female',
  },
  {
    value: 'cute-female',
    label: '可爱软妹',
    avatar: '/voice-cute-female.png',
    gender: 'female',
  },
  {
    value: 'sweet-female',
    label: '甜美声音',
    avatar: '/voice-sweet-female.png',
    gender: 'female',
  },
  {
    value: 'mature-female',
    label: '成熟知性',
    avatar: '/voice-mature-female.png',
    gender: 'female',
  },
  {
    value: 'lively-female',
    label: '活泼开朗',
    avatar: '/voice-lively-female.png',
    gender: 'female',
  },
  {
    value: 'gentle-young-female',
    label: '温柔少女',
    avatar: '/voice-gentle-young-female.png',
    gender: 'female',
  },
  {
    value: 'elegant-female',
    label: '优雅知性',
    avatar: '/voice-elegant-female.png',
    gender: 'female',
  },
  // 男声（8种）
  {
    value: 'deep-male',
    label: '低沉男声',
    avatar: '/voice-deep-male.png',
    gender: 'male',
  },
  {
    value: 'gentle-male',
    label: '温柔男声',
    avatar: '/voice-gentle-male.png',
    gender: 'male',
  },
  {
    value: 'cool-male',
    label: '酷拽男声',
    avatar: '/voice-cool-male.png',
    gender: 'male',
  },
  {
    value: 'sunshine-male',
    label: '阳光男声',
    avatar: '/voice-sunshine-male.png',
    gender: 'male',
  },
  {
    value: 'mature-male',
    label: '成熟稳重',
    avatar: '/voice-mature-male.png',
    gender: 'male',
  },
  {
    value: 'humorous-male',
    label: '幽默风趣',
    avatar: '/voice-humorous-male.png',
    gender: 'male',
  },
  {
    value: 'calm-male',
    label: '冷静理智',
    avatar: '/voice-calm-male.png',
    gender: 'male',
  },
  {
    value: 'warm-male',
    label: '温暖体贴',
    avatar: '/voice-warm-male.png',
    gender: 'male',
  },
];

// 声音类型到头像的映射
export const voiceTypeToAvatar: Record<string, string> = voiceOptions.reduce((acc, option) => {
  acc[option.value] = option.avatar;
  return acc;
}, {} as Record<string, string>);
