'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { User, ArrowLeft, Trophy, Clock, TrendingUp, TrendingDown } from 'lucide-react';

interface User {
  id: number;
  username: string;
  created_at: string;
}

interface GameRecord {
  id: number;
  scenario: string;
  final_score: number;
  result: 'success' | 'failed';
  played_at: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [records, setRecords] = useState<GameRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({
    totalGames: 0,
    successCount: 0,
    failedCount: 0,
    avgScore: 0,
  });

  // 检查登录状态并加载数据
  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      router.push('/login');
      return;
    }

    try {
      const userData = JSON.parse(userStr);
      setUser(userData);
      loadGameRecords(userData.id);
    } catch {
      router.push('/login');
    }
  }, [router]);

  // 加载游戏记录
  const loadGameRecords = async (userId: number) => {
    try {
      const response = await fetch(`/api/game-record?userId=${userId}`);
      const data = await response.json();

      if (data.success) {
        setRecords(data.records);
        calculateStats(data.records);
      }
    } catch (error) {
      console.error('加载游戏记录失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // 计算统计数据
  const calculateStats = (recordList: GameRecord[]) => {
    const total = recordList.length;
    const success = recordList.filter(r => r.result === 'success').length;
    const failed = total - success;
    const avgScore = total > 0
      ? Math.round(recordList.reduce((sum, r) => sum + r.final_score, 0) / total)
      : 0;

    setStats({
      totalGames: total,
      successCount: success,
      failedCount: failed,
      avgScore,
    });
  };

  // 格式化日期
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-950 dark:to-blue-950 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">加载中...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-950 dark:to-blue-950 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* 返回按钮 */}
        <Link href="/" className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          返回首页
        </Link>

        {/* 用户信息卡片 */}
        <Card className="p-6 mb-6 shadow-2xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 flex items-center justify-center">
              <User className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-200">
                {user.username}
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                注册时间：{formatDate(user.created_at)}
              </p>
            </div>
          </div>
        </Card>

        {/* 统计卡片 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="p-4 text-center bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
            <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">
              {stats.totalGames}
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center justify-center gap-1">
              <Trophy className="w-4 h-4" />
              总场次
            </div>
          </Card>
          <Card className="p-4 text-center bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
            <div className="text-3xl font-bold text-green-600">
              {stats.successCount}
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center justify-center gap-1">
              <TrendingUp className="w-4 h-4" />
              通关
            </div>
          </Card>
          <Card className="p-4 text-center bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
            <div className="text-3xl font-bold text-red-600">
              {stats.failedCount}
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center justify-center gap-1">
              <TrendingDown className="w-4 h-4" />
              失败
            </div>
          </Card>
          <Card className="p-4 text-center bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
            <div className="text-3xl font-bold text-blue-600">
              {stats.avgScore}
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center justify-center gap-1">
              <TrendingUp className="w-4 h-4" />
              平均分
            </div>
          </Card>
        </div>

        {/* 游戏记录列表 */}
        <Card className="p-6 shadow-2xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
          <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-200 flex items-center gap-2">
            <Clock className="w-5 h-5" />
            历史游戏记录
          </h2>

          {records.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <p className="mb-2">暂无游戏记录</p>
              <Link href="/">
                <Button className="bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500">
                  开始游戏
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((record) => (
                <div
                  key={record.id}
                  className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        record.result === 'success'
                          ? 'bg-green-100 dark:bg-green-900/30'
                          : 'bg-red-100 dark:bg-red-900/30'
                      }`}
                    >
                      {record.result === 'success' ? (
                        <TrendingUp className="w-6 h-6 text-green-600" />
                      ) : (
                        <TrendingDown className="w-6 h-6 text-red-600" />
                      )}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800 dark:text-gray-200">
                        {record.scenario}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                        <Clock className="w-3 h-3" />
                        {formatDate(record.played_at)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className={`text-2xl font-bold ${
                        record.final_score >= 80
                          ? 'text-green-600'
                          : record.final_score < 0
                          ? 'text-red-600'
                          : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {record.final_score}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {record.result === 'success' ? '通关' : '失败'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
