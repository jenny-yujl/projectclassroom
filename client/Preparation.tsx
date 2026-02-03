import React, { useState, useEffect } from 'react';
import { Button, Layout, Menu, Tabs, Breadcrumb, Space, Avatar, Tag, List, Card, Input, Form, Modal, message, Select } from 'antd';
import { 
  ArrowLeftOutlined, 
  SaveOutlined, 
  EyeOutlined, 
  PlusOutlined,
  FileTextOutlined,
  ExperimentOutlined,
  FolderOpenOutlined,
  AppstoreOutlined,
  DeleteOutlined,
  EditOutlined,
  DragOutlined,
  RobotOutlined
} from '@ant-design/icons';
import {
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import GuidedPreparation from './GuidedPreparation';

const { Header, Content, Sider } = Layout;

interface Stage {
  id: number;
  title: string;
  sort_order: number;
}

interface ContentItem {
  id: number;
  title: string;
  type: string;
  content?: string;
  stage_id: number;
  sort_order: number;
}

// Sortable Item Component
const SortableItem = ({ item, isSelected, onClick, onDelete }: { item: ContentItem, isSelected: boolean, onClick: () => void, onDelete: (id: number) => void }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    width: '100%',
    maxWidth: 800,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <div 
        onClick={onClick}
        style={{ 
          background: '#fff', 
          padding: '16px', 
          borderRadius: 16, 
          display: 'flex', 
          alignItems: 'center', 
          gap: 16, 
          boxShadow: isSelected ? '0 0 0 2px #4d53e8' : '0 4px 16px rgba(0,0,0,0.05)', 
          border: '1px solid #000',
          cursor: 'pointer',
          position: 'relative'
        }}
      >
        <div {...listeners} style={{ cursor: 'grab', color: '#999', padding: '4px' }}>
          <DragOutlined />
        </div>
        <div style={{ width: 44, height: 44, background: '#f0f0f0', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {item.type === 'experiment' ? <ExperimentOutlined /> : <FileTextOutlined />}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 'bold' }}>{item.title}</div>
          <div style={{ fontSize: 12, color: '#888' }}>{item.type}</div>
        </div>
        <Space>
          <Button type="text" danger icon={<DeleteOutlined />} onClick={(e) => { e.stopPropagation(); onDelete(item.id); }} />
        </Space>
      </div>
      <div style={{ width: 2, height: 40, background: '#e8eaf0', margin: '0 auto' }}></div>
    </div>
  );
};

