'use client';

import { useState, useRef, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { scenarios, voiceOptions, genderAvatars } from '@/data/scenarios';
import { Gender, VoiceType } from '@/types/game';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { ChevronLeft, ChevronRight, Volume2, Pause, Clock, Plus, User, LogOut, Trophy, BookOpen } from 'lucide-react';

type Step = 1 | 2 | 3;

interface SavedSession {
  scenarioId: string;
  gender: Gender;
  voiceType: VoiceType;
  affectionScore: number;
  currentRound: number;
  isGameOver: boolean;
  savedAt: string;
}

interface User {
  id: number;
  username: string;
  created_at: string;
}

export default function HomePage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [gender, setGender] = useState<Gender>('female');
  const [voiceType, setVoiceType] = useState<VoiceType>('gentle-female');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('');
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [generatingVoices, setGeneratingVoices] = useState<Set<VoiceType>>(new Set());
  const [currentPlayingVoice, setCurrentPlayingVoice] = useState<VoiceType | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);
  const [pendingScenarioId, setPendingScenarioId] = useState<string>('');
  const [savedSession, setSavedSession] = useState<SavedSession | null>(null);
  const [showCustomScenarioDialog, setShowCustomScenarioDialog] = useState(false);
  const [customScenarioTitle, setCustomScenarioTitle] = useState('');
  const [customScenarioDescription, setCustomScenarioDescription] = useState('');
  const [isGeneratingBackground, setIsGeneratingBackground] = useState(false);
  const [customScenarios, setCustomScenarios] = useState<Array<{
    id: string;
    title: string;
    description: string;
    backgroundImage: string;
    createdAt: string;
  }>>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('custom-scenarios');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showLoginRequiredDialog, setShowLoginRequiredDialog] = useState(false);

  // 检查登录状态
  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        setCurrentUser(JSON.parse(userStr));
      } catch {
        localStorage.removeItem('user');
      }
    }
  }, []);

  const handleNext = () => {
    if (step < 3) {
      setStep((prev) => (prev + 1) as Step);
    }
  };

  const handlePrev = () => {
    if (step > 1) {
      setStep((prev) => (prev - 1) as Step);
    }
  };

  const canGoNext = step === 1 || (step === 2 && voiceType) || (step === 3 && selectedScenarioId);

  // 试听声音
  const handlePreviewVoice = async (voice: VoiceType) => {
    try {
      // 如果正在播放当前声音，则停止
      if (isPlaying && currentPlayingVoice === voice) {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }
        setIsPlaying(false);
        setCurrentPlayingVoice(null);
        return;
      }

      // 添加当前声音到生成列表
      setGeneratingVoices(prev => new Set(prev).add(voice));

      // 生成试听语音
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voiceType: voice }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '生成语音失败');
      }

      setPreviewAudioUrl(data.audioUrl);
      // 移除当前声音从生成列表
      setGeneratingVoices(prev => {
        const newSet = new Set(prev);
        newSet.delete(voice);
        return newSet;
      });
      setCurrentPlayingVoice(voice);

      // 播放语音
      if (audioRef.current) {
        audioRef.current.src = data.audioUrl;
        audioRef.current.play();
        setIsPlaying(true);
      }
    } catch (error) {
      console.error('试听失败:', error);
      // 移除当前声音从生成列表
      setGeneratingVoices(prev => {
        const newSet = new Set(prev);
        newSet.delete(voice);
        return newSet;
      });
      alert('试听失败，请重试');
    }
  };

  // 根据选择的性别过滤声音选项
  const filteredVoiceOptions = voiceOptions.filter(option => option.gender === gender);

  // 合并预设场景和自定义场景
  const allScenarios = useMemo(() => {
    return [
      ...scenarios,
      ...customScenarios.map(cs => ({
        id: cs.id,
        title: cs.title,
        description: cs.description,
        backgroundImage: cs.backgroundImage,
        isCustom: true
      }))
    ];
  }, [scenarios, customScenarios]);

  // 当性别改变时，重置声音类型
  const handleGenderChange = (newGender: Gender) => {
    setGender(newGender);
    // 自动选择该性别下的第一个声音类型
    const firstVoice = voiceOptions.find(option => option.gender === newGender);
    if (firstVoice) {
      setVoiceType(firstVoice.value as VoiceType);
    }
  };

  // 检查场景是否有保存的会话
  const getSavedSession = (scenarioId: string, currentGender: Gender): SavedSession | null => {
    const sessionKey = `game-session-${scenarioId}-${currentGender}`;
    const savedData = localStorage.getItem(sessionKey);
    if (!savedData) return null;

    try {
      const session = JSON.parse(savedData);
      // 只返回未结束的会话
      return session && !session.isGameOver ? session : null;
    } catch {
      return null;
    }
  };

  // 开始游戏前检查是否有保存的会话
  const handleStartGame = () => {
    // 检查登录状态
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      setShowLoginRequiredDialog(true);
      return;
    }

    if (!selectedScenarioId) {
      alert('请选择一个场景');
      return;
    }

    // 检查是否有保存的会话
    const saved = getSavedSession(selectedScenarioId, gender);
    if (saved) {
      // 有保存的会话，显示恢复确认弹窗
      setPendingScenarioId(selectedScenarioId);
      setSavedSession(saved);
      setShowRestoreDialog(true);
    } else {
      // 没有保存的会话，直接开始新游戏
      startNewGame(selectedScenarioId);
    }
  };

  // 恢复保存的会话
  const restoreGame = () => {
    if (savedSession) {
      router.push(
        `/game?scenarioId=${savedSession.scenarioId}&gender=${savedSession.gender}&voiceType=${savedSession.voiceType}&restore=true`
      );
    }
  };

  // 开始新游戏
  const startNewGame = (scenarioId: string) => {
    // 检查是否是自定义场景
    const customScenario = customScenarios.find(cs => cs.id === scenarioId);
    const customDescription = customScenario ? customScenario.description : undefined;
    const customTitle = customScenario ? customScenario.title : undefined;

    // 构建查询参数
    const queryParams = new URLSearchParams({
      scenarioId,
      gender,
      voiceType,
    });

    if (customDescription) {
      queryParams.append('customScenarioDescription', customDescription);
    }

    if (customTitle) {
      queryParams.append('customScenarioTitle', customTitle);
    }

    router.push(`/game?${queryParams.toString()}`);
  };

  // 保存自定义场景
  const handleSaveCustomScenario = async () => {
    if (!customScenarioTitle.trim() || !customScenarioDescription.trim()) {
      alert('请填写场景名称和描述');
      return;
    }

    setIsGeneratingBackground(true);

    try {
      // 生成背景图
      const response = await fetch('/api/generate-scenario-bg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: customScenarioTitle,
          description: customScenarioDescription,
        }),
      });

      if (!response.ok) {
        throw new Error('生成背景图失败');
      }

      const data = await response.json();

      // 创建新场景
      const newScenario = {
        id: `custom-${Date.now()}`,
        title: customScenarioTitle,
        description: customScenarioDescription,
        backgroundImage: data.backgroundImage,
        createdAt: new Date().toISOString(),
      };

      // 保存到localStorage
      const updatedCustomScenarios = [...customScenarios, newScenario];
      setCustomScenarios(updatedCustomScenarios);
      localStorage.setItem('custom-scenarios', JSON.stringify(updatedCustomScenarios));

      // 清空输入并关闭对话框
      setCustomScenarioTitle('');
      setCustomScenarioDescription('');
      setShowCustomScenarioDialog(false);

      // 自动选择新创建的场景
      setSelectedScenarioId(newScenario.id);
    } catch (error) {
      console.error('保存自定义场景失败:', error);
      alert('保存自定义场景失败，请重试');
    } finally {
      setIsGeneratingBackground(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-950 dark:to-blue-950 p-4 md:p-8">
      {/* 隐藏的音频元素 */}
      <audio
        ref={audioRef}
        onEnded={() => setIsPlaying(false)}
      />

      <div className="max-w-4xl mx-auto">
        {/* 顶部导航栏 */}
        <div className="flex items-center justify-between mb-6">
          {/* 左侧：排行榜和恋爱攻略入口 */}
          <div className="flex-1 flex items-center gap-2">
            <Link href="/ranking">
              <Button
                variant="outline"
                size="sm"
                className="gap-2 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm"
              >
                <Trophy className="w-4 h-4 text-yellow-500" />
                排行榜
              </Button>
            </Link>
            <Link href="/blog">
              <Button
                variant="outline"
                size="sm"
                className="gap-2 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm"
              >
                <BookOpen className="w-4 h-4 text-pink-500" />
                恋爱攻略
              </Button>
            </Link>
          </div>

          {/* 右侧：用户登录状态 */}
          <div className="flex-1 flex justify-end">
            {currentUser ? (
              <div className="flex items-center gap-3">
                <Link href="/profile" className="flex items-center gap-2 text-gray-600 dark:text-gray-300 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm px-3 py-1.5 rounded-full hover:bg-white/80 dark:hover:bg-gray-800/80 transition-colors">
                  <User className="w-4 h-4" />
                  <span className="font-medium">{currentUser.username}</span>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    localStorage.removeItem('user');
                    setCurrentUser(null);
                  }}
                  className="text-gray-500 hover:text-red-500 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm"
                >
                  <LogOut className="w-4 h-4 mr-1" />
                  退出
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button variant="outline" size="sm" className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm">
                    登录
                  </Button>
                </Link>
                <Link href="/register">
                  <Button
                    size="sm"
                    className="bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 hover:from-pink-600 hover:via-purple-600 hover:to-blue-600 text-white border-0"
                  >
                    注册
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* 标题 */}
        <div className="text-center mb-4">
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 bg-clip-text text-transparent mb-3">
            吵架模拟器
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-lg">
            AI 扮演生气的对象，看你能不能哄好
          </p>
        </div>

        {/* 步骤指示器 */}
        <div className="flex justify-center items-center gap-4 mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
                  step === s
                    ? 'bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 text-white'
                    : step > s
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                }`}
              >
                {step > s ? '✓' : s}
              </div>
              {s < 3 && (
                <div
                  className={`w-12 md:w-20 h-1 mx-2 rounded ${
                    step > s ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-700'
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* 主卡片 */}
        <Card className="p-6 md:p-8 shadow-2xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
          {/* 步骤1：选择性别 */}
          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-bold mb-6 text-center text-gray-800 dark:text-gray-200">
                选择对方性别
              </h2>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Card
                  className={`p-8 cursor-pointer transition-all duration-200 hover:shadow-lg ${
                    gender === 'female'
                      ? 'ring-2 ring-purple-500 bg-purple-50 dark:bg-purple-900/20'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                  }`}
                  onClick={() => handleGenderChange('female')}
                  onDoubleClick={() => {
                    handleGenderChange('female');
                    handleNext();
                  }}
                >
                  <div className="w-32 h-32 mx-auto mb-4 rounded-full overflow-hidden">
                    <img
                      src={genderAvatars.female}
                      alt="女朋友"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <h3 className="text-xl font-semibold text-center text-gray-800 dark:text-gray-200">
                    女朋友
                  </h3>
                </Card>
                <Card
                  className={`p-8 cursor-pointer transition-all duration-200 hover:shadow-lg ${
                    gender === 'male'
                      ? 'ring-2 ring-purple-500 bg-purple-50 dark:bg-purple-900/20'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                  }`}
                  onClick={() => handleGenderChange('male')}
                  onDoubleClick={() => {
                    handleGenderChange('male');
                    handleNext();
                  }}
                >
                  <div className="w-32 h-32 mx-auto mb-4 rounded-full overflow-hidden">
                    <img
                      src={genderAvatars.male}
                      alt="男朋友"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <h3 className="text-xl font-semibold text-center text-gray-800 dark:text-gray-200">
                    男朋友
                  </h3>
                </Card>
              </div>
            </div>
          )}

          {/* 步骤2：选择声音 */}
          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-bold mb-2 text-center text-gray-800 dark:text-gray-200">
                选择声音类型
              </h2>
              <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-6">
                点击 🎤 按钮试听声音
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredVoiceOptions.map((option) => (
                  <Card
                    key={option.value}
                    onClick={() => setVoiceType(option.value as VoiceType)}
                    onDoubleClick={() => {
                      setVoiceType(option.value as VoiceType);
                      handleNext();
                    }}
                    className={`p-4 cursor-pointer transition-all duration-200 hover:shadow-lg flex flex-col items-center gap-3 ${
                      voiceType === option.value
                        ? 'ring-2 ring-purple-500 bg-purple-50 dark:bg-purple-900/20'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-full overflow-hidden flex-shrink-0">
                      <img
                        src={option.avatar}
                        alt={option.label}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span
                      className={`font-semibold text-center text-sm ${
                        voiceType === option.value
                          ? 'text-purple-600 dark:text-purple-400'
                          : 'text-gray-800 dark:text-gray-200'
                      }`}
                    >
                      {option.label}
                    </span>
                    <Button
                      variant={isPlaying && currentPlayingVoice === option.value && previewAudioUrl ? "default" : "outline"}
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setVoiceType(option.value as VoiceType);
                        handlePreviewVoice(option.value as VoiceType);
                      }}
                      disabled={generatingVoices.has(option.value as VoiceType)}
                      className={`w-full font-medium transition-all duration-200 text-xs py-2 ${
                        isPlaying && currentPlayingVoice === option.value && previewAudioUrl
                          ? 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white border-0'
                          : 'hover:border-purple-500 hover:text-purple-600 dark:hover:border-purple-400 dark:hover:text-purple-400'
                      }`}
                    >
                      {generatingVoices.has(option.value as VoiceType) ? (
                        <>
                          <div className="animate-spin rounded-full h-3 w-3 border-2 border-purple-500 border-t-transparent mr-1"></div>
                          生成中...
                        </>
                      ) : isPlaying && currentPlayingVoice === option.value && previewAudioUrl ? (
                        <>
                          <Pause className="w-3 h-3 mr-1" />
                          播放中
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3 mr-1" />
                          试听
                        </>
                      )}
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* 步骤3：选择场景 */}
          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">
                  选择吵架场景
                </h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCustomScenarioDialog(true)}
                  className="gap-2"
                >
                  <Plus className="w-4 h-4" />
                  自定义场景
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {allScenarios.map((scenario) => {
                  const saved = getSavedSession(scenario.id, gender);
                  const isCustom = (scenario as any).isCustom;
                  return (
                    <Card
                      key={scenario.id}
                      className={`group relative overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-lg ${
                        selectedScenarioId === scenario.id
                          ? 'ring-2 ring-purple-500'
                          : 'hover:shadow-xl'
                      }`}
                      onClick={() => setSelectedScenarioId(scenario.id)}
                      onDoubleClick={() => {
                        setSelectedScenarioId(scenario.id);
                        handleStartGame();
                      }}
                      style={{
                        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.3), rgba(0, 0, 0, 0.5)), url(${scenario.backgroundImage})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        minHeight: '200px',
                      }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
                      <div className="relative h-full flex flex-col justify-end p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className={`font-bold text-lg ${
                                selectedScenarioId === scenario.id
                                  ? 'text-white'
                                  : 'text-gray-100'
                              }`}>
                                {scenario.title}
                              </h3>
                              {isCustom && (
                                <span className="text-xs bg-purple-500 text-white px-2 py-0.5 rounded-full">自定义</span>
                              )}
                            </div>
                            <p className={`text-sm ${
                              selectedScenarioId === scenario.id
                                ? 'text-gray-200'
                                : 'text-gray-300'
                            }`}>
                              {scenario.description}
                            </p>
                          </div>
                          {saved && (
                            <div className="flex items-center gap-1 text-xs text-purple-300 bg-purple-900/50 px-2 py-1 rounded-full ml-2 flex-shrink-0 backdrop-blur-sm">
                              <Clock className="w-3 h-3" />
                              <span>已保存</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* 导航按钮 */}
          <div className="flex gap-4 mt-8">
            {step > 1 && (
              <Button
                onClick={handlePrev}
                variant="outline"
                className="flex-1 h-12"
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                上一步
              </Button>
            )}
            {step < 3 ? (
              <Button
                onClick={handleNext}
                disabled={!canGoNext}
                className="flex-1 h-12 bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 hover:from-pink-600 hover:via-purple-600 hover:to-blue-600"
              >
                下一步
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={handleStartGame}
                disabled={!selectedScenarioId}
                className="flex-1 h-12 bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 hover:from-pink-600 hover:via-purple-600 hover:to-blue-600"
              >
                开始哄对象
              </Button>
            )}
          </div>
        </Card>

        {/* 提示 */}
        <div className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
          💡 提示：选择正确的话可以加分，选错会减分，小心那些搞笑选项哦！
        </div>
      </div>

      {/* 登录提示弹窗 */}
      <Dialog open={showLoginRequiredDialog} onOpenChange={setShowLoginRequiredDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">
              需要登录
            </DialogTitle>
          </DialogHeader>

          <div className="text-center py-4">
            <p className="text-lg mb-4">
              请先登录后再开始游戏
            </p>
          </div>

          <div className="space-y-3 pt-4">
            <Link href="/login" className="block">
              <Button className="w-full bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 hover:from-pink-600 hover:via-purple-600 hover:to-blue-600">
                去登录
              </Button>
            </Link>
            <Link href="/register" className="block">
              <Button variant="outline" className="w-full">
                没有账号？去注册
              </Button>
            </Link>
          </div>
        </DialogContent>
      </Dialog>

      {/* 恢复/新建会话确认弹窗 */}
      <Dialog open={showRestoreDialog} onOpenChange={setShowRestoreDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">
              📝 发现未完成的会话
            </DialogTitle>
          </DialogHeader>

          <div className="text-center py-4">
            <p className="text-lg mb-4">
              你上次在这个场景中进行的对话还未完成。
            </p>
            {savedSession && (
              <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4 mb-4">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  保存时间：{new Date(savedSession.savedAt).toLocaleString('zh-CN')}
                </div>
                <div className="text-3xl font-bold">
                  当前进度：
                  <span className={savedSession.affectionScore >= 80 ? 'text-green-600' : savedSession.affectionScore < 0 ? 'text-red-600' : 'text-gray-700'}>
                    好感度 {savedSession.affectionScore}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-4">
            <Button
              onClick={restoreGame}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-500"
            >
              回到上次的会话
            </Button>
            <Button
              onClick={() => {
                startNewGame(pendingScenarioId);
                setShowRestoreDialog(false);
              }}
              variant="outline"
              className="w-full"
            >
              开始新会话
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 自定义场景对话框 */}
      <Dialog open={showCustomScenarioDialog} onOpenChange={setShowCustomScenarioDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">
              ✨ 创建自定义场景
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="scenario-title" className="text-sm font-medium">
                场景名称
              </Label>
              <input
                id="scenario-title"
                type="text"
                value={customScenarioTitle}
                onChange={(e) => setCustomScenarioTitle(e.target.value)}
                placeholder="例如：忘记生日"
                className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                disabled={isGeneratingBackground}
              />
            </div>

            <div>
              <Label htmlFor="scenario-description" className="text-sm font-medium">
                场景描述
              </Label>
              <textarea
                id="scenario-description"
                value={customScenarioDescription}
                onChange={(e) => setCustomScenarioDescription(e.target.value)}
                placeholder="例如：今天是你对象的生日，但是你完全忘记了，对方很生气..."
                rows={4}
                className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white resize-none"
                disabled={isGeneratingBackground}
              />
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              💡 提示：系统会自动为你的场景生成一张匹配的氛围图
            </p>
          </div>

          <div className="space-y-3 pt-4">
            <Button
              onClick={handleSaveCustomScenario}
              disabled={isGeneratingBackground || !customScenarioTitle.trim() || !customScenarioDescription.trim()}
              className="w-full bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500"
            >
              {isGeneratingBackground ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                  正在生成背景图...
                </>
              ) : (
                '创建场景'
              )}
            </Button>
            <Button
              onClick={() => setShowCustomScenarioDialog(false)}
              variant="outline"
              className="w-full"
              disabled={isGeneratingBackground}
            >
              取消
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
