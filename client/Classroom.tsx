import React, { useState, useEffect, useRef } from 'react';
import { Layout, Button, Menu, List, Card, Avatar, Input, Space, Tag, message, Typography, Tabs, Badge, Divider, Modal } from 'antd';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  RightOutlined,
  LeftOutlined,
  SendOutlined,
  RobotOutlined,
  UserOutlined,
  BulbOutlined,
  CodeOutlined,
  SearchOutlined,
  TranslationOutlined,
  FileTextOutlined,
  ExperimentOutlined,
  FolderOpenOutlined,
  AppstoreOutlined,
  ThunderboltOutlined,
  LikeOutlined,
  StarOutlined,
  ClockCircleOutlined,
  PlusOutlined
} from '@ant-design/icons';
import ActivityDetailModal from './components/ActivityDetailModal';

const { Header, Content, Sider, Footer } = Layout;
const { Title, Text, Paragraph } = Typography;

interface ClassroomProps {
  projectId: string;
}

interface Message {
  id: string;
  sender: 'user' | 'ai';
  content: React.ReactNode;
  timestamp: number;
}

const AISkills = [
  { id: 'search', title: '联网搜索', icon: <SearchOutlined />, color: '#1890ff' },
  { id: 'code', title: '代码辅助', icon: <CodeOutlined />, color: '#52c41a' },
  { id: 'translate', title: '智能翻译', icon: <TranslationOutlined />, color: '#722ed1' },
  { id: 'explain', title: '深度解释', icon: <BulbOutlined />, color: '#faad14' },
];