const Preparation = ({ projectId }: { projectId: string }) => {
  const [project, setProject] = useState<any>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [activeStageId, setActiveStageId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedContentId, setSelectedContentId] = useState<number | null>(null);
  const [mode, setMode] = useState<'linear' | 'guided'>('linear');

  // Modal states
  const [isAddStageModalOpen, setIsAddStageModalOpen] = useState(false);
  const [isAddContentModalOpen, setIsAddContentModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [contentForm] = Form.useForm();
  const [attributeForm] = Form.useForm();

  const [isSelectActivityModalOpen, setIsSelectActivityModalOpen] = useState(false);
  const [virtualOrders, setVirtualOrders] = useState<any[]>([]);
  const [isLoadingContent, setIsLoadingContent] = useState(false);

  // Helper to get auth headers

  const fetchVirtualOrders = async () => {
    const headers = getAuthHeaders();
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
        setVirtualOrders(data);
      } else {
        message.error('获取创作内容失败');
      }
    } catch (error) {
      console.error('Failed to fetch virtual orders', error);
      message.error('网络请求失败');
    } finally {
      setIsLoadingContent(false);
    }
  };

  const handleAddSelectedActivity = async (activity: any) => {
    if (!activeStageId) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/contents`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title: activity.title,
          type: 'experiment', // Mapping virtual order to experiment type for now
          content: JSON.stringify(activity), // Store full activity data
          stage_id: activeStageId,
          sort_order: contents.length + 1
        })
      });
      
      if (res.ok) {
        message.success('活动添加成功');
        setIsSelectActivityModalOpen(false);
        fetchProjectData();
      }
    } catch (error) {
      message.error('添加失败');
    }
  };
  const getAuthHeaders = () => {
    const storedUser = localStorage.getItem('project_classroom_user');
    const user = storedUser ? JSON.parse(storedUser) : null;
    return {
      'Content-Type': 'application/json',
      'x-user-id': user?.id?.toString() || ''
    };
  };

  // DnD Sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetchProjectData();
  }, [projectId]);

  // Update attribute form when selected content changes
  useEffect(() => {
    if (selectedContentId) {
      const content = contents.find(c => c.id === selectedContentId);
      if (content) {
        attributeForm.setFieldsValue({
          title: content.title,
          content: content.content,
          score: 60 // Mock default score
        });
      }
    } else {
      attributeForm.resetFields();
    }
  }, [selectedContentId, contents]);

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
      
      if (data.stages && data.stages.length > 0 && !activeStageId) {
        setActiveStageId(data.stages[0].id);
      }
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch project data', error);
      setLoading(false);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (over && active.id !== over.id) {
      setContents((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        
        const newItems = arrayMove(items, oldIndex, newIndex);
        
        // Update sort_order locally for the current stage items
        // Note: This is a simplified logic. In a real app we'd need to re-index all items in the stage.
        // For now, we just reorder the array.
        
        return newItems;
      });
      
      // Ideally, call API to persist order
      // We can implement a bulk update API or update each item's sort_order
    }
  };

  const handleUpdateContentAttribute = async (values: any) => {
    if (!selectedContentId) return;
    
    // Optimistic update
    setContents(prev => prev.map(c => 
      c.id === selectedContentId ? { ...c, ...values } : c
    ));

    try {
      const content = contents.find(c => c.id === selectedContentId);
      if (!content) return;

      const res = await fetch(`/api/projects/${projectId}/contents/${selectedContentId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ...content,
          ...values
        })
      });
      
      if (res.ok) {
        message.success('属性更新成功');
      }
    } catch (error) {
      message.error('更新失败');
    }
  };

  const handleDeleteContent = async (id: number) => {
    try {
      const res = await fetch(`/api/projects/${projectId}/contents/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      if (res.ok) {
        message.success('删除成功');
        if (selectedContentId === id) setSelectedContentId(null);
        fetchProjectData();
      }
    } catch (error) {
      message.error('删除失败');
    }
  };


  const handleAddStage = async (values: any) => {
    try {
      const res = await fetch(`/api/projects/${projectId}/stages`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(values)
      });
      if (res.ok) {
        message.success('阶段添加成功');
        setIsAddStageModalOpen(false);
        form.resetFields();
        fetchProjectData();
      }
    } catch (error) {
      message.error('添加失败');
    }
  };

  const handleAddContent = async (values: any) => {
    if (!activeStageId) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/contents`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ ...values, stage_id: activeStageId })
      });
      if (res.ok) {
        message.success('内容添加成功');
        setIsAddContentModalOpen(false);
        contentForm.resetFields();
        fetchProjectData();
      }
    } catch (error) {
      message.error('添加失败');
    }
  };

  const handleOpenAddContent = () => {
     // Fetch data immediately when opening to ensure freshness
     fetchVirtualOrders();
     setIsSelectActivityModalOpen(true);
  };

  const handleModeSwitch = async () => {
    const newMode = mode === 'linear' ? 'guided' : 'linear';
    setMode(newMode);
    
    try {
      await fetch(`/api/projects/${projectId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ teaching_mode: newMode })
      });
      message.success(`已切换至${newMode === 'guided' ? '引导式' : '流程化'}模式`);
    } catch (e) {
      message.error('模式切换保存失败');
    }
  };

  const handleSaveProject = async () => {
    try {
      // 1. Save content order
      const itemsToUpdate = contents.map((c, index) => ({
        id: c.id,
        sort_order: index + 1
      }));

      const res = await fetch(`/api/projects/${projectId}/contents/reorder`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ items: itemsToUpdate })
      });

      if (res.ok) {
        message.success('项目保存成功');
      } else {
        throw new Error('保存失败');
      }
    } catch (error) {
      console.error(error);
      message.error('保存项目失败');
    }
  };

  const currentStageContents = contents.filter(c => c.stage_id === activeStageId);

  if (loading) return <div>Loading...</div>;

  return (
    <Layout style={{ height: '100vh' }}>
      {/* Header */}
      <Header style={{ background: '#fff', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: 120, height: 32, background: '#eee', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>LOGO</div>
          <div style={{ width: 1, height: 24, background: '#ccc' }}></div>
          <span style={{ fontSize: 16, fontWeight: 'bold' }}>项目管理</span>
        </div>
        <div style={{ fontSize: 16 }}>{project?.title || '未命名项目'}</div>
        <Space>
          <Button 
            icon={mode === 'linear' ? <RobotOutlined /> : <AppstoreOutlined />} 
            onClick={handleModeSwitch}
            type={mode === 'guided' ? 'primary' : 'default'}
          >
            {mode === 'linear' ? '切换到引导模式' : '切换到流程模式'}
          </Button>
          <Button icon={<EyeOutlined />} style={{ borderRadius: 20 }} onClick={() => window.open(`/classroom/${projectId}`, '_blank')}>预览项目</Button>
          <Button type="primary" icon={<SaveOutlined />} style={{ borderRadius: 20, background: '#000' }} onClick={handleSaveProject}>保存项目</Button>
        </Space>
      </Header>

      {mode === 'guided' ? (
        <GuidedPreparation 
          projectId={projectId} 
          project={project} 
          stages={stages} 
          onBack={() => setMode('linear')} 
        />
      ) : (
        <>
          {/* Stage Bar */}
          <div style={{ background: '#fff', padding: '12px 24px', borderBottom: '1px solid #f0f0f0', display: 'flex', gap: '12px', overflowX: 'auto' }}>
            {stages.map((stage, index) => (
              <div 
                key={stage.id}
                onClick={() => setActiveStageId(stage.id)}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '8px', 
                  padding: '8px 16px', 
                  borderRadius: '20px', 
                  border: activeStageId === stage.id ? '1px solid #4d53e8' : '1px solid #eaebf2',
                  cursor: 'pointer',
                  background: activeStageId === stage.id ? '#f0f1ff' : '#fff'
                }}
              >
                <div style={{ 
                  width: 24, 
                  height: 24, 
                  borderRadius: '50%', 
                  background: activeStageId === stage.id ? '#4d53e8' : '#d8d8dc',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 12
                }}>
                  {index + 1}
                </div>
                <span style={{ color: activeStageId === stage.id ? '#4d53e8' : '#333' }}>{stage.title}</span>
              </div>
            ))}
            <Button type="dashed" icon={<PlusOutlined />} style={{ borderRadius: 20 }} onClick={() => setIsAddStageModalOpen(true)}>
              自定义阶段
            </Button>
          </div>

          <div style={{ padding: '24px 24px 0 24px' }}>
             <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenAddContent}>添加内容</Button>
          </div>

          <Layout>
            {/* Left Sidebar */}
            <Sider width={280} theme="light" style={{ borderRight: '1px solid #f0f0f0', padding: '24px' }}>
              <div style={{ marginBottom: 24 }}>
                <h3>路径组件列表</h3>
              </div>
              <Space direction="vertical" style={{ width: '100%' }} size="middle">
                <Card size="small" hoverable style={{ background: '#f9f9f9', cursor: 'grab' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <FileTextOutlined style={{ fontSize: 20, color: '#ff7a45' }} />
                    <span>课程内容</span>
                    <PlusOutlined style={{ marginLeft: 'auto', color: '#ccc' }} onClick={() => {
                      contentForm.setFieldsValue({ type: 'article', title: '新课程内容' });
                      setIsAddContentModalOpen(true);
                    }} />
                  </div>
                </Card>
                <Card size="small" hoverable style={{ background: '#f9f9f9', cursor: 'grab' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <ExperimentOutlined style={{ fontSize: 20, color: '#52c41a' }} />
                    <span>实验</span>
                    <PlusOutlined style={{ marginLeft: 'auto', color: '#ccc' }} onClick={() => {
                      fetchVirtualOrders();
                      setIsSelectActivityModalOpen(true);
                    }} />
                  </div>
                </Card>
                <Card size="small" hoverable style={{ background: '#f9f9f9', cursor: 'grab' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <FolderOpenOutlined style={{ fontSize: 20, color: '#1890ff' }} />
                    <span>本地文件</span>
                    <PlusOutlined style={{ marginLeft: 'auto', color: '#ccc' }} onClick={() => {
                      contentForm.setFieldsValue({ type: 'file', title: '新文件' });
                      setIsAddContentModalOpen(true);
                    }} />
                  </div>
                </Card>
                <Card size="small" hoverable style={{ background: '#f9f9f9', cursor: 'grab' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <AppstoreOutlined style={{ fontSize: 20, color: '#722ed1' }} />
                    <span>插件</span>
                    <PlusOutlined style={{ marginLeft: 'auto', color: '#ccc' }} onClick={() => {
                      contentForm.setFieldsValue({ type: 'plugin', title: '新插件' });
                      setIsAddContentModalOpen(true);
                    }} />
                  </div>
                </Card>
              </Space>
            </Sider>

            {/* Main Content Area */}
            <Content style={{ padding: '24px', background: '#f7f7fc', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', overflowY: 'auto' }}>
              {/* Stage Header in Canvas */}
              <div style={{ width: '100%', maxWidth: 800, background: '#fff', padding: '16px', borderRadius: 16, display: 'flex', alignItems: 'center', gap: 16, boxShadow: '0 4px 16px rgba(0,0,0,0.05)' }}>
                <div style={{ background: '#4d53e8', color: '#fff', padding: '4px 12px', borderRadius: 20, fontWeight: 'bold' }}>
                  {stages.findIndex(s => s.id === activeStageId) + 1}
                </div>
                <span style={{ fontSize: 16, fontWeight: 'bold' }}>
                  阶段{stages.findIndex(s => s.id === activeStageId) + 1}：{stages.find(s => s.id === activeStageId)?.title}
                </span>
              </div>

              {/* Flow Line */}
              <div style={{ width: 2, height: 40, background: '#e8eaf0' }}></div>

              {/* Content Items with DnD */}
              <DndContext 
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext 
                  items={currentStageContents.map(c => c.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {currentStageContents.length > 0 ? currentStageContents.map((item) => (
                    <SortableItem 
                      key={item.id} 
                      item={item} 
                      isSelected={selectedContentId === item.id}
                      onClick={() => setSelectedContentId(item.id)}
                      onDelete={handleDeleteContent}
                    />
                  )) : (
                    <div style={{ color: '#999' }}>暂无内容，请从左侧添加</div>
                  )}
                </SortableContext>
              </DndContext>

              {/* Add Button at Bottom */}
              <div style={{ width: 2, height: 40, background: '#e8eaf0' }}></div>
              <div style={{ width: 40, height: 40, borderRadius: '50%', border: '1px solid #000', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', cursor: 'pointer' }} onClick={() => {
                fetchVirtualOrders();
                setIsSelectActivityModalOpen(true);
              }}>
                <PlusOutlined />
              </div>

            </Content>

            {/* Right Sidebar */}
            <Sider width={300} theme="light" style={{ borderLeft: '1px solid #f0f0f0', padding: '24px' }}>
              <h3>属性编辑区</h3>
              <div style={{ marginTop: 24 }}>
                {selectedContentId ? (
                  <Form form={attributeForm} layout="vertical" onFinish={handleUpdateContentAttribute}>
                    <Form.Item name="title" label="活动名称">
                      <Input placeholder="xxxxxxxx活动名称" />
                    </Form.Item>
                    <Form.Item name="content" label="活动描述/内容">
                      <Input.TextArea placeholder="xxxxxxxxxxxx" rows={4} />
                    </Form.Item>
                    <Form.Item name="score" label="活动通过分数">
                      <Space>
                        <Input style={{ width: 80 }} />
                        <span>分</span>
                      </Space>
                    </Form.Item>
                    <Form.Item>
                      <Button type="primary" htmlType="submit" style={{ borderRadius: 20, background: '#000' }}>
                        保存设置
                      </Button>
                    </Form.Item>
                  </Form>
                ) : (
                  <p style={{ color: '#888' }}>选中画布中的元素以编辑属性</p>
                )}
              </div>
            </Sider>
          </Layout>

          {/* Add Stage Modal */}
          <Modal title="添加自定义阶段" open={isAddStageModalOpen} onCancel={() => setIsAddStageModalOpen(false)} onOk={() => form.submit()}>
            <Form form={form} onFinish={handleAddStage}>
              <Form.Item name="title" label="阶段名称" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Form>
          </Modal>

          {/* Add Content Modal */}
          <Modal title="添加内容" open={isAddContentModalOpen} onCancel={() => setIsAddContentModalOpen(false)} onOk={() => contentForm.submit()}>
            <Form form={contentForm} onFinish={handleAddContent} layout="vertical">
              <Form.Item name="title" label="标题" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="type" label="类型" rules={[{ required: true }]}>
                <Select>
                  <Select.Option value="article">课程内容</Select.Option>
                  <Select.Option value="experiment">实验</Select.Option>
                  <Select.Option value="file">本地文件</Select.Option>
                  <Select.Option value="plugin">插件</Select.Option>
                </Select>
              </Form.Item>
              <Form.Item name="content" label="内容/链接">
                <Input.TextArea />
              </Form.Item>
            </Form>
          </Modal>
          {/* Select Activity Modal */}
          <Modal 
            title={`选择创作中心内容 (${virtualOrders.length})`}
            open={isSelectActivityModalOpen} 
            onCancel={() => setIsSelectActivityModalOpen(false)}
            footer={null}
            width={800}
          >
            <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
              <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Button 
                  type="primary" 
                  icon={<PlusOutlined />} 
                  onClick={() => window.open('/create-virtual-order', '_blank')}
                >
                  新建虚拟工单
                </Button>
                <Button 
                  icon={<RobotOutlined />} 
                  onClick={fetchVirtualOrders} 
                  loading={isLoadingContent}
                >
                  刷新列表
                </Button>
              </div>
              
              <List
                loading={isLoadingContent}
                dataSource={virtualOrders}
                renderItem={(item) => (
                  <List.Item
                    actions={[
                      <Button type="primary" size="small" onClick={() => handleAddSelectedActivity(item)}>
                        添加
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
              {!isLoadingContent && virtualOrders.length === 0 && (
                <div style={{ textAlign: 'center', padding: '20px', color: '#999' }}>
                  暂无活动，请点击上方按钮新建
                </div>
              )}
            </div>
          </Modal>
        </>
      )}
    </Layout>
  );
};

export default Preparation;