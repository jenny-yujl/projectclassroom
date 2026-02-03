import React, { useState, useEffect } from 'react';
import { Layout, Button, Space, Input, Form, Card, Avatar, Tag, message, Select, List, Typography, Divider, Modal } from 'antd';
import { 
  RobotOutlined, 
  BulbOutlined, 
  CodeOutlined, 
  SearchOutlined, 
  TranslationOutlined,
  SaveOutlined,
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  ThunderboltOutlined,
  QuestionCircleOutlined,
  SyncOutlined,
  ExperimentOutlined
} from '@ant-design/icons';

const { Content, Sider } = Layout;
const { Title, Text, Paragraph } = Typography;

interface GuidedPreparationProps {
  projectId: string;
  project: any;
  stages: any[]; // Kept for interface compatibility but not used for logic
  onBack: () => void;
}

interface Skill {
  id: string;
  title: string;
  description: string;
  trigger_type: 'keyword' | 'always' | 'manual';
  trigger_content: string;
  response_style: string;
  icon_type: string;
}

const DEFAULT_SKILLS = [
  { id: 'search', title: '联网搜索', description: '允许AI搜索互联网最新信息回答学生问题', trigger_type: 'manual', trigger_content: '', response_style: 'summary', icon_type: 'search' },
  { id: 'code', title: '代码辅助', description: '帮助学生检查代码错误并提供优化建议', trigger_type: 'manual', trigger_content: '', response_style: 'detailed', icon_type: 'code' },
  { id: 'translate', title: '智能翻译', description: '将专业术语或外文资料翻译为中文', trigger_type: 'manual', trigger_content: '', response_style: 'accurate', icon_type: 'translate' },
];

