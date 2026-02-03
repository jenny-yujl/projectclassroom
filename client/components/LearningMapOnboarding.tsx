import React, { useState } from 'react';
import { Modal, Button, Progress } from 'antd';
import { RocketOutlined, ThunderboltOutlined, SettingOutlined } from '@ant-design/icons';
import QuickChat from './QuickChat';
import ProjectSwipe from './ProjectSwipe';
import './LearningMapOnboarding.css';

interface LearningMapOnboardingProps {
  userId: number;
  onComplete: () => void;
}

type Phase = 'welcome' | 'quick-chat' | 'swipe' | 'generating' | 'done';

const LearningMapOnboarding: React.FC<LearningMapOnboardingProps> = ({ userId, onComplete }) => {
  const [phase, setPhase] = useState<Phase>('welcome');
  const [quickChatAnswers, setQuickChatAnswers] = useState<any>(null);
  const [startTime] = useState(Date.now());

  const handleWelcomeChoice = async (choice: 'quick' | 'direct' | 'detailed') => {
    // 记录开始引导
    await fetch(`/api/users/${userId}/learning-map/start-onboarding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: choice })
    });

    if (choice === 'quick') {
      setPhase('quick-chat');
    } else if (choice === 'direct') {
      // 直接生成默认地图
      await generateDefaultMap();
    } else {
      // 详细设置（暂未实现）
      setPhase('quick-chat');
    }
  };

  const handleQuickChatComplete = async (answers: any) => {
    setQuickChatAnswers(answers);

    // 保存问答答案
    await fetch(`/api/users/${userId}/learning-map/save-quick-chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers })
    });

    setPhase('swipe');
  };

  const handleSwipeComplete = async (likedProjects: number[], passedProjects: number[]) => {
    // 保存滑动数据
    await fetch(`/api/users/${userId}/learning-map/save-swipes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ likedProjects, passedProjects })
    });

    await generateMap();
  };

  const handleSwipeSkip = async () => {
    await generateMap();
  };

  const generateDefaultMap = async () => {
    setPhase('generating');

    try {
      const timeSpent = Math.floor((Date.now() - startTime) / 1000);

      // 完成引导
      await fetch(`/api/users/${userId}/learning-map/complete-onboarding`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timeSpent })
      });

      // 生成地图
      await fetch(`/api/users/${userId}/learning-map/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      setTimeout(() => {
        setPhase('done');
        setTimeout(() => onComplete(), 1000);
      }, 2000);
    } catch (error) {
      console.error('Error generating map:', error);
    }
  };

  const generateMap = async () => {
    setPhase('generating');

    try {
      const timeSpent = Math.floor((Date.now() - startTime) / 1000);

      // 完成引导
      const onboardingRes = await fetch(`/api/users/${userId}/learning-map/complete-onboarding`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timeSpent })
      });

      if (!onboardingRes.ok) {
        console.error('完成引导失败:', await onboardingRes.text());
      }

      // 生成地图
      console.log('开始生成学习地图...');
      const response = await fetch(`/api/users/${userId}/learning-map/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('学习地图生成成功:', data);
        setTimeout(() => {
          setPhase('done');
          setTimeout(() => onComplete(), 1000);
        }, 2000);
      } else {
        const errorText = await response.text();
        console.error('学习地图生成失败:', errorText);
        alert('学习地图生成失败: ' + errorText + '\n\n可能原因：系统中还没有项目。请先创建一些项目再使用学习地图功能。');
        setTimeout(() => onComplete(), 1000);
      }
    } catch (error) {
      console.error('Error generating map:', error);
      alert('生成学习地图时发生错误，请查看控制台日志');
      setTimeout(() => onComplete(), 1000);
    }
  };

  return (
    <div className="learning-map-onboarding">
      {phase === 'welcome' && (
        <div className="welcome-phase">
          <div className="welcome-header">
            <h1>欢迎来到 ProjectClassroom! 👋</h1>
            <p>我们为你准备了个性化的学习路径</p>
          </div>

          <div className="entry-options">
            <div className="option-card recommended" onClick={() => handleWelcomeChoice('quick')}>
              <div className="option-icon">
                <RocketOutlined style={{ fontSize: 48, color: '#1890ff' }} />
              </div>
              <h3>🚀 快速开始</h3>
              <p>1分钟了解你的兴趣</p>
              <div className="option-badge">推荐</div>
            </div>

            <div className="option-card" onClick={() => handleWelcomeChoice('direct')}>
              <div className="option-icon">
                <ThunderboltOutlined style={{ fontSize: 48, color: '#52c41a' }} />
              </div>
              <h3>⚡ 直接进入</h3>
              <p>跳过引导，马上开始</p>
            </div>

            <div className="option-card" onClick={() => handleWelcomeChoice('detailed')}>
              <div className="option-icon">
                <SettingOutlined style={{ fontSize: 48, color: '#faad14' }} />
              </div>
              <h3>🎯 详细设置</h3>
              <p>详细选择兴趣标签</p>
            </div>
          </div>
        </div>
      )}

      {phase === 'quick-chat' && (
        <QuickChat
          userId={userId}
          onComplete={handleQuickChatComplete}
          onSkip={handleSwipeSkip}
        />
      )}

      {phase === 'swipe' && (
        <ProjectSwipe
          userId={userId}
          onComplete={handleSwipeComplete}
          onSkip={handleSwipeSkip}
        />
      )}

      {phase === 'generating' && (
        <div className="generating-phase">
          <div className="generating-animation">
            <div className="spinner"></div>
            <h2>正在为你生成专属学习地图...</h2>
            <p>分析你的兴趣，匹配最适合的项目</p>
            <Progress percent={100} status="active" showInfo={false} />
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="done-phase">
          <div className="success-icon">✅</div>
          <h2>学习地图生成成功！</h2>
          <p>准备开始你的学习之旅</p>
        </div>
      )}
    </div>
  );
};

export default LearningMapOnboarding;
