import React, { useState } from 'react';
import { Layout, Menu, Button, Tabs, Input, Table, Tag, Avatar, Space, Typography, Modal, message, Popconfirm } from 'antd';
import {
  AppstoreOutlined,
  FileTextOutlined,
  FolderOpenOutlined,
  ExperimentOutlined,
  FileOutlined,
  QuestionCircleOutlined,
  PlusOutlined,
  SearchOutlined,
  UserOutlined,
  MessageOutlined,
  EyeOutlined,
  EditOutlined,
  DeleteOutlined
} from '@ant-design/icons';

const { Sider, Content, Header } = Layout;
const { Title, Text } = Typography;

const CreatorCenter: React.FC = () => {
  const [activeMenu, setActiveMenu] = useState('activities');
  const [user, setUser] = useState<any>(null);
  const [virtualOrders, setVirtualOrders] = useState<any[]>([]);
  const [previewOrder, setPreviewOrder] = useState<any>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  React.useEffect(() => {
    const storedUser = localStorage.getItem('project_classroom_user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      fetchVirtualOrders(parsedUser.id);
    }
  }, []);

  const fetchVirtualOrders = async (userId: number) => {
    try {
      const res = await fetch('/api/virtual-orders', {
        headers: { 'x-user-id': userId.toString() }
      });
      if (res.ok) {
        const data = await res.json();
        setVirtualOrders(data);
      }
    } catch (error) {
      console.error('Failed to fetch virtual orders', error);
    }
  };

  const handleDeleteOrder = async (id: number) => {
    try {
      const res = await fetch(`/api/virtual-orders/${id}`, {
        method: 'DELETE',
        headers: { 'x-user-id': user?.id?.toString() }
      });
      if (res.ok) {
        message.success('删除成功');
        if (user) fetchVirtualOrders(user.id);
      } else {
        message.error('删除失败');
      }
    } catch (error) {
      message.error('网络错误');
    }
  };

  const [activeTab, setActiveTab] = useState('all');

  const menuItems = [
    { key: 'activities', icon: <AppstoreOutlined />, label: '活动', color: '#ff4d4f' },
    { key: 'communication', icon: <MessageOutlined />, label: '交流', color: '#faad14' },
    { key: 'virtual-site', icon: <ExperimentOutlined />, label: '虚拟工单', color: '#722ed1' },
    { key: 'practice', icon: <AppstoreOutlined />, label: '实践活动', color: '#1890ff' },
    { key: 'exams', icon: <FileTextOutlined />, label: '试卷', color: '#52c41a' },
    { key: 'files', icon: <FolderOpenOutlined />, label: '在线文件', color: '#13c2c2' },
    { key: 'survey', icon: <QuestionCircleOutlined />, label: '问卷', color: '#eb2f96' },
    { key: 'article', icon: <FileOutlined />, label: '图文', color: '#2f54eb' },
  ];

  const dataSource = [
    {
      key: '1',
      title: '测试活动01 / 演示活动01',
      type: '虚拟工地',
      createTime: '2025-07-18 14:08:22',
      icon: <ExperimentOutlined style={{ color: '#fff', fontSize: 16 }} />,
      color: '#ff4d4f'
    }
  ];

  const renderContent = () => {
    switch (activeMenu) {
      case 'activities':
        return (
          <>
            <div style={{ marginBottom: 24 }}>
              <Button type="primary" icon={<PlusOutlined />} size="large">新建活动</Button>
            </div>
            
            <div style={{ marginBottom: 16, color: '#666' }}>共 1 个活动</div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {dataSource.map(item => (
                <div key={item.key} style={{ 
                  display: 'flex', 
                  alignItems: 'flex-start', 
                  padding: '16px', 
                  border: '1px solid #f0f0f0', 
                  borderRadius: 8,
                  transition: 'all 0.3s',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)'}
                onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
                >
                  <div style={{ 
                    width: 48, height: 48, 
                    background: item.color, 
                    borderRadius: 8, 
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    marginRight: 16
                  }}>
                    {item.icon}
                  </div>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 'bold', marginBottom: 8 }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: '#999', display: 'flex', gap: 16 }}>
                      <span>活动类型：{item.type}</span>
                      <span>创建时间：{item.createTime}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        );
      case 'virtual-site':
        return (
          <div>
            <div style={{ marginBottom: 24 }}>
              <Button 
                type="primary" 
                icon={<PlusOutlined />} 
                size="large"
                onClick={() => window.open('/create-virtual-order', '_blank')}
              >
                新建虚拟工单
              </Button>
            </div>
            
            {virtualOrders.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {virtualOrders.map(item => (
                  <div key={item.id} style={{ 
                    display: 'flex', 
                    alignItems: 'flex-start', 
                    padding: '16px', 
                    border: '1px solid #f0f0f0', 
                    borderRadius: 8,
                    transition: 'all 0.3s',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)'}
                  onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
                  >
                    <div style={{ 
                      width: 48, height: 48, 
                      background: '#722ed1', 
                      borderRadius: 8, 
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      marginRight: 16
                    }}>
                      <ExperimentOutlined style={{ color: '#fff', fontSize: 24 }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 16, fontWeight: 'bold', marginBottom: 8 }}>{item.title}</div>
                      <div style={{ fontSize: 12, color: '#999', display: 'flex', gap: 16 }}>
                        <span>行业分类：{item.industry === 'ecommerce' ? '电子商务' : item.industry}</span>
                        <span>创建时间：{new Date(item.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                       <Button icon={<EyeOutlined />} onClick={(e) => { e.stopPropagation(); setPreviewOrder(item); setIsPreviewOpen(true); }} />
                       <Button icon={<EditOutlined />} onClick={(e) => { e.stopPropagation(); window.open(`/create-virtual-order?id=${item.id}`, '_blank'); }} />
                       <Popconfirm title="确定删除吗？" onConfirm={(e) => { e?.stopPropagation(); handleDeleteOrder(item.id); }} onCancel={(e) => e?.stopPropagation()}>
                         <Button danger icon={<DeleteOutlined />} onClick={(e) => e.stopPropagation()} />
                       </Popconfirm>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '60px 0', color: '#999' }}>
                <ExperimentOutlined style={{ fontSize: 48, marginBottom: 16 }} />
                <p>暂无虚拟工单</p>
              </div>
            )}
            
            <Modal
              title="虚拟工单预览"
              open={isPreviewOpen}
              onCancel={() => setIsPreviewOpen(false)}
              footer={null}
              width={800}
            >
              {previewOrder && (
                <div style={{ padding: '8px' }}>
                  <div style={{ marginBottom: '16px', fontWeight: 'bold', fontSize: '18px' }}>{previewOrder.title}</div>
                  
                  <div style={{ marginBottom: '16px' }}>
                     {previewOrder.industry && <Tag color="blue">{previewOrder.industry === 'ecommerce' ? '电子商务' : previewOrder.industry}</Tag>}
                     {previewOrder.product_category && <Tag color="cyan">{previewOrder.product_category}</Tag>}
                     {previewOrder.unit && <Tag color="orange">{previewOrder.unit} 技能币</Tag>}
                  </div>

                  {previewOrder.cover_image && (
                    <div style={{ marginBottom: '16px' }}>
                      <img src={previewOrder.cover_image} alt="cover" style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '8px' }} />
                    </div>
                  )}
                  
                  {previewOrder.requirement && (
                    <div style={{ marginTop: '24px' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '8px', borderLeft: '4px solid #1890ff', paddingLeft: '8px' }}>需求详情</div>
                      <div dangerouslySetInnerHTML={{ __html: previewOrder.requirement }} style={{ background: '#f9f9f9', padding: '16px', borderRadius: '8px', border: '1px solid #eee' }} />
                    </div>
                  )}
                </div>
              )}
            </Modal>
          </div>
        );
      case 'practice':
        return (
          <div>
            <div style={{ marginBottom: 24 }}>
              <Button type="primary" icon={<PlusOutlined />} size="large">新建实践活动</Button>
            </div>
            <div style={{ textAlign: 'center', padding: '60px 0', color: '#999' }}>
              <AppstoreOutlined style={{ fontSize: 48, marginBottom: 16 }} />
              <p>暂无实践活动</p>
            </div>
          </div>
        );
      case 'exams':
        return (
          <div>
            <div style={{ marginBottom: 24 }}>
              <Button type="primary" icon={<PlusOutlined />} size="large">新建试卷</Button>
            </div>
            <div style={{ textAlign: 'center', padding: '60px 0', color: '#999' }}>
              <FileTextOutlined style={{ fontSize: 48, marginBottom: 16 }} />
              <p>暂无试卷</p>
            </div>
          </div>
        );
      case 'files':
        return (
          <div>
            <div style={{ marginBottom: 24 }}>
              <Button type="primary" icon={<PlusOutlined />} size="large">上传文件</Button>
            </div>
            <div style={{ textAlign: 'center', padding: '60px 0', color: '#999' }}>
              <FolderOpenOutlined style={{ fontSize: 48, marginBottom: 16 }} />
              <p>暂无在线文件</p>
            </div>
          </div>
        );
      default:
        return (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#999' }}>
            <p>该模块正在开发中...</p>
          </div>
        );
    }
  };

  return (
    <Layout style={{ minHeight: '100vh', background: '#fff' }}>
      <Sider width={240} theme="light" style={{ borderRight: '1px solid #f0f0f0' }}>
        <div style={{ padding: '24px 16px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', gap: 12 }}>
           <Avatar size="large" icon={<UserOutlined />} src={user?.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=creator"} />
           <div>
             <div style={{ fontWeight: 'bold' }}>AI 智创平台</div>
             <div style={{ fontSize: 12, color: '#999' }}>创作中心</div>
           </div>
        </div>
        
        <div style={{ padding: '16px 0' }}>
          {menuItems.map(item => (
            <div 
              key={item.key}
              onClick={() => setActiveMenu(item.key)}
              style={{
                padding: '12px 24px',
                cursor: 'pointer',
                background: activeMenu === item.key ? '#e6f7ff' : 'transparent',
                borderRight: activeMenu === item.key ? '3px solid #1890ff' : 'none',
                color: activeMenu === item.key ? '#1890ff' : '#333',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                transition: 'all 0.3s'
              }}
            >
              <div style={{ 
                width: 24, height: 24, 
                background: item.color, 
                borderRadius: 4, 
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff'
              }}>
                {item.icon}
              </div>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
        
        <div style={{ position: 'absolute', bottom: 24, left: 24, display: 'flex', alignItems: 'center', gap: 8, color: '#666', cursor: 'pointer' }}>
           <Avatar size="small" src={user?.avatar} icon={<UserOutlined />}>{user?.username?.[0] || 'U'}</Avatar>
           <span>{user?.username || '用户'}</span>
        </div>
      </Sider>
      
      <Layout style={{ background: '#fff' }}>
        <Header style={{ background: '#fff', padding: '0 24px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
             <Tabs 
               activeKey={activeTab} 
               onChange={setActiveTab}
               items={[
                 { key: 'all', label: '活动' },
                 { key: 'category', label: '分类' }
               ]}
               tabBarStyle={{ marginBottom: 0 }}
             />
           </div>
           
           <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
             <Input prefix={<SearchOutlined />} placeholder="输入搜索关键字" style={{ width: 200, borderRadius: 16 }} />
             <div style={{ cursor: 'pointer', color: '#666' }}>退出登录</div>
           </div>
        </Header>
        
        <Content style={{ padding: '24px' }}>
          {renderContent()}
        </Content>
      </Layout>
    </Layout>
  );
};

export default CreatorCenter;