const GuidedPreparation: React.FC<GuidedPreparationProps> = ({ projectId, project, onBack }) => {
  const [aiConfig, setAiConfig] = useState<any>({
    ai_name: 'AI 助教',
    ai_avatar: '',
    base_prompt: '你是一个乐于助人的教学助手，请引导学生完成项目任务。',
    welcome_message: '你好！我是你的 AI 助教，准备好开始学习了吗？'
  });
  
  const [mySkills, setMySkills] = useState<Skill[]>([]);
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [isSkillModalOpen, setIsSkillModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [skillForm] = Form.useForm();
  
  // Content adding state
  const [isContentModalOpen, setIsContentModalOpen] = useState(false);
  const [virtualOrders, setVirtualOrders] = useState<any[]>([]);
  const [isLoadingContent, setIsLoadingContent] = useState(false);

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
    if (isContentModalOpen) {
      fetchVirtualOrders();
    }
  }, [isContentModalOpen]);

  useEffect(() => {
    fetchAiConfig();
  }, [projectId]);

  const fetchAiConfig = async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/ai-config`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data && Object.keys(data).length > 0) {
        setAiConfig(data);
        form.setFieldsValue(data);
        
        if (data.skills_config) {
          try {
            const parsedSkills = JSON.parse(data.skills_config);
            setMySkills(parsedSkills);
          } catch (e) {
            console.error('Failed to parse skills config', e);
            setMySkills([]);
          }
        }
      } else {
        form.setFieldsValue(aiConfig);
      }
    } catch (error) {
      console.error('Failed to fetch AI config');
    }
  };

  const handleSaveAiConfig = async (values: any) => {
    try {
      const res = await fetch(`/api/projects/${projectId}/ai-config`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ...values,
          skills_config: mySkills
        })
      });
      if (res.ok) {
        message.success('AI 角色及技能配置已保存');
        setAiConfig(values);
      }
    } catch (error) {
      message.error('保存失败');
    }
  };

  const handleSaveSkill = (values: any) => {
    const newSkill: Skill = {
      id: editingSkill ? editingSkill.id : Date.now().toString(),
      ...values,
      icon_type: 'bulb' // Default for custom skills
    };

    if (editingSkill) {
      setMySkills(prev => prev.map(s => s.id === editingSkill.id ? newSkill : s));
    } else {
      setMySkills(prev => [...prev, newSkill]);
    }
    
    setIsSkillModalOpen(false);
    setEditingSkill(null);
    skillForm.resetFields();
    
    // Auto save to backend
    handleSaveAiConfig({ ...aiConfig });
  };

  const handleDeleteSkill = (id: string) => {
    setMySkills(prev => prev.filter(s => s.id !== id));
    // Auto save
    handleSaveAiConfig({ ...aiConfig });
  };

  const handleAddDefaultSkill = (defaultSkill: any) => {
    if (mySkills.some(s => s.id === defaultSkill.id)) {
      message.warning('该技能已添加');
      return;
    }
    setMySkills(prev => [...prev, { ...defaultSkill }]);
    handleSaveAiConfig({ ...aiConfig });
  };

  const fetchVirtualOrders = async () => {
    const headers = getAuthHeaders();
    console.log('Fetching virtual orders with headers:', headers);
    
    if (!headers['x-user-id']) {
      message.error('无法获取用户信息，请重新登录');
      return;
    }

    setIsLoadingContent(true);
    try {
      const res = await fetch('/api/virtual-orders', {
        headers: headers
      });
      if (res.ok) {
        const data = await res.json();
        console.log('Virtual orders fetched:', data);
        setVirtualOrders(data);
        if (data.length === 0) {
          // message.info('暂无创作内容'); // Removing toast to avoid annoyance if just empty
        }
      } else {
        console.error('Fetch failed status:', res.status);
        message.error('获取创作内容失败');
      }
    } catch (error) {
      console.error('Failed to fetch virtual orders', error);
      message.error('网络请求失败');
    } finally {
      setIsLoadingContent(false);
    }
  };

  const handleAddContent = async (item: any) => {
    // Default to first stage if available
    const targetStageId = stages.length > 0 ? stages[0].id : null;
    
    if (!targetStageId) {
      message.error('未找到目标阶段，无法添加内容');
      return;
    }

    try {
      const res = await fetch(`/api/projects/${projectId}/contents`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title: item.title,
          type: 'experiment',
          content: JSON.stringify(item),
          stage_id: targetStageId,
          sort_order: 999 // Append to end
        })
      });
      
      if (res.ok) {
        message.success('内容已添加至项目');
        setIsContentModalOpen(false);
      }
    } catch (error) {
      message.error('添加失败');
    }
  };

  const handleVectorize = async (item: any) => {
    try {
      message.loading({ content: '正在转向量...', key: 'vectorize' });
      const res = await fetch(`/api/virtual-orders/${item.id}/vectorize`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      
      if (res.ok) {
        message.success({ content: '转向量成功', key: 'vectorize' });
      } else {
        const err = await res.json();
        message.error({ content: `转向量失败: ${err.error}`, key: 'vectorize' });
      }
    } catch (error) {
      message.error({ content: '网络请求失败', key: 'vectorize' });
    }
  };

  const getIcon = (type: string) => {
    switch(type) {
      case 'search': return <SearchOutlined />;
      case 'code': return <CodeOutlined />;
      case 'translate': return <TranslationOutlined />;
      default: return <BulbOutlined />;
    }
  };

  return (
    <Layout style={{ height: 'calc(100vh - 64px)', background: '#f0f2f5' }}>
      {/* Left: AI Persona Config */}
      <Sider width={350} theme="light" style={{ borderRight: '1px solid #f0f0f0', padding: 24, overflowY: 'auto' }}>
        <Title level={4}><RobotOutlined /> AI 角色设定</Title>
        <Paragraph type="secondary">设定 AI 助教的基本信息和性格，让它更符合您的教学场景。</Paragraph>
        
        <Form form={form} layout="vertical" onFinish={handleSaveAiConfig} style={{ marginTop: 24 }}>
          <Form.Item name="ai_name" label="AI 名称">
            <Input prefix={<RobotOutlined />} placeholder="例如：小博老师" />
          </Form.Item>
          <Form.Item name="base_prompt" label="人设指令 (System Prompt)" tooltip="定义 AI 的性格、语气和教学风格">
            <Input.TextArea rows={6} placeholder="你是一个循循善诱的物理老师，喜欢用生活中的例子来解释复杂的概念..." />
          </Form.Item>
          <Form.Item name="welcome_message" label="开场白" tooltip="学生进入教室时 AI 说的第一句话">
            <Input.TextArea rows={3} placeholder="同学们好！今天我们要探索..." />
          </Form.Item>
          <Button type="primary" htmlType="submit" block icon={<SaveOutlined />}>保存角色设定</Button>
        </Form>
      </Sider>

      {/* Main: Skills Manager */}
      <Content style={{ padding: 24, overflowY: 'auto' }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <div>
              <Title level={3} style={{ margin: 0 }}>技能配置</Title>
              <Paragraph type="secondary" style={{ margin: 0 }}>配置 AI 助教拥有的能力，这些能力将转化为后台的标准 Prompt</Paragraph>
            </div>
            <Space>
              <Button icon={<PlusOutlined />} onClick={() => setIsContentModalOpen(true)}>
                添加内容
              </Button>
              <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingSkill(null); skillForm.resetFields(); setIsSkillModalOpen(true); }}>
                新建自定义技能
              </Button>
            </Space>
          </div>

          {/* Default Skills Gallery */}
          <Card title="推荐技能库" style={{ marginBottom: 24 }}>
            <List
              grid={{ gutter: 16, column: 3 }}
              dataSource={DEFAULT_SKILLS}
              renderItem={item => (
                <List.Item>
                  <Card 
                    hoverable 
                    actions={[
                      mySkills.some(s => s.id === item.id) 
                        ? <span style={{ color: '#52c41a' }}>已添加</span> 
                        : <a onClick={() => handleAddDefaultSkill(item)}>添加</a>
                    ]}
                  >
                    <Card.Meta
                      avatar={<Avatar style={{ backgroundColor: '#1890ff' }} icon={getIcon(item.icon_type)} />}
                      title={item.title}
                      description={<div style={{ height: 40, overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.description}</div>}
                    />
                  </Card>
                </List.Item>
              )}
            />
          </Card>

          {/* Active Skills List */}
          <Card title={`已启用技能 (${mySkills.length})`}>
            {mySkills.length > 0 ? (
              <List
                itemLayout="horizontal"
                dataSource={mySkills}
                renderItem={item => (
                  <List.Item
                    actions={[
                      <Button type="text" icon={<EditOutlined />} onClick={() => { setEditingSkill(item); skillForm.setFieldsValue(item); setIsSkillModalOpen(true); }}>编辑</Button>,
                      <Button type="text" danger icon={<DeleteOutlined />} onClick={() => handleDeleteSkill(item.id)}>移除</Button>
                    ]}
                  >
                    <List.Item.Meta
                      avatar={
                        <Avatar style={{ backgroundColor: item.trigger_type === 'always' ? '#722ed1' : '#1890ff' }} icon={getIcon(item.icon_type)} />
                      }
                      title={
                        <Space>
                          {item.title}
                          {item.trigger_type === 'keyword' && <Tag color="orange">关键词触发</Tag>}
                          {item.trigger_type === 'always' && <Tag color="purple">全局常驻</Tag>}
                        </Space>
                      }
                      description={item.description}
                    />
                  </List.Item>
                )}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
                <ThunderboltOutlined style={{ fontSize: 32, marginBottom: 16 }} />
                <p>暂无已启用技能，请从上方推荐库添加或新建自定义技能</p>
              </div>
            )}
          </Card>
        </div>
      </Content>

      {/* Skill Edit Modal */}
      <Modal
        title={editingSkill ? "编辑技能" : "新建自定义技能"}
        open={isSkillModalOpen}
        onCancel={() => setIsSkillModalOpen(false)}
        onOk={() => skillForm.submit()}
        width={600}
      >
        <Form form={skillForm} layout="vertical" onFinish={handleSaveSkill}>
          <Form.Item name="title" label="技能名称" rules={[{ required: true, message: '请输入技能名称' }]}>
            <Input placeholder="例如：物理公式查询" />
          </Form.Item>
          
          <Form.Item name="description" label="技能描述 (功能说明)" rules={[{ required: true, message: '请描述这个技能是做什么的' }]}>
            <Input.TextArea rows={2} placeholder="例如：当学生询问物理公式时，提供准确的公式和单位解释" />
          </Form.Item>
          
          <Form.Item name="trigger_type" label="触发方式" initialValue="manual">
            <Select>
              <Select.Option value="manual">手动触发 (学生点击按钮)</Select.Option>
              <Select.Option value="keyword">关键词触发 (检测到特定词汇)</Select.Option>
              <Select.Option value="always">全局常驻 (始终生效的规则)</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item 
            noStyle 
            shouldUpdate={(prev, current) => prev.trigger_type !== current.trigger_type}
          >
            {({ getFieldValue }) => 
              getFieldValue('trigger_type') === 'keyword' ? (
                <Form.Item name="trigger_content" label="触发关键词" tooltip="多个关键词用逗号分隔">
                  <Input placeholder="例如：公式, 计算, 定律" />
                </Form.Item>
              ) : null
            }
          </Form.Item>

          <Form.Item name="response_style" label="回复风格" initialValue="standard">
            <Select>
              <Select.Option value="standard">标准 (直接回答)</Select.Option>
              <Select.Option value="guide">引导式 (通过提问引导思考)</Select.Option>
              <Select.Option value="concise">简洁 (只给核心结论)</Select.Option>
              <Select.Option value="detailed">详细 (包含详细解释和例子)</Select.Option>
            </Select>
          </Form.Item>
          
          <div style={{ background: '#f9f9f9', padding: 12, borderRadius: 8, fontSize: 12, color: '#666' }}>
            <QuestionCircleOutlined /> 系统将在后台自动将这些配置转化为标准的 Prompt 格式，无需您手动编写复杂的指令。
          </div>
        </Form>
      </Modal>

      {/* Content Selection Modal */}
      <Modal
        title={`选择创作中心内容 (${virtualOrders.length})`}
        open={isContentModalOpen}
        onCancel={() => setIsContentModalOpen(false)}
        footer={null}
        width={800}
      >
        <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end' }}>
          <Button icon={<ThunderboltOutlined />} onClick={fetchVirtualOrders} loading={isLoadingContent}>刷新列表</Button>
        </div>
        <List
          loading={isLoadingContent}
          dataSource={virtualOrders}
          renderItem={(item) => (
            <List.Item
              actions={[
                <Button type="primary" size="small" onClick={() => handleAddContent(item)}>
                  添加
                </Button>,
                <Button size="small" icon={<SyncOutlined />} onClick={() => handleVectorize(item)}>
                  转向量
                </Button>
              ]}
            >
              <List.Item.Meta
                avatar={<Avatar style={{ backgroundColor: '#722ed1' }} icon={<ExperimentOutlined />} />}
                title={item.title}
                description={
                  <Space>
                    <Tag>{item.industry}</Tag>
                    <Tag>{item.product_category}</Tag>
                    <span>{new Date(item.created_at).toLocaleString()}</span>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
        {virtualOrders.length === 0 && (
          <div style={{ textAlign: 'center', padding: '20px', color: '#999' }}>
            暂无内容，请前往创作中心创建
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default GuidedPreparation;
