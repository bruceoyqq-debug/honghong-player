'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowLeft, Trophy, Crown, Medal, User, Clock, Star } from 'lucide-react';

interface User {
  id: number;
  username: string;
  created_at: string;
}

interface RankingItem {
  rank: number;
  userId: number;
  username: string;
  scenario: string;
  finalScore: number;
  result: 'success' | 'failed';
  playedAt: string;
}

export default function RankingPage() {
  const [ranking, setRanking] = useState<RankingItem[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 检查登录状态并加载排行榜数据
  useEffect(() => {
    // 检查登录状态
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        setCurrentUser(JSON.parse(userStr));
      } catch {
        // 忽略错误
      }
    }

    loadRanking();
  }, []);

  // 加载排行榜数据
  const loadRanking = async () => {
    try {
      const response = await fetch('/api/ranking');
      const data = await response.json();

      if (data.success) {
        setRanking(data.ranking);
      }
    } catch (error) {
      console.error('加载排行榜失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // 格式化日期
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  // 获取排名图标
  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="w-6 h-6 text-yellow-500" />;
      case 2:
        return <Medal className="w-6 h-6 text-gray-400" />;
      case 3:
        return <Medal className="w-6 h-6 text-amber-600" />;
      default:
        return <span className="text-lg font-bold text-gray-500">{rank}</span>;
    }
  };

  // 获取排名样式
  const getRankStyle = (rank: number) => {
    switch (rank) {
      case 1:
        return 'bg-gradient-to-r from-yellow-100 to-yellow-50 dark:from-yellow-900/30 dark:to-yellow-800/20 border-2 border-yellow-300 dark:border-yellow-600';
      case 2:
        return 'bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-800/30 dark:to-gray-700/20 border border-gray-300 dark:border-gray-600';
      case 3:
        return 'bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/10 border border-amber-200 dark:border-amber-700';
      default:
        return 'bg-white/80 dark:bg-gray-800/80';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-950 dark:to-blue-950 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">加载排行榜中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-950 dark:to-blue-950 p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        {/* 返回按钮 */}
        <Link href="/" className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          返回首页
        </Link>

        {/* 标题 */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400 mb-4">
            <Trophy className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500 bg-clip-text text-transparent mb-2">
            排行榜
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            展示情商大师的最高成就
          </p>
        </div>

        {/* 排行榜列表 */}
        <Card className="p-6 shadow-2xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
          {ranking.length === 0 ? (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
              <Trophy className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p className="text-lg mb-2">暂无排行榜数据</p>
              <p className="text-sm">登录后开始游戏即可上榜！</p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* 前三名特别展示 */}
              {ranking.slice(0, 3).length === 3 && (
                <div className="flex justify-center gap-4 mb-6">
                  {[1, 0, 2].map((idx) => {
                    const item = ranking[idx];
                    const isCurrentUser = currentUser && item.userId === currentUser.id;
                    return (
                      <div
                        key={item.rank}
                        className={`flex-1 max-w-[200px] p-4 rounded-xl text-center transition-all ${
                          getRankStyle(item.rank)
                        } ${isCurrentUser ? 'ring-2 ring-purple-500 ring-offset-2 dark:ring-offset-gray-900' : ''}`}
                      >
                        <div className="flex justify-center mb-2">
                          {getRankIcon(item.rank)}
                        </div>
                        <div className="flex justify-center w-12 h-12 mx-auto mb-2 rounded-full overflow-hidden">
                          <div className="w-full h-full bg-gradient-to-br from-pink-400 via-purple-400 to-blue-400 flex items-center justify-center">
                            <User className="w-6 h-6 text-white" />
                          </div>
                        </div>
                        <div className="font-semibold text-gray-800 dark:text-gray-200 truncate">
                          {item.username}
                        </div>
                        <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">
                          {item.finalScore}
                        </div>
                        {isCurrentUser && (
                          <div className="text-xs text-purple-600 dark:text-purple-400 mt-1 font-medium">
                            你
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 4-20名 */}
              {ranking.length > 3 && (
                <div className="space-y-2">
                  <div className="text-sm font-medium text-gray-500 dark:text-gray-400 px-2 pb-2 border-b dark:border-gray-700">
                    其他排名
                  </div>
                  {ranking.slice(3).map((item) => {
                    const isCurrentUser = currentUser && item.userId === currentUser.id;
                    return (
                      <div
                        key={item.rank}
                        className={`flex items-center justify-between p-4 rounded-lg transition-all ${getRankStyle(item.rank)} ${
                          isCurrentUser ? 'ring-2 ring-purple-500 ring-offset-2 dark:ring-offset-gray-900' : ''
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 flex items-center justify-center">
                            {getRankIcon(item.rank)}
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0">
                              <div className="w-full h-full bg-gradient-to-br from-pink-300 via-purple-300 to-blue-300 flex items-center justify-center">
                                <User className="w-5 h-5 text-white" />
                              </div>
                            </div>
                            <div>
                              <div className="font-medium text-gray-800 dark:text-gray-200 flex items-center gap-2">
                                {item.username}
                                {isCurrentUser && (
                                  <span className="text-xs bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400 px-2 py-0.5 rounded-full">
                                    你
                                  </span>
                                )}
                              </div>
                              <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                                <Star className="w-3 h-3" />
                                {item.scenario}
                                <span className="text-gray-300 dark:text-gray-600">·</span>
                                <Clock className="w-3 h-3" />
                                {formatDate(item.playedAt)}
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-2xl font-bold ${
                            item.finalScore >= 80
                              ? 'text-green-600'
                              : item.finalScore < 0
                              ? 'text-red-600'
                              : 'text-gray-700 dark:text-gray-300'
                          }`}>
                            {item.finalScore}
                          </div>
                          <div className={`text-xs ${
                            item.result === 'success' ? 'text-green-500' : 'text-gray-500'
                          }`}>
                            {item.result === 'success' ? '通关' : '失败'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 提示 */}
              <div className="text-center pt-4 mt-4 border-t dark:border-gray-700">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  仅显示登录用户的最高分成绩
                </p>
              </div>
            </div>
          )}
        </Card>

        {/* 底部按钮 */}
        <div className="mt-6 text-center">
          {currentUser ? (
            <Link href="/profile">
              <Button className="bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500">
                查看我的记录
              </Button>
            </Link>
          ) : (
            <Link href="/login">
              <Button className="bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500">
                登录上榜
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
