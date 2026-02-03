import React, { useState } from 'react';
import { Button, Avatar, Checkbox } from 'antd';
import { CheckCircleFilled } from '@ant-design/icons';
import './QuickChat.css';

interface QuickChatProps {
  userId: number;
  onComplete: (answers: any) => void;
  onSkip: () => void;
}

const optimizedQuickChatFlow = [
  {
    id: 'scenario',
    aiMessage: '你好！我是小智 🤖\n\n看到很多优秀的项目，是不是有点不知道从哪开始？\n\n**先告诉我，你想通过学编程来做什么？**（可多选）',
    options: [
      {
        value: 'build_product',
        label: '做出自己的产品',
        icon: '🚀',
        description: '网站、App或工具',
        tags: ['前端开发', '后端开发', '全栈开发'],
        suggestedLevel: 'beginner'
      },
      {
        value: 'get_job',
        label: '找到开发工作',
        icon: '💼',
        description: '掌握主流技术栈',
        tags: ['前端开发', 'React', 'Node.js', 'TypeScript'],
        suggestedLevel: 'intermediate'
      },
      {
        value: 'ai_data',
        label: '玩转AI和数据',
        icon: '🤖',
        description: '机器学习、数据分析',
        tags: ['AI/机器学习', 'Python', '数据分析'],
        suggestedLevel: 'beginner'
      },
      {
        value: 'automate',
        label: '自动化日常工作',
        icon: '⚡',
        description: '写脚本提高效率',
        tags: ['Python', '自动化工具'],
        suggestedLevel: 'beginner'
      },
      {
        value: 'hobby',
        label: '纯兴趣爱好',
        icon: '🎨',
        description: '探索技术的乐趣',
        tags: ['游戏开发', 'UI/UX设计', '创意编程'],
        suggestedLevel: 'beginner'
      }
    ],
    multiSelect: true,
    minSelect: 1,
    maxSelect: 2
  },
  {
    id: 'experience',
    aiMessage: '**你现在处于什么阶段？**',
    options: [
      {
        value: 'absolute_beginner',
        label: '完全零基础',
        icon: '🌱',
        description: '从未写过代码，想从头学起',
        difficultyRange: [1.0, 2.0],
        initialProjects: 'fundamentals',
        estimatedWeeks: 12,
        levelMapping: 1
      },
      {
        value: 'some_basics',
        label: '学过一点点',
        icon: '🌿',
        description: '了解HTML/CSS或某个语言基础',
        difficultyRange: [1.5, 2.8],
        initialProjects: 'intermediate',
        estimatedWeeks: 8,
        levelMapping: 2
      },
      {
        value: 'can_code',
        label: '会写代码',
        icon: '🌳',
        description: '能独立做简单项目，想学新技术',
        difficultyRange: [2.0, 3.5],
        initialProjects: 'advanced',
        estimatedWeeks: 6,
        levelMapping: 4
      },
      {
        value: 'experienced',
        label: '有工作经验',
        icon: '🌲',
        description: '做过商业项目，想系统提升',
        difficultyRange: [2.5, 5.0],
        initialProjects: 'professional',
        estimatedWeeks: 4,
        levelMapping: 6
      }
    ],
    multiSelect: false
  }
];

const QuickChat: React.FC<QuickChatProps> = ({ userId, onComplete, onSkip }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [selectedOptions, setSelectedOptions] = useState<any[]>([]);
  const [isAITyping, setIsAITyping] = useState(false);

  const currentQuestion = optimizedQuickChatFlow[currentStep];

  const handleOptionClick = (option: any) => {
    if (currentQuestion.multiSelect) {
      const isSelected = selectedOptions.some(opt => opt.value === option.value);
      if (isSelected) {
        setSelectedOptions(selectedOptions.filter(opt => opt.value !== option.value));
      } else {
        if (selectedOptions.length < currentQuestion.maxSelect) {
          setSelectedOptions([...selectedOptions, option]);
        }
      }
    } else {
      setSelectedOptions([option]);
      // 单选时自动进入下一步
      setTimeout(() => handleContinue([option]), 300);
    }
  };

  const handleContinue = async (opts: any[] = selectedOptions) => {
    const newAnswers = {
      ...answers,
      [currentQuestion.id]: opts
    };
    setAnswers(newAnswers);

    setIsAITyping(true);
    await new Promise(resolve => setTimeout(resolve, 600));
    setIsAITyping(false);

    if (currentStep < optimizedQuickChatFlow.length - 1) {
      setCurrentStep(currentStep + 1);
      setSelectedOptions([]);
    } else {
      onComplete(newAnswers);
    }
  };

  const isSelected = (value: string) => {
    return selectedOptions.some(opt => opt.value === value);
  };

  return (
    <div className="quick-chat">
      <div className="ai-section">
        <Avatar
          src="https://api.dicebear.com/7.x/bottts/svg?seed=ai-tutor"
          size={64}
          className={isAITyping ? 'typing' : ''}
        />

        <div className="ai-message-bubble">
          <div style={{ whiteSpace: 'pre-line' }}>{currentQuestion.aiMessage}</div>
          {isAITyping && (
            <div className="typing-indicator">
              <span></span>
              <span></span>
              <span></span>
            </div>
          )}
        </div>
      </div>

      <div className={`options-grid ${currentQuestion.multiSelect ? 'multi' : 'single'}`}>
        {currentQuestion.options.map(option => (
          <div
            key={option.value}
            className={`option-card ${isSelected(option.value) ? 'selected' : ''}`}
            onClick={() => handleOptionClick(option)}
          >
            {currentQuestion.multiSelect && (
              <Checkbox checked={isSelected(option.value)} className="card-checkbox" />
            )}

            <div className="card-content">
              <div className="card-header">
                <span className="card-icon">{option.icon}</span>
                <h4>{option.label}</h4>
              </div>
              <p className="card-description">{option.description}</p>
            </div>

            {isSelected(option.value) && !currentQuestion.multiSelect && (
              <CheckCircleFilled className="selected-icon" />
            )}
          </div>
        ))}
      </div>

      {currentQuestion.multiSelect && (
        <div className="chat-actions">
          <Button
            type="primary"
            size="large"
            disabled={selectedOptions.length < currentQuestion.minSelect}
            onClick={() => handleContinue()}
          >
            继续 ({selectedOptions.length}/{currentQuestion.maxSelect})
          </Button>
        </div>
      )}

      <div className="chat-footer">
        <div className="progress-dots">
          {optimizedQuickChatFlow.map((_, index) => (
            <div
              key={index}
              className={`dot ${index === currentStep ? 'active' : ''} ${index < currentStep ? 'completed' : ''}`}
            />
          ))}
        </div>
        <Button type="link" onClick={onSkip}>
          跳过，直接开始
        </Button>
      </div>
    </div>
  );
};

export default QuickChat;
