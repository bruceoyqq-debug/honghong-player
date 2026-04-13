import { Prop } from '@/types/game';

// 道具配置
export const props: Prop[] = [
  {
    id: 'gift',
    name: '精心挑选的礼物',
    icon: '🎁',
    description: '送上一份精心挑选的礼物',
    scoreBonus: 20,
    aiReaction: '看到礼物后态度软化'
  },
  {
    id: 'flowers',
    name: '浪漫鲜花',
    icon: '🌹',
    description: '送上一束浪漫的鲜花',
    scoreBonus: 15,
    aiReaction: '被鲜花感动'
  },
  {
    id: 'cake',
    name: '甜蜜蛋糕',
    icon: '🍰',
    description: '送上一份甜蜜的蛋糕',
    scoreBonus: 10,
    aiReaction: '品尝蛋糕后心情变好'
  },
  {
    id: 'kiss',
    name: '真诚亲吻',
    icon: '💋',
    description: '用真诚的吻表达歉意',
    scoreBonus: 25,
    aiReaction: '被亲吻打动'
  },
  {
    id: 'apology',
    name: '深刻检讨',
    icon: '📝',
    description: '写一份深刻的检讨书',
    scoreBonus: 30,
    aiReaction: '被真诚打动，决定再给一次机会'
  }
];