const Classroom: React.FC<ClassroomProps> = ({ projectId }) => {
  const [project, setProject] = useState<any>(null);
  const [stages, setStages] = useState<any[]>([]);
  const [contents, setContents] = useState<any[]>([]);
  const [aiConfig, setAiConfig] = useState<any>(null);
  const [activeStageId, setActiveStageId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Chat State
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Self-study flow state
  const [isStudyFlowStarted, setIsStudyFlowStarted] = useState(false);

  // Activity View State
  const [currentActivity, setCurrentActivity] = useState<any>(null);
  
  // Submission State
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [submissionContent, setSubmissionContent] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Text Selection State
  const [selectionTooltip, setSelectionTooltip] = useState<{
    visible: boolean;
    x: number;
    y: number;
    text: string;
  }>({ visible: false, x: 0, y: 0, text: '' });

  // Activity Detail Modal State
  const [activityModalVisible, setActivityModalVisible] = useState(false);
  const [selectedActivityId, setSelectedActivityId] = useState<string>('');
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('project_classroom_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const stripHtml = (html: string) => {
    if (!html) return '';
    return html.replace(/<[^>]*>?/gm, '');
  };

  // Helper to get auth headers
  const getAuthHeaders = () => {
    const storedUser = localStorage.getItem('project_classroom_user');
    const user = storedUser ? JSON.parse(storedUser) : null;
    return {
      'Content-Type': 'application/json',
      'x-user-id': user?.id?.toString() || ''
    };
  };

  useEffect(() => {
    console.log('Classroom component mounted, loading:', loading, 'project:', project);
  }, [loading, project]);

  useEffect(() => {
    fetchProjectData();
  }, [projectId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchProjectData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/projects/${projectId}`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      setProject(data);
      setStages(data.stages || []);
      setContents(data.contents || []);
      setAiConfig(data.aiConfig || {});
      
      let initialStageId = null;
      if (data.stages && data.stages.length > 0) {
        initialStageId = data.stages[0].id;
        setActiveStageId(initialStageId);
      }
      
      // Load chat history
      try {
        const msgRes = await fetch(`/api/projects/${projectId}/messages`, {
           headers: getAuthHeaders()
        });
        if (msgRes.ok) {
           const historyMessages = await msgRes.json();
           // Convert to frontend Message format
           const formattedMessages: Message[] = historyMessages.map((m: any) => ({
             id: m.id.toString(),
             sender: m.sender,
             content: m.content,
             timestamp: new Date(m.created_at).getTime()
           }));
           
           if (formattedMessages.length > 0) {
             setMessages(formattedMessages);
           } else {
             // Initialize chat if guided mode and no history
             if (data.teaching_mode === 'guided' && data.aiConfig?.welcome_message) {
               setMessages([{
                 id: 'welcome',
                 sender: 'ai',
                 content: data.aiConfig.welcome_message,
                 timestamp: Date.now()
               }]);
             }
           }
        }
      } catch (err) {
        console.error('Failed to load chat history', err);
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch project data', error);
      setLoading(false);
    }
  };

  const handleStartStudyFlow = () => {
    if (isStudyFlowStarted) return;
    setIsStudyFlowStarted(true);

    const flowMessages: Message[] = [
      {
        id: 'flow-1',
        sender: 'ai',
        content: '老李，冷启动中学习助理为您执行，数据正在加载中',
        timestamp: Date.now()
      },
      {
        id: 'flow-2',
        sender: 'ai',
        content: '这一次项目包含 4 个任务。你准备好了吗？完整完成所有任务，你将获得最少一项增值，并增加 40 分的贡献积分',
        timestamp: Date.now() + 500
      },
      {
        id: 'flow-3',
        sender: 'ai',
        content: '是否准备好完成指定任务',
        timestamp: Date.now() + 1000
      },
      {
        id: 'flow-4',
        sender: 'user',
        content: (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, background: '#f5f5f5', borderRadius: 8 }}>
            <div style={{ width: 40, height: 40, background: '#333', borderRadius: 4 }}></div>
            <div>
              <div style={{ fontWeight: 'bold' }}>xxxxxxxx（活动名称）</div>
            </div>
          </div>
        ),
        timestamp: Date.now() + 1500
      },
      {
        id: 'flow-5',
        sender: 'ai',
        content: '亲，先准备，先完成一个任务，你已经获得了 80%的评分，你欠缺了“xxxx-操作项”',
        timestamp: Date.now() + 2000
      },
      {
        id: 'flow-6',
        sender: 'ai',
        content: '系统正在生成中，请等待...',
        timestamp: Date.now() + 2500
      }
    ];

    let delay = 0;
    flowMessages.forEach(msg => {
      setTimeout(() => {
        setMessages(prev => [...prev, msg]);
      }, delay);
      delay += 800;
    });
  };

  const sendMessage = async (content: string) => {
    const newUserMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      content: content,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, newUserMsg]);

    try {
      // Find current stage for context
      const currentStage = stages.find(s => s.id === activeStageId);
      const stageContext = currentStage ? `User is currently in stage: ${currentStage.title}. Stage Guidance: ${currentStage.ai_guidance || 'None'}` : '';

      // Prepare history for API (last 10 messages)
      const history = messages.slice(-10).map(m => ({
        sender: m.sender,
        content: m.content
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ 
          message: newUserMsg.content,
          history: [
            ...history,
          ],
          context: stageContext,
          projectId,
          stageId: activeStageId
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to get response');
      }

      // Create placeholder for AI response
      const aiMsgId = (Date.now() + 1).toString();
      setMessages(prev => [...prev, {
        id: aiMsgId,
        sender: 'ai',
        content: '', // Start empty
        timestamp: Date.now()
      }]);

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No reader available');

      const decoder = new TextDecoder();
      let accumulatedContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6);
            if (dataStr === '[DONE]') continue;
            
            try {
              const data = JSON.parse(dataStr);
              if (data.error) {
                 accumulatedContent = data.error; // Show error as content
              } else if (data.content) {
                 accumulatedContent += data.content;
              }
              
              // Update UI with accumulated content
              setMessages(prev => prev.map(msg => 
                msg.id === aiMsgId 
                  ? { ...msg, content: accumulatedContent }
                  : msg
              ));
            } catch (e) {
              console.warn('Error parsing SSE chunk', e);
            }
          }
        }
      }
    } catch (error: any) {
      console.error('AI Chat Error:', error);
      const errorMsg: Message = {
        id: (Date.now() + 2).toString(),
        sender: 'ai',
        content: `System Error: ${error.message || '连接中断'}`,
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, errorMsg]);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;
    const msg = inputMessage;
    setInputMessage('');
    await sendMessage(msg);
  };


  const handleActivityClick = async (activityId: string, title?: string) => {
    // Check prefix
    let type = 'project'; // default
    let id = activityId;
    
    if (activityId.startsWith('p-')) {
        type = 'project';
        id = activityId.substring(2);
    } else if (activityId.startsWith('l-')) {
        type = 'library';
        id = activityId.substring(2);
    }

    // Fallback function for AI generation
    const tryGenerateActivity = async () => {
        if (!title) {
             message.error('无法加载活动详情');
             return;
        }
        try {
             message.loading({ content: '正在为您生成个性化活动内容...', key: 'load_activity' });
             const res = await fetch('/api/ai/generate-activity', {
                 method: 'POST',
                 headers: getAuthHeaders(),
                 body: JSON.stringify({ 
                     title, 
                     projectId,
                     context: `User is in stage ${activeStageId}`
                 })
             });
             if (res.ok) {
                 const data = await res.json();
                 setCurrentActivity(data);
                 message.success({ content: '活动内容已生成', key: 'load_activity' });
             } else {
                 throw new Error('Generation failed');
             }
        } catch (e) {
             message.error({ content: '生成活动内容失败', key: 'load_activity' });
        }
    };

    if (type === 'project') {
        // 1. Try to find in local contents
        const localContent = contents.find(c => c.id.toString() === id);
        if (localContent) {
            let parsedContent = localContent;
            // Parse content JSON if needed
            try {
                if (typeof localContent.content === 'string' && (localContent.content.startsWith('{') || localContent.content.startsWith('['))) {
                    const json = JSON.parse(localContent.content);
                    parsedContent = { ...localContent, ...json };
                }
            } catch(e) {}
            setCurrentActivity(parsedContent);
            return;
        }
        // Not found locally, try generate
        console.log('Project activity not found locally, trying generation...');
        await tryGenerateActivity();
    } else {
        // Library activity - fetch from API
        try {
            message.loading({ content: '加载活动详情...', key: 'load_activity' });
            const res = await fetch(`/api/virtual-orders/${id}`, {
                headers: getAuthHeaders()
            });
            if (res.ok) {
                const data = await res.json();
                setCurrentActivity({
                    ...data,
                    type: 'library_activity' // Marker for UI if needed
                });
                message.success({ content: '加载成功', key: 'load_activity' });
            } else {
                // Not found remotely, try generate
                await tryGenerateActivity();
            }
        } catch(e) {
            // Error, try generate
            await tryGenerateActivity();
        }
    }
  };

  const handleActivitySubmitSuccess = (feedback: string) => {
    // Add AI feedback to chat messages
    const feedbackMsg: Message = {
      id: Date.now().toString(),
      sender: 'ai',
      content: feedback,
      timestamp: Date.now()
    };
    setMessages(prev => [...prev, feedbackMsg]);
  };

  const renderMessageContent = (content: React.ReactNode) => {
    if (typeof content !== 'string') return content;
    
    // Regex for [Title](activity://id) - refined to support flexible IDs
    // Matches: [Title](activity://p-123), [Title](activity://generated-123), etc.
    // Use [^)]+ to match any character except closing parenthesis for ID
    const parts = content.split(/(\[[^\]]+\]\(activity:\/\/[^)]+\))/g);
    
    return parts.map((part, index) => {
        const match = part.match(/^\[(.*?)\]\(activity:\/\/([^)]+)\)$/);
        if (match) {
            const title = match[1];
            const id = match[2].trim();
            return (
                <span 
                    key={index} 
                    style={{ 
                        color: '#1890ff', 
                        cursor: 'pointer', 
                        textDecoration: 'underline', 
                        fontWeight: 'bold',
                        margin: '0 4px',
                        padding: '2px 6px',
                        background: 'rgba(24, 144, 255, 0.1)',
                        borderRadius: '4px'
                    }}
                    onClick={() => handleActivityClick(id, title)}
                >
                    <ExperimentOutlined style={{ marginRight: 4 }} />
                    {title}
                </span>
            );
        }
        // Render remaining text
        return part;
    });
  };

  const handleSubmit = async () => {
    setIsSubmitModalOpen(false);
    
    // Call the completion API
    try {
        message.loading({ content: '提交中...', key: 'submit_project' });
        
        const res = await fetch(`/api/projects/${projectId}/complete`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                completionQuality: 0.9, // Mock quality for now, could be assessed by AI
                actualDuration: 60, // Mock duration
                totalMessages: messages.length,
                hintRequests: 0,
                directAnswers: 0,
                submissionContent // Send content for potential AI review
            })
        });
        
        const data = await res.json();
        
        if (data.success) {
            setIsSubmitted(true);
            message.success({ content: '提交成功！经验值 +' + data.data.expEarned, key: 'submit_project' });
            
            if (data.data.leveledUp) {
                Modal.success({
                    title: '恭喜升级！',
                    content: `您已升级到 Lv.${data.data.newLevel}！继续加油！`
                });
            }
            
            // Add user submission message to chat AND trigger AI response
            const submissionText = `【任务提交】我已完成活动"${currentActivity?.title}"。提交内容：${submissionContent}`;
            sendMessage(submissionText);
        } else {
            message.error({ content: '提交失败: ' + data.error, key: 'submit_project' });
        }
    } catch (e) {
        message.error({ content: '提交请求失败', key: 'submit_project' });
    }
  };

  const handleAddToChat = () => {
    setInputMessage(prev => prev + (prev ? '\n' : '') + selectionTooltip.text);
    setSelectionTooltip(prev => ({ ...prev, visible: false }));
    window.getSelection()?.removeAllRanges();
  };

  const handleTextSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      setSelectionTooltip(prev => ({ ...prev, visible: false }));
      return;
    }

    const text = selection.toString().trim();
    if (!text) {
      setSelectionTooltip(prev => ({ ...prev, visible: false }));
      return;
    }

    // Only show if selection is within the operation area (optional check, but good for UX)
    // For simplicity, we just check if text is valid
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    
    setSelectionTooltip({
      visible: true,
      x: rect.left + rect.width / 2,
      y: rect.top - 10, // Slightly above
      text: text
    });
  };

  const handleNextStage = () => {
    const currentIndex = stages.findIndex(s => s.id === activeStageId);
    if (currentIndex < stages.length - 1) {
      setActiveStageId(stages[currentIndex + 1].id);
      message.success('进入下一阶段');
    } else {
      message.success('恭喜！您已完成所有阶段的学习');
    }
  };

  const handlePrevStage = () => {
    const currentIndex = stages.findIndex(s => s.id === activeStageId);
    if (currentIndex > 0) {
      setActiveStageId(stages[currentIndex - 1].id);
    }
  };

  const renderContentIcon = (type: string) => {
    switch(type) {
      case 'experiment': return <ExperimentOutlined style={{ fontSize: 24, color: '#52c41a' }} />;
      case 'file': return <FolderOpenOutlined style={{ fontSize: 24, color: '#1890ff' }} />;
      case 'plugin': return <AppstoreOutlined style={{ fontSize: 24, color: '#722ed1' }} />;
      default: return <FileTextOutlined style={{ fontSize: 24, color: '#ff7a45' }} />;
    }
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Loading...</div>;

  // Force Guided Mode for development/testing as per user requirement to see the new layout
  const isLinear = false; 

  return (
    <Layout style={{ height: '100vh', background: '#f5f6fa' }}>
      <Header style={{ background: '#fff', borderBottom: '1px solid #e8e8e8', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 10, height: 64, position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontWeight: 'bold', fontSize: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 24, height: 24, background: '#000', borderRadius: 4 }}></div>
            项目酷
          </div>
        </div>

        <div style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', fontSize: 16, fontWeight: 'bold', color: '#333' }}>
          {project?.title}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Tag color="success" icon={<CheckCircleOutlined />}>专注技能体验</Tag>
          <Avatar src={project?.cover_image || "https://api.dicebear.com/7.x/avataaars/svg?seed=guest"} icon={<UserOutlined />} />
        </div>
      </Header>

      <Layout style={{ padding: 0, background: '#f5f6fa' }}>
        {isLinear ? (
           // Linear Mode View (Existing)
           <>
            <Sider width={280} theme="light" style={{ borderRight: '1px solid #e8e8e8', overflowY: 'auto', borderRadius: 8, marginRight: 24 }}>
              <div style={{ padding: '24px 16px' }}>
                <Title level={5} style={{ marginBottom: 16 }}>学习路径</Title>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {stages.map((stage, index) => {
                    const isActive = stage.id === activeStageId;
                    const activeIndex = stages.findIndex(s => s.id === activeStageId);
                    const isPassed = index < activeIndex;

                    return (
                      <div 
                        key={stage.id}
                        onClick={() => setActiveStageId(stage.id)}
                        style={{
                          padding: 16,
                          borderRadius: 12,
                          background: isActive ? '#e6f7ff' : '#fff',
                          border: isActive ? '1px solid #1890ff' : '1px solid #f0f0f0',
                          cursor: 'pointer',
                          transition: 'all 0.3s',
                          opacity: isPassed ? 0.6 : 1
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <Tag color={isActive ? 'blue' : isPassed ? 'success' : 'default'}>
                            Step {index + 1}
                          </Tag>
                          {isPassed && <CheckCircleOutlined style={{ color: '#52c41a' }} />}
                        </div>
                        <div style={{ fontWeight: 'bold', color: isActive ? '#1890ff' : '#333' }}>{stage.title}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Sider>

            <Content style={{ overflowY: 'hidden', display: 'flex', flexDirection: 'column', background: '#fff', borderRadius: 8, padding: 24 }}>
              <div style={{ flex: 1, overflowY: 'auto', paddingRight: 8 }}>
                <div style={{ maxWidth: 900, margin: '0 auto' }}>
                  <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Title level={3} style={{ margin: 0 }}>
                      {stages.find(s => s.id === activeStageId)?.title}
                    </Title>
                    <Space>
                      <Button onClick={handlePrevStage} disabled={stages.findIndex(s => s.id === activeStageId) === 0} icon={<LeftOutlined />}>上一步</Button>
                      <Button type="primary" onClick={handleNextStage} disabled={stages.findIndex(s => s.id === activeStageId) === stages.length - 1}>下一步 <RightOutlined /></Button>
                    </Space>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                    {contents.filter(c => c.stage_id === activeStageId).length > 0 ? (
                      contents.filter(c => c.stage_id === activeStageId).map(content => (
                        <Card 
                          key={content.id} 
                          hoverable
                          style={{ borderRadius: 12, overflow: 'hidden' }}
                          bodyStyle={{ padding: 0 }}
                        >
                          <div style={{ padding: 24, display: 'flex', gap: 24 }}>
                            <div style={{ 
                              width: 64, height: 64, 
                              borderRadius: 12, 
                              background: '#f5f5f5', 
                              display: 'flex', alignItems: 'center', justifyContent: 'center' 
                            }}>
                              {renderContentIcon(content.type)}
                            </div>
                            <div style={{ flex: 1 }}>
                              <Title level={4} style={{ marginTop: 0 }}>{content.title}</Title>
                              <Paragraph type="secondary" ellipsis={{ rows: 2 }}>{content.content || '暂无详细描述'}</Paragraph>
                              <Space>
                                <Button type="primary" ghost>开始学习</Button>
                                <Button>查看详情</Button>
                              </Space>
                            </div>
                          </div>
                        </Card>
                      ))
                    ) : (
                      <div style={{ textAlign: 'center', padding: 60, color: '#999', background: '#fff', borderRadius: 12 }}>
                        <FolderOpenOutlined style={{ fontSize: 48, marginBottom: 16 }} />
                        <p>本阶段暂无学习内容</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Content>
           </>
        ) : (
          // Guided Mode View (New Design - 3 Column Layout)
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#f5f6fa' }}>
            
            {/* Stages Bar (Under Navigation) */}
            <div style={{ background: '#fff', borderBottom: '1px solid #e1e1e9', padding: '12px 24px', display: 'none', alignItems: 'center', gap: 12 }}>
                <span style={{ fontWeight: 'bold', color: '#666', marginRight: 8 }}>学习路径:</span>
                {stages.length > 0 ? stages.map((stage, index) => {
                    const isActive = stage.id === activeStageId;
                    return (
                    <div 
                        key={stage.id} 
                        onClick={() => setActiveStageId(stage.id)}
                        style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '8px', 
                            padding: '8px 16px', 
                            borderRadius: '20px', 
                            border: isActive ? '1px solid #333' : '1px solid #eaebf2',
                            cursor: 'pointer',
                            background: isActive ? '#333' : '#fff',
                            transition: 'all 0.3s'
                        }}
                    >
                        <div style={{ 
                          width: 24, 
                          height: 24, 
                          borderRadius: '50%', 
                          background: isActive ? '#cbf845' : '#d8d8dc',
                          color: isActive ? '#000' : '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 12,
                          fontWeight: 'bold'
                        }}>
                          {index + 1}
                        </div>
                        <span style={{ color: isActive ? '#fff' : '#333', fontSize: 14 }}>{stage.title}</span>
                    </div>
                    );
                }) : ['提出问题', '感知', '认知', '行动', '目标'].map((item, index) => (
                    <div key={item} style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '8px', 
                        padding: '8px 16px', 
                        borderRadius: '20px', 
                        border: '1px solid #eaebf2',
                        cursor: 'pointer',
                        background: '#fff'
                    }}>
                        <div style={{ 
                          width: 24, 
                          height: 24, 
                          borderRadius: '50%', 
                          background: '#d8d8dc',
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 12
                        }}>
                          {index + 1}
                        </div>
                        <span style={{ color: '#333', fontSize: 14 }}>{item}</span>
                    </div>
                ))}
            </div>

            {/* Main Content Area */}
            <div style={{ flex: 1, display: 'flex', gap: 16, padding: '16px', overflow: 'hidden' }}>
              
              {/* Left Column: Learning Assistant (AI Chat) */}
              <div style={{ width: 480, background: '#fff', borderRadius: 12, display: 'flex', flexDirection: 'column', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid #f0f0f0' }}>
                  <span style={{ fontSize: 16, fontWeight: 'bold', color: '#333' }}>学习助手</span>
                </div>
                
                {/* Stage Goal Card (Optimized) */}
                <div style={{ padding: '16px 20px', borderBottom: '1px solid #f0f0f0', background: '#fff' }}>
                   <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                         <div style={{ 
                            width: 24, height: 24, 
                            background: '#333', color: '#fff', 
                            borderRadius: '50%', 
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 14, fontWeight: 'bold'
                         }}>
                            {stages.findIndex(s => s.id === activeStageId) + 1}
                         </div>
                         <div style={{ fontSize: 16, fontWeight: 'bold' }}>
                            {stages.find(s => s.id === activeStageId)?.title || '加载中...'}
                         </div>
                         <Text type="secondary" style={{ fontSize: 12, cursor: 'pointer' }}>查看内容</Text>
                      </div>
                      
                      <div style={{ display: 'flex', gap: 8 }}>
                         <div style={{ 
                            background: '#f6ffed', 
                            border: '1px solid #b7eb8f',
                            borderRadius: '20px', 
                            padding: '4px 12px', 
                            display: 'flex', flexDirection: 'column', alignItems: 'center',
                            minWidth: 80
                         }}>
                             <span style={{ fontSize: 10, color: '#52c41a', fontWeight: 'bold' }}>解锁勋章</span>
                             <span style={{ fontSize: 16, color: '#333', fontWeight: 'bold' }}>
                                {(() => {
                                    // Calculate progress to determine badge
                                    const currentIndex = stages.findIndex(s => s.id === activeStageId);
                                    const progress = ((currentIndex) / (stages.length || 1)) * 100;
                                    
                                    if (progress >= 100) return '🎓 毕业生';
                                    if (progress >= 60) return '🌳 茁壮';
                                    if (progress >= 30) return '🌿 成长';
                                    return '🌱 萌芽';
                                })()}
                             </span>
                         </div>
                         <div style={{ 
                            background: '#f9f0ff', 
                            border: '1px solid #d3adf7',
                            borderRadius: '20px', 
                            padding: '4px 12px', 
                            display: 'flex', flexDirection: 'column', alignItems: 'center',
                            minWidth: 80
                         }}>
                             <span style={{ fontSize: 10, color: '#722ed1', fontWeight: 'bold' }}>项目进度</span>
                             <span style={{ fontSize: 16, color: '#333', fontWeight: 'bold' }}>
                                {(() => {
                                    const currentIndex = stages.findIndex(s => s.id === activeStageId);
                                    // Add some "fake" progress within stage based on messages or activities if possible
                                    // For now just stage based
                                    const baseProgress = ((currentIndex) / (stages.length || 1)) * 100;
                                    // Cap at 95 until finished
                                    return Math.min(Math.round(baseProgress), 100) + '%';
                                })()}
                             </span>
                         </div>
                      </div>
                   </div>
                   
                   <div style={{ background: '#fafafa', padding: '8px 12px', borderRadius: 8, fontSize: 13, color: '#666' }}>
                      <Text strong>最终目标：</Text>
                      {project?.vector_goal ? stripHtml(project.vector_goal) : (project?.description ? (
                          stripHtml(project.description).length > 50 ? stripHtml(project.description).substring(0, 50) + '...' : stripHtml(project.description)
                      ) : '完成该项目的所有核心任务并掌握相关技能')}
                   </div>
                </div>

                {/* Chat Area */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 16, background: '#fff' }}>
                   
                   {messages.map((msg) => (
                      <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start' }}>
                          <div style={{ display: 'flex', gap: 8, flexDirection: msg.sender === 'user' ? 'row-reverse' : 'row' }}>
                              {msg.sender === 'ai' && <div style={{ width: 32, height: 32, background: '#f0f0f0', borderRadius: 4, flexShrink: 0 }}></div>}
                              
                              <div style={{ 
                                  background: msg.sender === 'user' ? '#333' : '#f5f5f5', 
                                  color: msg.sender === 'user' ? '#fff' : '#333',
                                  padding: '10px 14px', 
                                  borderRadius: 8, 
                                  fontSize: 13, 
                                  lineHeight: 1.6,
                                  maxWidth: '85%',
                                  whiteSpace: 'pre-wrap'
                              }}>
                                 {renderMessageContent(msg.content)}
                              </div>
                          </div>
                      </div>
                   ))}
                   
                   <div ref={chatEndRef}></div>
                </div>

                {/* Input Area */}
                <div style={{ padding: 16, borderTop: '1px solid #f0f0f0', background: '#fff' }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <div style={{ flex: 1, background: '#f5f5f5', borderRadius: 4, display: 'flex', alignItems: 'center', padding: '0 8px' }}>
                       <ThunderboltOutlined style={{ color: '#999', marginRight: 8 }} />
                       <Input 
                          placeholder="说说你的想法..."
                          bordered={false}
                          style={{ fontSize: 13, padding: '8px 0' }}
                          value={inputMessage}
                          onChange={(e) => setInputMessage(e.target.value)}
                          onPressEnter={handleSendMessage}
                       />
                    </div>
                    <Button onClick={handleSendMessage} style={{ background: '#fff', color: '#666', border: '1px solid #d9d9d9', borderRadius: 4 }}>发送</Button>
                  </div>
                </div>
              </div>



              {/* Right Column: Operating Area */}
              <div style={{ flex: 1, background: '#fff', borderRadius: 12, display: 'flex', flexDirection: 'column', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                <div style={{ padding: '20px 24px 0' }}>
                   {/* Header */}
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                         <Title level={4} style={{ margin: 0, fontSize: 18 }}>操作区</Title>
                         {/* Removed Metrics and Tags from here as requested */}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                         <Button 
                            type="primary" 
                            style={{ background: isSubmitted ? '#52c41a' : '#1890ff', borderRadius: 4 }}
                            disabled={!currentActivity || isSubmitted}
                            onClick={() => setIsSubmitModalOpen(true)}
                         >
                            {isSubmitted ? '已提交' : '提交结果'}
                         </Button>
                         <span style={{ color: '#722ed1', cursor: 'pointer', fontSize: 13 }}>AI助手</span>
                      </div>
                   </div>

                   {/* Activity Title Row (New Layout) */}
                   {currentActivity && (
                       <div style={{ marginBottom: 16 }}>
                           <div style={{ fontSize: 16, fontWeight: 'bold', marginBottom: 8 }}>{currentActivity.title}</div>
                           <div style={{ display: 'flex', gap: 8 }}>
                                <Tag color="#722ed1" style={{ borderRadius: 12, border: 'none', padding: '0 12px' }}>{currentActivity.type}</Tag>
                                {currentActivity.industry && <Tag color="blue">{currentActivity.industry}</Tag>}
                           </div>
                       </div>
                   )}

                   {/* Tabs */}
                   <div style={{ borderBottom: '1px solid #f0f0f0' }}>
                      <Space size={32}>
                         <div style={{ padding: '12px 0', borderBottom: '2px solid #1890ff', color: '#1890ff', fontWeight: 'bold', cursor: 'pointer' }}>任务详情</div>
                         <div style={{ padding: '12px 0', color: '#999', cursor: 'pointer' }}>参考资料</div>
                         <div style={{ padding: '12px 0', color: '#999', cursor: 'pointer' }}>提交记录</div>
                      </Space>
                   </div>
                </div>

                {/* Content */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }} onMouseUp={handleTextSelection}>
                   {currentActivity ? (
                       <div style={{ fontSize: 14, lineHeight: 1.8, color: '#333' }}>
                          {currentActivity.cover_image && (
                              <img src={currentActivity.cover_image} alt="Cover" style={{ maxWidth: '100%', borderRadius: 8, marginBottom: 16 }} />
                          )}
                          
                          {currentActivity.requirement ? (
                              <div dangerouslySetInnerHTML={{ __html: currentActivity.requirement }} />
                          ) : (
                              <Paragraph>{currentActivity.content || '暂无详细内容'}</Paragraph>
                          )}
                          
                          {currentActivity.unit && (
                              <div style={{ marginTop: 24, padding: 16, background: '#f9f9f9', borderRadius: 8 }}>
                                  <Text strong>奖励：</Text> {currentActivity.unit} 技能币
                              </div>
                          )}
                       </div>
                   ) : (
                       <div style={{ textAlign: 'center', padding: '60px 0', color: '#999' }}>
                          <ExperimentOutlined style={{ fontSize: 48, marginBottom: 16 }} />
                          <p>请在左侧与 AI 对话，点击推荐的活动查看详情</p>
                       </div>
                   )}
                   
                   <div style={{ marginTop: 40, borderTop: '1px solid #f0f0f0', paddingTop: 16, textAlign: 'right', color: '#999', fontSize: 12 }}>
                      <div>工程变更记录（版本：v0.1）</div>
                      <div>最近更新：{new Date().toLocaleDateString()}</div>
                   </div>
                </div>
              </div>
            </div>
          </div>



        )}
      </Layout>
      <Modal
        title="提交任务结果"
        open={isSubmitModalOpen}
        onCancel={() => setIsSubmitModalOpen(false)}
        onOk={handleSubmit}
        okText="确认提交"
        cancelText="取消"
      >
        <div style={{ marginBottom: 16 }}>
            请填写您完成该活动的内容或心得：
        </div>
        <Input.TextArea 
            rows={4} 
            value={submissionContent}
            onChange={(e) => setSubmissionContent(e.target.value)}
            placeholder="在此输入您的答案..."
        />
      </Modal>

      {/* Text Selection Tooltip */}
      {selectionTooltip.visible && (
        <div
          style={{
            position: 'fixed',
            top: selectionTooltip.y,
            left: selectionTooltip.x,
            transform: 'translate(-50%, -100%)',
            background: '#333',
            color: '#fff',
            padding: '6px 12px',
            borderRadius: '4px',
            cursor: 'pointer',
            zIndex: 1000,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px',
            marginTop: '-8px'
          }}
          onClick={(e) => {
            e.stopPropagation();
            handleAddToChat();
          }}
          onMouseDown={(e) => e.preventDefault()}
        >
          <PlusOutlined style={{ color: '#52c41a' }} />
          <span style={{ fontWeight: 'bold' }}>添加到对话</span>
          <div style={{ 
            position: 'absolute', 
            bottom: '-6px', 
            left: '50%', 
            transform: 'translateX(-50%)', 
            width: 0, 
            height: 0, 
            borderLeft: '6px solid transparent', 
            borderRight: '6px solid transparent', 
            borderTop: '6px solid #333' 
          }}></div>
        </div>
      )}

      {/* Activity Detail Modal */}
      {user && (
        <ActivityDetailModal
          visible={activityModalVisible}
          activityId={selectedActivityId}
          userId={user.id}
          projectId={parseInt(projectId)}
          onClose={() => setActivityModalVisible(false)}
          onSubmitSuccess={handleActivitySubmitSuccess}
        />
      )}
    </Layout>
  );
};

export default Classroom;