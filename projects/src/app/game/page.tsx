'use client';

import { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import html2canvas from 'html2canvas';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { GameState, Message, Option, Gender, VoiceType, EmotionState, PropType } from '@/types/game';
import { scenarios, genderAvatars, voiceTypeToAvatar } from '@/data/scenarios';
import { props } from '@/data/props';
import { Volume2, Lightbulb, Edit3, Send, Share2, Download } from 'lucide-react';

function GamePageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [replyMode, setReplyMode] = useState<'none' | 'options' | 'custom'>('none');
  const [customInput, setCustomInput] = useState('');
  const [showEndDialog, setShowEndDialog] = useState(false);
  const [gameResult, setGameResult] = useState<'success' | 'failure' | 'pending' | null>(null);
  const [saveConversation, setSaveConversation] = useState(false);
  const [savedGameState, setSavedGameState] = useState<GameState | null>(null);
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);
  const [isUsingProp, setIsUsingProp] = useState(false); // 是否正在使用道具

  // 从 URL 参数初始化游戏
  useEffect(() => {
    const scenarioId = searchParams.get('scenarioId');
    const gender = searchParams.get('gender') as Gender;
    const voiceType = searchParams.get('voiceType') as VoiceType;
    const restore = searchParams.get('restore') === 'true';
    const customScenarioDescription = searchParams.get('customScenarioDescription') || undefined;
    const customScenarioTitle = searchParams.get('customScenarioTitle') || undefined;

    if (!scenarioId || !gender || !voiceType) {
      router.push('/');
      return;
    }

    initializeGame(scenarioId, gender, voiceType, restore, customScenarioDescription, customScenarioTitle);
  }, [searchParams, router]);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [gameState?.messages, isTyping]);

  // 自动播放对象消息的语音
  useEffect(() => {
    if (gameState && gameState.messages.length > 0) {
      const lastMessage = gameState.messages[gameState.messages.length - 1];
      // 只有当最后一条消息是AI消息且有语音时才自动播放
      if (lastMessage.role === 'ai' && lastMessage.audioUrl && audioRef.current) {
        // 先停止当前播放的音频，避免中断错误
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        
        // 设置新的音频源并播放
        audioRef.current.src = lastMessage.audioUrl;
        audioRef.current.play().catch(error => {
          console.error('自动播放失败:', error);
          // 某些浏览器可能阻止自动播放，这是正常的
        });
        setPlayingMessageId(lastMessage.id);
      }
    }
  }, [gameState?.messages]);

  // 自动保存游戏状态（仅在未结束且启用保存时）
  useEffect(() => {
    if (gameState && !gameState.isGameOver) {
      const sessionKey = `game-session-${gameState.scenarioId}-${gameState.gender}`;
      const sessionData = {
        ...gameState,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(sessionKey, JSON.stringify(sessionData));
    }
  }, [gameState]);

  // 监听游戏结束状态，显示谈崩弹框并保存游戏记录
  useEffect(() => {
    if (gameState && gameState.isGameOver) {
      // 判断是成功还是失败
      if (gameState.affectionScore < -50) {
        setGameResult('failure');
      } else {
        setGameResult('success');
      }
      setShowEndDialog(true);

      // 保存游戏记录
      saveGameRecord();
    }
  }, [gameState?.isGameOver, gameState?.affectionScore]);

  // 保存游戏记录
  const saveGameRecord = async () => {
    if (!gameState) return;

    // 检查用户是否登录
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      // 未登录用户不保存记录
      return;
    }

    try {
      const user = JSON.parse(userStr);
      const result = gameState.affectionScore < -50 ? 'failed' : 'success';
      
      await fetch('/api/game-record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          scenario: gameState.scenarioTitle || '默认场景',
          finalScore: gameState.affectionScore,
          result,
        }),
      });
    } catch (error) {
      console.error('保存游戏记录失败:', error);
    }
  };

  // 初始化游戏
  const initializeGame = async (scenarioId: string, gender: Gender, voiceType: VoiceType, restore: boolean = false, customScenarioDescription?: string, customScenarioTitle?: string) => {
    try {
      // 如果是恢复操作，直接加载保存的数据
      if (restore) {
        const sessionKey = `game-session-${scenarioId}-${gender}`;
        const savedSession = localStorage.getItem(sessionKey);
        if (savedSession) {
          try {
            const savedData = JSON.parse(savedSession);
            // 直接加载保存的会话数据
            setGameState(savedData);
            setIsLoading(false);
            return;
          } catch (error) {
            console.error('解析保存的会话失败:', error);
            // 解析失败，提示用户并返回首页
            alert('加载保存的会话失败，将开始新游戏');
          }
        } else {
          // 没有找到保存的会话，提示用户
          alert('未找到保存的会话，将开始新游戏');
        }
      }

      // 如果不是恢复操作，或者恢复失败，则走正常的初始化逻辑（开始新游戏）
      await startNewGame(scenarioId, gender, voiceType, customScenarioDescription, customScenarioTitle);
    } catch (error) {
      console.error('初始化游戏失败:', error);
      alert('游戏启动失败，请重试');
      router.push('/');
    }
  };

  // 开始新游戏
  const startNewGame = async (scenarioId: string, gender: Gender, voiceType: VoiceType, customScenarioDescription?: string, customScenarioTitle?: string) => {
    try {
      // 获取第一轮对话
      const response = await fetch('/api/game/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenarioId,
          gender,
          voiceType,
          customScenarioDescription,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '启动游戏失败');
      }

      setGameState({
        scenarioId,
        scenarioTitle: customScenarioTitle,
        gender,
        voiceType,
        affectionScore: 20,
        currentRound: 1,
        messages: data.messages,
        currentOptions: data.options,
        isGameOver: false,
      });

      setIsLoading(false);
    } catch (error) {
      console.error('初始化游戏失败:', error);
      alert('游戏启动失败，请重试');
      router.push('/');
    }
  };

  // 恢复保存的会话
  const restoreSavedGame = () => {
    if (savedGameState) {
      setGameState(savedGameState);
      setShowRestoreDialog(false);
      setSavedGameState(null);
    }
  };

  // 开始新游戏（不从保存的会话恢复）
  const startNewGameFromDialog = async () => {
    if (savedGameState) {
      await startNewGame(savedGameState.scenarioId, savedGameState.gender, savedGameState.voiceType);
      setShowRestoreDialog(false);
      setSavedGameState(null);
    }
  };

  // 结束游戏
  const handleEndGame = () => {
    if (!gameState) return;

    // 根据好感度判断结果
    let result: 'success' | 'failure' | 'pending';
    if (gameState.affectionScore >= 80) {
      result = 'success';
    } else if (gameState.affectionScore < 0) {
      result = 'failure';
    } else {
      result = 'pending';
    }

    setGameResult(result);
    setShowEndDialog(true);
  };

  // 确认结束游戏
  const confirmEndGame = () => {
    // 保存对话到 localStorage（使用场景哈希值作为key）
    if (saveConversation && gameState) {
      const sessionKey = `game-session-${gameState.scenarioId}-${gameState.gender}`;
      const sessionData = {
        ...gameState,
        isGameOver: true,
        result: gameResult,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(sessionKey, JSON.stringify(sessionData));
    }

    // 返回首页
    router.push('/');
  };

  // 生成并分享聊天记录长图
  const handleShareImage = async () => {
    if (!chatContainerRef.current || !gameState) {
      alert('无法生成图片');
      return;
    }

    console.log('开始生成长图...');
    
    // 显示生成中提示
    const button = document.activeElement as HTMLButtonElement;
    if (button) {
      button.innerHTML = '<div class="animate-spin rounded-full h-4 w-4 border-2 border-purple-500 border-t-transparent mr-2"></div>生成中...';
      button.disabled = true;
    }

    // 创建一个简单的HTML结构用于截图
    const captureContainer = document.createElement('div');
    captureContainer.id = 'share-capture';
    captureContainer.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        opacity: 0;
        pointer-events: none;
        width: 100%;
        max-width: 800px;
        padding: 40px 20px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        background: #ffffff;
        z-index: -1;
      `;

      // 添加标题
      const title = document.createElement('div');
      title.style.cssText = `
        font-size: 24px;
        font-weight: bold;
        text-align: center;
        margin-bottom: 20px;
        color: #333;
      `;
      title.textContent = gameState.scenarioTitle || '吵架模拟器';
      captureContainer.appendChild(title);

      // 添加对话记录
      const messagesContainer = document.createElement('div');
      messagesContainer.style.cssText = `
        width: 100%;
      `;

      // 等待所有头像图片加载完成
      const imagePromises: Promise<void>[] = [];

      gameState.messages.forEach((message) => {
        const messageWrapper = document.createElement('div');
        messageWrapper.style.cssText = `
          clear: both;
          margin-bottom: 16px;
          overflow: hidden;
        `;

        const avatarUrl = message.role === 'ai'
          ? voiceTypeToAvatar[gameState.voiceType] || genderAvatars[gameState.gender]
          : genderAvatars[gameState.gender === 'female' ? 'male' : 'female'];

        // 创建头像
        const avatar = document.createElement('img');
        avatar.src = avatarUrl;
        avatar.crossOrigin = 'anonymous';
        avatar.style.cssText = `
          width: 48px;
          height: 48px;
          border-radius: 50%;
          object-fit: cover;
          float: ${message.role === 'user' ? 'right' : 'left'};
        `;

        // 等待图片加载
        const imageLoadPromise = new Promise<void>((resolve) => {
          if (avatar.complete) {
            resolve();
          } else {
            avatar.onload = () => resolve();
            avatar.onerror = () => resolve(); // 即使加载失败也继续
          }
        });
        imagePromises.push(imageLoadPromise);

        messageWrapper.appendChild(avatar);

        // 创建消息内容
        const bubble = document.createElement('div');
        bubble.style.cssText = `
          max-width: 70%;
          padding: 12px 16px;
          border-radius: 16px;
          font-size: 15px;
          line-height: 1.5;
          word-wrap: break-word;
          float: ${message.role === 'user' ? 'right' : 'left'};
          ${message.role === 'ai'
            ? 'background-color: #f0f0f0; color: #333; border-bottom-left-radius: 4px;'
            : 'background-color: #95EC69; color: #333; border-bottom-right-radius: 4px;'}
        `;
        bubble.textContent = message.content;
        messageWrapper.appendChild(bubble);

        // 添加清除浮动
        const clearFix = document.createElement('div');
        clearFix.style.cssText = 'clear: both;';
        messageWrapper.appendChild(clearFix);

        messagesContainer.appendChild(messageWrapper);
      });

      captureContainer.appendChild(messagesContainer);
      document.body.appendChild(captureContainer);

      console.log('容器尺寸:', {
        width: captureContainer.offsetWidth,
        height: captureContainer.offsetHeight,
        scrollHeight: captureContainer.scrollHeight
      });

      // 等待所有头像图片加载完成
      console.log('等待图片加载...');
      await Promise.all(imagePromises);
      console.log('图片加载完成');

      // 强制浏览器渲染
      await new Promise(resolve => setTimeout(resolve, 300));

      // 使用 html2canvas 生成图片
      console.log('开始html2canvas渲染...');
      try {
        const canvas = await html2canvas(captureContainer, {
          backgroundColor: '#ffffff',
          useCORS: true,
          allowTaint: true,
          logging: true,
          scale: 2,
          foreignObjectRendering: true,
          onclone: (clonedDoc) => {
            // 在克隆的文档中禁用外部字体，避免 CORS 问题
            const clonedContainer = clonedDoc.querySelector('#share-capture') as HTMLElement;
            if (clonedContainer) {
              clonedContainer.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
            }
          },
        });
        console.log('html2canvas渲染完成');

        const imageData = canvas.toDataURL('image/png', 1.0);

        // 移除临时容器
        document.body.removeChild(captureContainer);

        // 创建下载链接
        const link = document.createElement('a');
        link.download = `对话记录-${gameState.scenarioTitle || '吵架模拟器'}-${new Date().toLocaleDateString('zh-CN')}.png`;
        link.href = imageData;
        link.click();
        
        console.log('长图下载完成');
      } catch (error) {
        console.error('生成图片失败:', error);
        console.error('错误堆栈:', error instanceof Error ? error.stack : 'No stack trace');
        console.error('容器HTML:', captureContainer.outerHTML);
        
        // 确保移除临时容器
        const captureContainerToRemove = document.querySelector('#share-capture') as HTMLElement;
        if (captureContainerToRemove && captureContainerToRemove.parentNode) {
          document.body.removeChild(captureContainerToRemove);
        }
        
        // 提供友好的错误提示
        const errorMessage = error instanceof Error ? error.message : '未知错误';
        console.log('错误类型:', error instanceof Error ? error.name : 'Unknown');
        alert(`生成图片失败：${errorMessage}\n\n请尝试使用浏览器的截图功能。`);
      } finally {
        // 恢复按钮状态
        const button = document.activeElement as HTMLButtonElement;
        if (button) {
          button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mr-2 w-4 h-4"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>分享长图';
          button.disabled = false;
        }
      }
  };

  // 处理用户选择选项
  const handleOptionSelect = async (option: Option) => {
    if (!gameState || isSubmitting) return;

    setIsSubmitting(true);
    setIsTyping(true);
    setReplyMode('none');

    // 添加用户消息
    const newUserMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: option.text,
      emotionState: gameState.messages[gameState.messages.length - 1].emotionState,
      timestamp: Date.now(),
    };

    setGameState({
      ...gameState,
      messages: [...gameState.messages, newUserMessage],
      currentOptions: [],
    });

    try {
      // 获取下一轮对话
      const response = await fetch('/api/game/next', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameState,
          selectedOptionId: option.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '获取回复失败');
      }

      // 计算新分数
      const newScore = gameState.affectionScore + data.scoreChange;

      setGameState({
        ...gameState,
        affectionScore: newScore,
        currentRound: gameState.currentRound + 1,
        messages: [...gameState.messages, newUserMessage, data.message],
        currentOptions: data.options,
        isGameOver: data.isGameOver,
        gameResult: data.gameResult,
      });

      setIsTyping(false);
      setIsSubmitting(false);

      // 检查是否需要结束游戏
      if (data.isGameOver) {
        setGameResult(data.gameResult);
        setShowEndDialog(true);
      }
    } catch (error) {
      console.error('处理选择失败:', error);
      setIsTyping(false);
      setIsSubmitting(false);
      alert('处理失败，请重试');
    }
  };

  // 处理使用道具
  const handleUseProp = async (propType: PropType) => {
    if (!gameState || isUsingProp) return;

    setIsUsingProp(true);
    setReplyMode('none');
    setShowEndDialog(false); // 立即关闭失败弹窗

    // 获取道具信息
    const prop = props.find(p => p.id === propType);
    if (!prop) return;

    // 添加用户道具消息
    const userPropMessage: Message = {
      id: `user-prop-${Date.now()}`,
      role: 'user',
      content: `${prop.icon} ${prop.name}`,
      emotionState: gameState.messages[gameState.messages.length - 1].emotionState,
      timestamp: Date.now(),
    };

    // 先显示道具消息
    setGameState({
      ...gameState,
      messages: [...gameState.messages, userPropMessage],
      currentOptions: [],
    });

    try {
      // 调用道具 API
      const response = await fetch('/api/game/prop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameState,
          propType,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '使用道具失败');
      }

      // 计算新分数
      const newScore = gameState.affectionScore + data.scoreChange;

      // 使用函数式更新，确保添加到最新的消息列表
      setGameState(prevState => {
        if (!prevState) return prevState;
        return {
          ...prevState,
          affectionScore: newScore,
          currentRound: prevState.currentRound + 1,
          messages: [...prevState.messages, data.message],
          currentOptions: data.options,
          isGameOver: data.isGameOver,
          gameResult: data.gameResult,
        };
      });

      setIsUsingProp(false);
    } catch (error) {
      console.error('使用道具失败:', error);
      setIsUsingProp(false);
      alert('使用道具失败，请重试');
      // 如果失败，重新显示弹框
      setShowEndDialog(true);
    }
  };

  // 处理自定义回复
  const handleCustomSubmit = async () => {
    if (!gameState || isSubmitting || !customInput.trim()) return;

    setIsSubmitting(true);
    setIsTyping(true);
    setReplyMode('none');

    // 添加用户消息
    const newUserMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: customInput.trim(),
      emotionState: gameState.messages[gameState.messages.length - 1].emotionState,
      timestamp: Date.now(),
    };

    setGameState({
      ...gameState,
      messages: [...gameState.messages, newUserMessage],
      currentOptions: [],
    });
    setCustomInput('');

    try {
      // 获取下一轮对话
      const response = await fetch('/api/game/next', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameState,
          customText: customInput.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '获取回复失败');
      }

      // 计算新分数（自定义回复根据AI评估）
      const newScore = gameState.affectionScore + (data.scoreChange || 0);

      setGameState({
        ...gameState,
        affectionScore: newScore,
        currentRound: gameState.currentRound + 1,
        messages: [...gameState.messages, newUserMessage, data.message],
        currentOptions: data.options,
        isGameOver: data.isGameOver,
        gameResult: data.gameResult,
      });

      setIsTyping(false);
      setIsSubmitting(false);
    } catch (error) {
      console.error('处理自定义回复失败:', error);
      setIsTyping(false);
      setIsSubmitting(false);
      alert('处理失败，请重试');
    }
  };

  // 播放指定消息的语音
  const playMessageAudio = (message: Message) => {
    if (message.audioUrl && audioRef.current) {
      // 停止当前播放
      if (playingMessageId && playingMessageId !== message.id) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }

      // 如果点击的是正在播放的消息，则暂停
      if (playingMessageId === message.id) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        setPlayingMessageId(null);
        return;
      }

      audioRef.current.src = message.audioUrl;
      audioRef.current.play().catch(error => {
        console.error('播放失败:', error);
      });
      setPlayingMessageId(message.id);
    }
  };

  // 渲染场景
  const renderScenario = () => {
    if (!gameState) return null;

    // 优先使用存储的场景标题（自定义场景）
    if (gameState.scenarioTitle) {
      return gameState.scenarioTitle;
    }

    // 从预设场景列表中查找
    const scenario = scenarios.find((s) => s.id === gameState.scenarioId);
    return scenario?.title || '';
  };

  // 获取情绪对应的颜色和图标
  const getEmotionColor = (emotion: EmotionState) => {
    switch (emotion) {
      case 'very-angry':
        return 'text-red-600';
      case 'angry':
        return 'text-orange-500';
      case 'softening':
        return 'text-yellow-500';
      case 'forgiven':
        return 'text-green-500';
      default:
        return 'text-gray-500';
    }
  };

  // 获取情绪对应的进度条颜色
  const getProgressColor = () => {
    if (!gameState) return 'bg-gray-500';
    const score = gameState.affectionScore;
    if (score < 0) return 'bg-red-600';
    if (score < 30) return 'bg-orange-500';
    if (score < 60) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-950 dark:to-blue-950 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">场景布置中，请稍候...</p>
        </div>
      </div>
    );
  }

  if (!gameState) {
    return null;
  }

  const lastMessage = gameState.messages[gameState.messages.length - 1];

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-950 dark:to-blue-950">
      {/* 隐藏的音频元素 */}
      <audio
        ref={audioRef}
        onEnded={() => setPlayingMessageId(null)}
      />

      <div className="h-screen flex flex-col">
        {/* 顶部吸顶信息栏 - 元素水平平铺，高度与底部一致 */}
        <Card className="sticky top-0 z-10 px-3 md:px-4 py-2 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm border-b shadow-sm">
          <div className="flex items-center h-10 md:h-12 gap-2">
            {/* 左侧：场景标题 - 左对齐 */}
            <h2 className="text-sm md:text-base font-semibold text-gray-800 dark:text-gray-200 flex-[4] text-left truncate">
              {renderScenario()}
            </h2>

            {/* 中间：好感度进度条 - 居中对齐 */}
            <div className="flex items-center justify-center gap-2 flex-[3]">
              <span className="text-xs md:text-sm text-gray-600 dark:text-gray-400 flex-shrink-0">好感度</span>
              <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${getProgressColor()}`}
                  style={{ width: `${Math.max(0, Math.min(100, (gameState.affectionScore + 50) * (100 / 150)))}%` }}
                ></div>
              </div>
              <span className={`text-xs md:text-sm font-semibold w-8 text-right flex-shrink-0 ${
                gameState.affectionScore >= 80 ? 'text-green-600' :
                gameState.affectionScore < 0 ? 'text-red-600' :
                'text-gray-700 dark:text-gray-300'
              }`}>
                {gameState.affectionScore}
              </span>
            </div>

            {/* 右侧：结束会话按钮（红色） - 右对齐 */}
            <div className="flex justify-end items-center flex-[3]">
              <Button
                onClick={handleEndGame}
                variant="outline"
                size="sm"
                className="flex-shrink-0 h-8 md:h-10 px-3 md:px-4 text-xs md:text-sm bg-red-600 text-white hover:bg-red-700 border-red-600 hover:border-red-700"
              >
                结束
              </Button>
            </div>
          </div>
        </Card>

        {/* 对话区域 - 添加左右 padding */}
        <div className="flex-1 overflow-hidden">
          <Card className="h-full overflow-hidden bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-0">
          <div ref={chatContainerRef} className="h-full overflow-y-auto px-3 md:px-4 space-y-4">
            {gameState.messages.map((message) => {
              // 根据消息角色确定头像
              const avatarUrl = message.role === 'ai'
                ? voiceTypeToAvatar[gameState.voiceType] || genderAvatars[gameState.gender]
                : genderAvatars[gameState.gender === 'female' ? 'male' : 'female'];

              return (
                <div
                  key={message.id}
                  className={`flex gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {/* 头像 */}
                  <div className={`flex-shrink-0 w-10 h-10 md:w-12 md:h-12 rounded-full overflow-hidden ${message.role === 'user' ? 'order-2' : 'order-1'}`}>
                    <img
                      src={avatarUrl}
                      alt={message.role === 'ai' ? '对象' : '我'}
                      crossOrigin="anonymous"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* 消息气泡 */}
                  <div
                    className={`max-w-[75%] md:max-w-[65%] p-3 rounded-2xl relative ${
                      message.role === 'user'
                        ? 'text-gray-800 rounded-br-sm order-1'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-bl-sm order-2'
                    }`}
                    style={{
                      backgroundColor: message.role === 'user' ? '#95EC69' : undefined
                    }}
                  >
                    {message.role === 'ai' && (
                      <div className={`text-xs font-semibold mb-1 ${getEmotionColor(message.emotionState)}`}>
                        {message.emotionState === 'very-angry' && '😤 非常生气'}
                        {message.emotionState === 'angry' && '😠 生气'}
                        {message.emotionState === 'softening' && '😊 软化'}
                        {message.emotionState === 'forgiven' && '😘 原谅'}
                      </div>
                    )}
                    <p className="text-sm md:text-base whitespace-pre-wrap pr-8">{message.content}</p>

                    {/* 播放语音按钮 - 仅AI消息有语音 */}
                    {message.role === 'ai' && message.audioUrl && (
                      <button
                        onClick={() => playMessageAudio(message)}
                        className={`absolute top-2 right-2 p-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                          playingMessageId === message.id
                            ? 'bg-purple-500 text-white'
                            : 'bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300 hover:bg-purple-500 hover:text-white'
                        }`}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* 正在输入提示 */}
            {isTyping && (
              <div className="flex gap-2 justify-start">
                <div className="flex-shrink-0 w-10 h-10 md:w-12 md:h-12 rounded-full overflow-hidden">
                  <img
                    src={voiceTypeToAvatar[gameState.voiceType] || genderAvatars[gameState.gender]}
                    alt="对象"
                    crossOrigin="anonymous"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 p-3 rounded-2xl rounded-bl-sm">
                  <div className="flex gap-1 items-center">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
          </Card>
        </div>

        {/* 底部固定操作栏 */}
        {!gameState.isGameOver && lastMessage?.role === 'ai' && gameState.currentOptions.length > 0 && (
          <Card className="mt-3 p-2 md:p-3 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm shadow-lg border-2 border-purple-200 dark:border-purple-800">
            <div className="flex gap-2">
              {/* 选择回复按钮 */}
              <Button
                onClick={() => setReplyMode('options')}
                disabled={isSubmitting}
                className={`flex-1 h-12 md:h-14 text-sm md:text-base font-medium transition-all ${
                  replyMode === 'options'
                    ? 'bg-purple-600 text-white'
                    : 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 hover:bg-purple-200 dark:hover:bg-purple-900/50'
                }`}
              >
                <Lightbulb className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                选择回复
              </Button>

              {/* 自定义回复按钮 */}
              <Button
                onClick={() => setReplyMode('custom')}
                disabled={isSubmitting}
                className={`flex-1 h-12 md:h-14 text-sm md:text-base font-medium transition-all ${
                  replyMode === 'custom'
                    ? 'bg-blue-600 text-white'
                    : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-900/50'
                }`}
              >
                <Edit3 className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                自定义回复
              </Button>
            </div>

            {/* 自定义回复输入框 */}
            {replyMode === 'custom' && (
              <div className="mt-2 flex gap-2">
                <Textarea
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="输入你的回复..."
                  className="flex-1 min-h-[60px] max-h-[120px] text-sm"
                  disabled={isSubmitting}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleCustomSubmit();
                    }
                  }}
                />
                <Button
                  onClick={handleCustomSubmit}
                  disabled={isSubmitting || !customInput.trim()}
                  className="h-auto px-4 bg-green-600 hover:bg-green-700 text-white"
                >
                  <Send className="w-5 h-5" />
                </Button>
              </div>
            )}
          </Card>
        )}

        {/* 选项弹窗 */}
        <Dialog open={replyMode === 'options'} onOpenChange={(open) => !open && setReplyMode('none')}>
          <DialogContent className="w-[95%] max-w-2xl max-h-[80vh] flex flex-col p-0">
            <DialogHeader className="p-4 border-b">
              <DialogTitle className="text-lg font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-purple-600" />
                选择你的回应
              </DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {gameState.currentOptions.map((option) => (
                <Button
                  key={option.id}
                  variant="outline"
                  onClick={() => handleOptionSelect(option)}
                  disabled={isSubmitting}
                  className="w-full text-left p-4 h-auto whitespace-normal text-sm hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all text-start"
                >
                  {option.text}
                </Button>
              ))}
            </div>
          </DialogContent>
        </Dialog>

      </div>

      {/* 恢复会话 Dialog */}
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
            {savedGameState && (
              <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4 mb-4">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  保存时间：{new Date(savedGameState.savedAt || '').toLocaleString('zh-CN')}
                </div>
                <div className="text-3xl font-bold">
                  当前进度：
                  <span className={savedGameState.affectionScore >= 80 ? 'text-green-600' : savedGameState.affectionScore < 0 ? 'text-red-600' : 'text-gray-700'}>
                    好感度 {savedGameState.affectionScore}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-4">
            <Button
              onClick={restoreSavedGame}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-500"
            >
              恢复之前的会话
            </Button>
            <Button
              onClick={startNewGameFromDialog}
              variant="outline"
              className="w-full"
            >
              开始新游戏
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 结束游戏 Dialog */}
      <Dialog open={showEndDialog} onOpenChange={setShowEndDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">
              {gameResult === 'success' && '🎉 恭喜！'}
              {gameResult === 'failure' && '💔 谈崩了...'}
            </DialogTitle>
          </DialogHeader>

          <div className="text-center py-4">
            <p className="text-lg mb-2">
              {gameResult === 'success' && '你成功哄好了对象！'}
              {gameResult === 'failure' && '对方实在太生气了，这次真的谈崩了，对方决定和你分开一段时间。'}
            </p>
            <div className="text-3xl font-bold mt-4">
              好感度：<span className={gameState && gameState.affectionScore >= 80 ? 'text-green-600' : gameState && gameState.affectionScore < 0 ? 'text-red-600' : 'text-gray-700'}>
                {gameState?.affectionScore}
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-4">
            <Button
              onClick={() => router.push('/')}
              className="w-full bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500"
            >
              返回首页
            </Button>
            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={() => {
                  setShowEndDialog(false);
                  setGameResult(null);
                }}
                variant="outline"
                className="w-full"
              >
                查看对话记录
              </Button>
              {/* 暂时隐藏分享长图功能 */}
              {/* <Button
                onClick={handleShareImage}
                variant="outline"
                className="w-full"
                disabled={!gameState}
              >
                <Share2 className="w-4 h-4 mr-2" />
                分享长图
              </Button> */}
            </div>

            {/* 道具栏 - 仅在失败时显示 */}
            {gameResult === 'failure' && (
              <div className="pt-4 border-t mt-4">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 text-center">
                  还有机会挽回！使用特殊道具给对方一个惊喜：
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {props.map((prop) => (
                    <Button
                      key={prop.id}
                      onClick={() => handleUseProp(prop.id)}
                      disabled={isUsingProp}
                      variant="outline"
                      className="flex flex-col items-center p-2 h-auto space-y-1"
                      title={`${prop.name}: ${prop.description}（+${prop.scoreBonus}分）`}
                    >
                      <span className="text-2xl">{prop.icon}</span>
                      <span className="text-xs text-center">{prop.name}</span>
                      <span className="text-xs text-green-600 font-semibold">+{prop.scoreBonus}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// 导出带有 Suspense 边界的页面组件
export default function GamePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-950 dark:to-blue-950 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">加载中...</p>
        </div>
      </div>
    }>
      <GamePageContent />
    </Suspense>
  );
}
