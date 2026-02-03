import React, { useState } from 'react';
import {
  HomeOutlined,
  GlobalOutlined,
  BulbOutlined,
  FolderOpenOutlined,
  TrophyOutlined,
  AppstoreOutlined,
  BellOutlined,
  UserOutlined,
  RightOutlined,
  PlusOutlined,
  FolderFilled,
  StarFilled,
  NodeIndexOutlined,
  SearchOutlined,
  ArrowRightOutlined,
  PlayCircleOutlined,
  EyeOutlined,
  MessageOutlined,
  DeleteOutlined,
  EditOutlined,
  MoreOutlined,
  TeamOutlined,
  ProjectOutlined,
  BarChartOutlined,
  VideoCameraOutlined,
  SyncOutlined
} from '@ant-design/icons';
import { Modal, Form, Input, Select, Breadcrumb, Tabs, Table, Tag, Button, Space, Avatar, Switch, message, Upload, Popover } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import Preparation from './Preparation';
import Classroom from './Classroom';
import RichTextEditor from './components/RichTextEditor';
import UserLevelSystem from './components/UserLevelSystem';

import CreatorCenter from './CreatorCenter';
import CreateVirtualOrder from './CreateVirtualOrder';
import LearningMapOnboarding from './components/LearningMapOnboarding';
import LearningMapView from './components/LearningMapView';
import TemplateAdminPanel from './components/TemplateAdminPanel';

// Mock Data
const initialProjects = []; // We will load from API

const initialPaths = [
  {
    id: 1,
    title: '电商智能运营（演示）',
    type: 'clearance',
    projectCount: 1,
    memberCount: 0,
    isDefault: false,
    projects: [] // Associated projects
  }
];

// Data for Project Center
const projectCenterData = [
  { id: 1, title: 'AI通讯项目库', desc: '探索AI核心概念与相关应用，本项目库提供从人工智能概论到提示词...', color: '#fff566', link: '#' },
  { id: 2, title: 'AIGC创意内容策划', desc: '本项目库整合了AI创意文字、视觉设计、语音工程、短视频动画及智...', color: '#d3adf7', link: '#' },
  { id: 3, title: 'AIGS生成式模型训练', desc: '本项目库聚焦于生成式AI模型的实践教学，旨在通过数据标注工程...', color: '#bae7ff', link: '#' },
  { id: 4, title: 'AI Agent智能体设计', desc: '本项目库专注于培养学生成为智能编程领域的专家，通过服...', color: '#adc6ff', link: '#' },
  { id: 5, title: 'AIGT智能编程', desc: '本项目库致力于培养学生成为智能编程领域的专家，务从填写高效...', color: '#d9f7be', link: '#' },
  { id: 6, title: '全媒体运营', desc: '涵盖多平台内容策划、制作与分发实操项目。从选题定位到文案撰...', color: '#eaff8f', link: '#' },
  { id: 7, title: '互联网营销', desc: '聚焦线上营销策划与执行，含选品、直播脚本、直播运营、短视频...', color: '#bae7ff', link: '#' },
  { id: 8, title: '电子商务（网商）', desc: '提供网店搭建、运营与推广实操项目。涵盖店铺装修、商品上架...', color: '#bae7ff', link: '#' },
  { id: 9, title: '跨境电商', desc: '全面探索全球市场与电商策略，本项目库旨在为学习者提供从跨境...', color: '#fff566', link: '#' },
  { id: 10, title: 'AI+供应链', desc: '全面探索全球市场与电商策略，本项目库旨在为学习者提供从跨境...', color: '#fff566', link: '#' },
  { id: 11, title: 'AI+园区仓储', desc: '本项目库整合了AI创意文字、视觉设计、语音工程、短视频动画及智...', color: '#d3adf7', link: '#' },
  { id: 12, title: 'AI+物流管理', desc: '本项目库聚焦于生成式AI模型的实践教学，旨在通过数据标注工程...', color: '#bae7ff', link: '#' },
  { id: 13, title: '供应链数字技术', desc: '本项目库致力于培养学生成为智能编程领域的专家，务从填写高效...', color: '#d9f7be', link: '#' },
  { id: 14, title: 'AI提示词工程项目库', desc: '探索AI核心概念与相关应用...', color: '#5b8c00', isDark: true, link: '#' },
];

function App() {
  // Parse URL params for persistence
  const getUrlParams = () => {
    const params = new URLSearchParams(window.location.search);
    return {
      page: params.get('page') || 'home',
      projectId: params.get('projectId') ? Number(params.get('projectId')) : null,
      pathId: params.get('pathId') ? Number(params.get('pathId')) : null
    };
  };
  const urlParams = getUrlParams();

  const [currentPage, setCurrentPage] = useState(urlParams.page); // home, my-space, project-center, creation-center, path-detail, project-manage, learning-map, admin-panel
  const [activeTab, setActiveTab] = useState('managed');
  const [activeSubTab, setActiveSubTab] = useState('path');
  const [searchQuery, setSearchQuery] = useState('');
  
  // State for Projects and Paths
  const [myProjects, setMyProjects] = useState<any[]>(initialProjects);
  const [myPaths, setMyPaths] = useState(initialPaths);
  const [currentPathId, setCurrentPathId] = useState<number | null>(urlParams.pathId);
  
  // Project Management State
  const [currentProjectId, setCurrentProjectId] = useState<number | null>(urlParams.projectId);
  const [projectDetails, setProjectDetails] = useState<any>(null);
  const [isAddContentModalOpen, setIsAddContentModalOpen] = useState(false);
  const [isSelectContentModalOpen, setIsSelectContentModalOpen] = useState(false);
  const [editingContent, setEditingContent] = useState<any>(null);
  const [previewContent, setPreviewContent] = useState<any>(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [virtualOrders, setVirtualOrders] = useState<any[]>([]);
  const [isLoadingContent, setIsLoadingContent] = useState(false);

  // Learning Map State
  const [showLearningMapOnboarding, setShowLearningMapOnboarding] = useState(false);

  // Modal States
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState(false);
  const [isAddActivityModalOpen, setIsAddActivityModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [contentForm] = Form.useForm();
  const [projectForm] = Form.useForm();
  const [loginForm] = Form.useForm();

  // User State
  const [user, setUser] = useState<any>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // Simple routing for new window
  const path = window.location.pathname;
  const prepMatch = path.match(/^\/preparation\/(\d+)$/);
  const isPreparationPage = !!prepMatch;
  const preparationProjectId = prepMatch ? prepMatch[1] : null;

  const classroomMatch = path.match(/^\/classroom\/(\d+)$/);
  const isClassroomPage = !!classroomMatch;
  const classroomProjectId = classroomMatch ? classroomMatch[1] : null;

  const isCreatorCenterPage = path === '/creator-center' || path === '/create-virtual-order';

  // Load user and projects on mount
  React.useEffect(() => {
    const storedUser = localStorage.getItem('project_classroom_user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      if (!isPreparationPage && !isClassroomPage && !isCreatorCenterPage) {
        fetchProjects(parsedUser.id);
      }
    } else {
      setIsLoginModalOpen(true);
    }
  }, [isPreparationPage, isClassroomPage, isCreatorCenterPage]);

  // Sync state to URL
  React.useEffect(() => {
    const params = new URLSearchParams();
    params.set('page', currentPage);
    if (currentProjectId) params.set('projectId', currentProjectId.toString());
    if (currentPathId) params.set('pathId', currentPathId.toString());
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', newUrl);
  }, [currentPage, currentProjectId, currentPathId]);

  // Restore data when refreshing on specific pages
  React.useEffect(() => {
    if (user) {
      if (currentPage === 'project-manage' && currentProjectId) {
        fetchProjectDetails(currentProjectId);
      }
      // Add other restorations if needed
    }
  }, [user, currentProjectId, currentPage]);

  const handleLogin = async (values: any) => {
    console.log('Login triggered', values);
    const hide = message.loading('正在登录中...', 0);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values)
      });
      const data = await res.json();
      hide();
      
      if (res.ok) {
        setUser(data);
        localStorage.setItem('project_classroom_user', JSON.stringify(data));
        setIsLoginModalOpen(false);
        message.success(`欢迎回来，${data.username}`);
        if (!isPreparationPage && !isClassroomPage) {
          fetchProjects(data.id);
        }
      } else {
        message.error(data.error || '登录失败');
      }
    } catch (error) {
      hide();
      console.error(error);
      message.error('登录请求失败，请检查网络或联系管理员');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('project_classroom_user');
    setUser(null);
    setMyProjects([]);
    setIsLoginModalOpen(true);
  };

  const handleLearningMapClick = async () => {
    if (!user) {
      message.warning('请先登录');
      return;
    }

    // 检查用户是否已完成引导
    try {
      const response = await fetch(`/api/users/${user.id}/learning-map/onboarding-status`);
      if (response.ok) {
        const data = await response.json();
        if (data.needsOnboarding) {
          // 需要引导
          setShowLearningMapOnboarding(true);
          setCurrentPage('learning-map');
        } else {
          // 已完成引导，直接显示地图
          setShowLearningMapOnboarding(false);
          setCurrentPage('learning-map');
        }
      }
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      message.error('加载失败，请稍后重试');
    }
  };

  const handleOnboardingComplete = () => {
    setShowLearningMapOnboarding(false);
    // 刷新地图数据
  };

  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    'x-user-id': user?.id?.toString() || ''
  });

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

  if (isPreparationPage && preparationProjectId) {
    return <Preparation projectId={preparationProjectId} />;
  }

  if (isClassroomPage && classroomProjectId) {
    return <Classroom projectId={classroomProjectId} />;
  }

  if (isCreatorCenterPage && path === '/create-virtual-order') {
    return <CreateVirtualOrder />;
  }

  if (isCreatorCenterPage) {
    return <CreatorCenter />;
  }

  const fetchProjects = async (userId?: number) => {
    const uid = userId || user?.id;
    if (!uid) return;
    
    try {
      const res = await fetch('/api/projects', {
        headers: { 'x-user-id': uid.toString() }
      });
      const data = await res.json();
      setMyProjects(data);
    } catch (error) {
      console.error('Failed to fetch projects', error);
    }
  };

  const fetchProjectDetails = async (id: number) => {
    try {
      const res = await fetch(`/api/projects/${id}`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      setProjectDetails(data);
      projectForm.setFieldsValue({
        title: data.title,
        description: data.description,
        level: data.level,
        status: data.status,
        cover_image: data.cover_image
      });
    } catch (error) {
      console.error('Failed to fetch project details', error);
    }
  };

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement> | React.MouseEvent) => {
    if ((e as React.KeyboardEvent).key && (e as React.KeyboardEvent).key !== 'Enter') return;
    setCurrentPage('project-center');
  };

  const handleCreateProject = async (values: any) => {
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(values)
      });
      if (res.ok) {
        message.success('创建成功');
        setIsCreateProjectModalOpen(false);
        form.resetFields();
        fetchProjects();
      } else {
        message.error('创建失败');
      }
    } catch (error) {
      message.error('创建失败');
    }
  };

  const handleUpdateProjectInfo = async (values: any) => {
    if (!currentProjectId) return;
    try {
      const res = await fetch(`/api/projects/${currentProjectId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(values)
      });
      if (res.ok) {
        message.success('更新成功');
        fetchProjectDetails(currentProjectId);
      }
    } catch (error) {
      message.error('更新失败');
    }
  };

  const handleDeleteProject = async () => {
    if (!currentProjectId) return;
    
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除该项目吗？此操作不可恢复。',
      okText: '确认删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          const res = await fetch(`/api/projects/${currentProjectId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          if (res.ok) {
            message.success('项目已删除');
            setCurrentProjectId(null);
            setCurrentPage('creation-center'); // Return to list
            fetchProjects(); // Refresh list
          } else {
            message.error('删除失败');
          }
        } catch (error) {
          message.error('删除请求失败');
        }
      }
    });
  };

  const handleSaveContent = async (values: any) => {
    if (!currentProjectId) return;
    const url = editingContent 
      ? `/api/projects/${currentProjectId}/contents/${editingContent.id}`
      : `/api/projects/${currentProjectId}/contents`;
    const method = editingContent ? 'PUT' : 'POST';
    
    try {
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(values)
      });
      if (res.ok) {
        message.success(editingContent ? '更新成功' : '添加成功');
        setIsAddContentModalOpen(false);
        setIsSelectContentModalOpen(false); // Close selection modal if open
        contentForm.resetFields();
        setEditingContent(null);
        fetchProjectDetails(currentProjectId);
      }
    } catch (error) {
      message.error('操作失败');
    }
  };

  const handleAddFromCreatorCenter = async (item: any) => {
    // Default values for new content from Creator Center
    const newContent = {
      title: item.title,
      type: 'experiment', // Default type mapping
      content: JSON.stringify(item), // Store full data
      sort_order: (projectDetails?.contents?.length || 0) + 1
    };
    await handleSaveContent(newContent);
  };

  const handleDeleteContent = async (id: number) => {
    if (!currentProjectId) return;
    try {
      const res = await fetch(`/api/projects/${currentProjectId}/contents/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      if (res.ok) {
        message.success('删除成功');
        fetchProjectDetails(currentProjectId);
      }
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleTogglePlugin = async (pluginId: number, isEnabled: boolean) => {
    if (!currentProjectId) return;
    try {
      const res = await fetch(`/api/projects/${currentProjectId}/plugins`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ pluginId, isEnabled })
      });

      if (res.ok) {
        message.success('设置成功');
        fetchProjectDetails(currentProjectId);
      }
    } catch (error) {
      message.error('设置失败');
    }
  };

  const handleVectorizeContent = async (contentId: number) => {
    if (!currentProjectId) return;
    try {
      message.loading({ content: '正在转向量...', key: 'vectorize' });
      const res = await fetch(`/api/projects/${currentProjectId}/contents/${contentId}/vectorize`, {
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

  const handleAddActivity = (projectId: number) => {
    const projectToAdd = myProjects.find(p => p.id === projectId);
    if (projectToAdd && currentPathId) {
      setMyPaths(prevPaths => prevPaths.map(path => {
        if (path.id === currentPathId) {
          // Check if already exists
          if (path.projects.find((p: any) => p.id === projectId)) return path;
          return {
            ...path,
            projectCount: path.projectCount + 1,
            projects: [...path.projects, projectToAdd]
          };
        }
        return path;
      }));
    }
    setIsAddActivityModalOpen(false);
  };

  const handleRemoveActivity = (projectId: number) => {
    if (currentPathId) {
      setMyPaths(prevPaths => prevPaths.map(path => {
        if (path.id === currentPathId) {
          return {
            ...path,
            projectCount: path.projectCount - 1,
            projects: path.projects.filter((p: any) => p.id !== projectId)
          };
        }
        return path;
      }));
    }
  };

  const renderHome = () => (
    <div className="home-container">
      <h1 className="welcome-title">你好，小鹿电商</h1>
      <button className="intro-btn">
        <PlayCircleOutlined /> 项目酷介绍 <ArrowRightOutlined />
      </button>
      
      <div className="search-bar-wrapper">
        <input 
          type="text" 
          className="search-input" 
          placeholder="搜索项目" 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={handleSearch}
        />
        <button className="search-icon-btn" onClick={handleSearch}>
          <SearchOutlined />
        </button>
      </div>

      <div className="hot-tags">
        <span>热门</span>
        <span className="tag-item" onClick={() => { setSearchQuery('AI通讯项目库'); setCurrentPage('project-center'); }}>AI通讯项目库</span>
        <span className="tag-item" onClick={() => { setSearchQuery('电子商务'); setCurrentPage('project-center'); }}>电子商务（网商）</span>
        <span className="tag-item" onClick={() => { setSearchQuery('跨境电商'); setCurrentPage('project-center'); }}>跨境电商</span>
      </div>

      <div className="home-cards-preview">
        {projectCenterData.slice(0, 3).map(project => (
          <div className="preview-card" key={project.id}>
             <div className="preview-card-img" style={{ 
               background: project.color,
               backgroundImage: 'linear-gradient(135deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 100%)'
             }}></div>
             <div className="preview-card-info">
               <div className="preview-card-title">{project.title}</div>
               <div className="preview-card-desc">分类：--</div>
               <div className="preview-card-desc">项目等级：L1</div>
             </div>
             <div className="enter-link" onClick={() => { setSearchQuery(project.title); setCurrentPage('project-center'); }}>
               进入 <ArrowRightOutlined />
             </div>
          </div>
        ))}
        <div className="enter-link" style={{ alignSelf: 'center', minWidth: '60px' }} onClick={() => setCurrentPage('project-center')}>
          更多 <RightOutlined />
        </div>
      </div>
    </div>
  );

  const renderMySpace = () => (
    <>
      <div className="top-tabs">
        <div className={`tab-item ${activeTab === 'managed' ? 'active' : ''}`} onClick={() => setActiveTab('managed')}>我管理的</div>
        <div className={`tab-item ${activeTab === 'joined' ? 'active' : ''}`} onClick={() => setActiveTab('joined')}>我加入的</div>
        <div className={`tab-item ${activeTab === 'collaborated' ? 'active' : ''}`} onClick={() => setActiveTab('collaborated')}>我协同的</div>
      </div>
      
      <div className="divider"></div>

      <div className="sub-tabs">
        <div className={`sub-tab-item ${activeSubTab === 'path' ? 'active' : ''}`} onClick={() => setActiveSubTab('path')}>教学路径</div>
        <div className={`sub-tab-item ${activeSubTab === 'project' ? 'active' : ''}`} onClick={() => setActiveSubTab('project')}>项目</div>
      </div>

      <div className="action-bar">
        <button className="create-btn">
          <PlusOutlined /> 创建教学路径
        </button>
      </div>

      <div className="card-grid">
        {myPaths.map((card) => (
          <div className="project-card" key={card.id} onClick={() => { setCurrentPathId(card.id); setCurrentPage('path-detail'); }} style={{cursor: 'pointer'}}>
            <div className={`card-cover ${card.isDefault ? 'default' : ''}`}>
              {card.type === 'clearance' && <div className="tag-clearance">通关模式</div>}
              {card.isDefault ? <span className="default-text">DEFAULT</span> : (
                <div style={{ position: 'relative' }}>
                  <FolderFilled style={{ fontSize: '64px', color: '#e6f7ff', stroke: '#333', strokeWidth: '10px' }} />
                  <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                     <div style={{ width: '80px', height: '60px', backgroundColor: '#d9f7be', border: '2px solid #333', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                       <StarFilled style={{ color: '#faad14', fontSize: '24px' }} />
                     </div>
                  </div>
                </div>
              )}
            </div>
            <div className="card-content">
              <div className="card-title">{card.title}</div>
              <div className="card-footer">
                <div className="card-stats">
                  <span>项目数: {card.projectCount}</span>
                  <span>加入人数: {card.memberCount}</span>
                </div>
                <button className="manage-btn">管理 <RightOutlined style={{ fontSize: '10px' }} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );

  const renderProjectCenter = () => {
    const filteredProjects = projectCenterData.filter(p => p.title.includes(searchQuery) || p.desc.includes(searchQuery));
    return (
      <div className="project-center-grid">
        {filteredProjects.length > 0 ? filteredProjects.map((project) => (
          <div className="project-color-card" key={project.id} style={{ backgroundColor: project.color, color: project.isDark ? 'white' : '#333' }}>
            <div className="card-bg-deco"></div>
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div className="pc-title" style={{ color: project.isDark ? 'white' : '#333' }}>{project.title}</div>
              <div className="pc-desc" style={{ color: project.isDark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.6)' }}>{project.desc}</div>
            </div>
            <button className="pc-btn" style={{ position: 'relative', zIndex: 1 }}>去了解 <ArrowRightOutlined /></button>
          </div>
        )) : (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: '#888' }}>没有找到与 "{searchQuery}" 相关的项目</div>
        )}
      </div>
    );
  };

  const renderCreationCenter = () => (
    <>
      <div className="top-tabs" style={{ marginBottom: '24px' }}>
        <div className="tab-item active">我的项目</div>
        <div className="tab-item">我的资源</div>
      </div>
      
      <div className="action-bar">
        <button className="create-btn" onClick={() => setIsCreateProjectModalOpen(true)}>
          <PlusOutlined /> 创建项目
        </button>
      </div>

      <div className="card-grid">
        {myProjects.map(project => (
          <div className="project-card" key={project.id} style={{ height: 'auto' }}>
            <div style={{ position: 'relative', height: '160px', overflow: 'hidden', borderBottom: '1px solid #f0f0f0' }}>
              <img 
                src={project.cover_image || project.image} 
                alt={project.title} 
                style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s' }} 
                onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'}
                onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
              />
              <div style={{ position: 'absolute', top: 12, right: 12 }}>
                 <Tag color="rgba(0,0,0,0.6)" style={{ color: '#fff', border: 'none', backdropFilter: 'blur(4px)' }}>
                    {project.status === 'published' ? '已发布' : '草稿'}
                 </Tag>
              </div>
            </div>
            
            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
              <div style={{ marginBottom: '12px', flex: 1 }}>
                <div 
                  style={{ 
                    fontSize: '16px', 
                    fontWeight: 'bold', 
                    marginBottom: '8px', 
                    height: '44px',
                    lineHeight: '22px',
                    display: '-webkit-box', 
                    WebkitLineClamp: 2, 
                    WebkitBoxOrient: 'vertical', 
                    overflow: 'hidden',
                    color: '#333'
                  }}
                  title={project.title}
                >
                  {project.title}
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', fontSize: '12px', color: '#999' }}>
                  <Tag color="blue" style={{ marginRight: 8 }}>{project.level}</Tag>
                  <span>小鹿电商</span>
                </div>
              </div>

              <div style={{ borderTop: '1px solid #f5f5f5', paddingTop: '12px', marginTop: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Space size="middle" style={{ color: '#bbb', fontSize: '12px' }}>
                  <span><EyeOutlined /> {project.views || 0}</span>
                  <span><MessageOutlined /> {project.comments || 0}</span>
                </Space>
                <Space>
                  <Button type="primary" size="small" ghost onClick={() => window.open(`/classroom/${project.id}`, '_blank')}>开始学习</Button>
                  <Button size="small" icon={<MoreOutlined />} onClick={() => { setCurrentProjectId(project.id); fetchProjectDetails(project.id); setCurrentPage('project-manage'); }} />
                </Space>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        title="创建项目"
        open={isCreateProjectModalOpen}
        onCancel={() => setIsCreateProjectModalOpen(false)}
        onOk={() => form.submit()}
        okText="创建"
        cancelText="取消"
      >
        <Form form={form} layout="vertical" onFinish={handleCreateProject}>
          <Form.Item name="title" label="项目名称" rules={[{ required: true, message: '请输入项目名称' }]}>
            <Input placeholder="请输入项目名称" />
          </Form.Item>
          <Form.Item name="level" label="项目等级">
            <Select placeholder="请选择项目等级" defaultValue="L1">
              <Select.Option value="L1">L1</Select.Option>
              <Select.Option value="L2">L2</Select.Option>
              <Select.Option value="L3">L3</Select.Option>
              <Select.Option value="L4">L4</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="description" label="项目描述">
            <Input.TextArea rows={4} placeholder="请输入项目描述" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );

  const handleVectorizeProject = async () => {
    if (!currentProjectId) return;
    try {
      message.loading({ content: '正在转向量...', key: 'vectorize_project' });
      const res = await fetch(`/api/projects/${currentProjectId}/vectorize`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      
      if (res.ok) {
        message.success({ content: '项目信息转向量成功', key: 'vectorize_project' });
      } else {
        const err = await res.json();
        message.error({ content: `转向量失败: ${err.error}`, key: 'vectorize_project' });
      }
    } catch (error) {
      message.error({ content: '网络请求失败', key: 'vectorize_project' });
    }
  };

  const renderProjectManagement = () => {
    if (!projectDetails) return <div>Loading...</div>;

    const renderPreviewModalContent = () => {
      if (!previewContent) return null;
      let contentObj = null;
      let isJson = false;
      try {
        contentObj = JSON.parse(previewContent.content);
        if (contentObj && typeof contentObj === 'object' && !Array.isArray(contentObj)) isJson = true;
      } catch(e) {}

      if (isJson) {
         return (
            <div style={{ padding: '8px' }}>
              <div style={{ marginBottom: '16px', fontWeight: 'bold', fontSize: '18px' }}>{contentObj.title || previewContent.title}</div>
              
              <div style={{ marginBottom: '16px' }}>
                 {contentObj.industry && <Tag color="blue">{contentObj.industry === 'ecommerce' ? '电子商务' : contentObj.industry}</Tag>}
                 {contentObj.product_category && <Tag color="cyan">{contentObj.product_category}</Tag>}
                 {contentObj.unit && <Tag color="orange">{contentObj.unit} 技能币</Tag>}
              </div>

              {contentObj.cover_image && (
                <div style={{ marginBottom: '16px' }}>
                  <img src={contentObj.cover_image} alt="cover" style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '8px' }} />
                </div>
              )}
              
              {contentObj.requirement && (
                <div style={{ marginTop: '24px' }}>
                  <div style={{ fontWeight: 'bold', marginBottom: '8px', borderLeft: '4px solid #1890ff', paddingLeft: '8px' }}>需求详情</div>
                  <div dangerouslySetInnerHTML={{ __html: contentObj.requirement }} style={{ background: '#f9f9f9', padding: '16px', borderRadius: '8px', border: '1px solid #eee' }} />
                </div>
              )}
              
              {!contentObj.requirement && !contentObj.cover_image && (
                 <div style={{ marginTop: '16px' }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>原始内容</div>
                    <pre style={{ background: '#f5f5f5', padding: '12px', borderRadius: '4px', overflow: 'auto' }}>{JSON.stringify(contentObj, null, 2)}</pre>
                 </div>
              )}
            </div>
         );
      }
      
      return (
        <div style={{ padding: '16px' }}>
           <div style={{ fontWeight: 'bold', marginBottom: '16px' }}>{previewContent.title}</div>
           <div style={{ whiteSpace: 'pre-wrap', background: '#f9f9f9', padding: '16px', borderRadius: '8px' }}>{previewContent.content}</div>
        </div>
      );
    };

    const items = [
      {
        key: 'content',
        label: '内容管理',
        children: (
          <div>
            <div style={{ margin: '16px 0' }}>
              <Button type="primary" icon={<PlusOutlined />} onClick={() => {
                fetchVirtualOrders();
                setIsSelectContentModalOpen(true);
              }}>
                添加内容
              </Button>
            </div>
            <Table 
              dataSource={projectDetails.contents}
              rowKey="id"
              columns={[
                { title: '标题', dataIndex: 'title', key: 'title' },
                { title: '类型', dataIndex: 'type', key: 'type', render: (type: string) => <Tag>{type}</Tag> },
                { title: '排序', dataIndex: 'sort_order', key: 'sort_order' },
                { 
                  title: '操作', 
                  key: 'action',
                  render: (_: any, record: any) => (
                    <Space>
                      <Button icon={<EyeOutlined />} onClick={() => {
                        setPreviewContent(record);
                        setIsPreviewModalOpen(true);
                      }} title="预览" />
                      <Button icon={<EditOutlined />} onClick={() => {
                        setEditingContent(record);
                        contentForm.setFieldsValue(record);
                        setIsAddContentModalOpen(true);
                      }} />
                      <Button icon={<SyncOutlined />} onClick={() => handleVectorizeContent(record.id)} title="转向量" />
                      <Button danger icon={<DeleteOutlined />} onClick={() => handleDeleteContent(record.id)} />
                    </Space>
                  )
                }
              ]}
            />
            <Modal
              title={editingContent ? "编辑内容" : "添加内容"}
              open={isAddContentModalOpen}
              onCancel={() => { setIsAddContentModalOpen(false); setEditingContent(null); contentForm.resetFields(); }}
              onOk={() => contentForm.submit()}
            >
              <Form form={contentForm} layout="vertical" onFinish={handleSaveContent}>
                <Form.Item name="title" label="标题" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item name="type" label="类型" rules={[{ required: true }]}>
                  <Select>
                    <Select.Option value="video">视频</Select.Option>
                    <Select.Option value="article">文章</Select.Option>
                    <Select.Option value="quiz">测验</Select.Option>
                  </Select>
                </Form.Item>
                <Form.Item name="content" label="内容/链接">
                  <Input.TextArea />
                </Form.Item>
                <Form.Item name="sort_order" label="排序">
                  <Input type="number" />
                </Form.Item>
              </Form>
            </Modal>

            <Modal
              title="内容预览"
              open={isPreviewModalOpen}
              onCancel={() => { setIsPreviewModalOpen(false); setPreviewContent(null); }}
              footer={null}
              width={800}
            >
              {renderPreviewModalContent()}
            </Modal>
            
            {/* Creator Center Content Selection Modal */}
            <Modal 
              title={`选择创作中心内容 (${virtualOrders.length})`}
              open={isSelectContentModalOpen} 
              onCancel={() => setIsSelectContentModalOpen(false)}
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
                    icon={<BulbOutlined />} 
                    onClick={fetchVirtualOrders} 
                    loading={isLoadingContent}
                  >
                    刷新列表
                  </Button>
                </div>
                
                {virtualOrders.length > 0 ? (
                   virtualOrders.map(item => (
                    <div key={item.id} style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      padding: '16px', 
                      border: '1px solid #f0f0f0', 
                      borderRadius: 8,
                      marginBottom: 12
                    }}>
                      <div style={{ 
                        width: 40, height: 40, 
                        background: '#722ed1', 
                        borderRadius: 8, 
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        marginRight: 16,
                        color: '#fff'
                      }}>
                        <BulbOutlined style={{ fontSize: 20 }} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 'bold' }}>{item.title}</div>
                        <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
                          <Tag>{item.industry}</Tag>
                          <Tag>{item.product_category}</Tag>
                          <span>{new Date(item.created_at).toLocaleString()}</span>
                        </div>
                      </div>
                      <Button type="primary" size="small" onClick={() => handleAddFromCreatorCenter(item)}>
                        添加
                      </Button>
                    </div>
                   ))
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                    {isLoadingContent ? '加载中...' : '暂无创作内容，请先去新建'}
                  </div>
                )}
              </div>
            </Modal>
          </div>
        )
      },
      {
        key: 'intro',
        label: '项目介绍',
        children: (
          <div style={{ maxWidth: 800 }}>
            <Form form={projectForm} layout="vertical" onFinish={handleUpdateProjectInfo}>
              <Form.Item name="title" label="项目名称" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="level" label="项目等级">
                <Select>
                  <Select.Option value="L1">L1</Select.Option>
                  <Select.Option value="L2">L2</Select.Option>
                  <Select.Option value="L3">L3</Select.Option>
                  <Select.Option value="L4">L4</Select.Option>
                </Select>
              </Form.Item>
              <Form.Item name="description" label="项目描述">
                <RichTextEditor placeholder="请输入项目描述" />
              </Form.Item>
              <Form.Item name="cover_image" label="封面图片链接">
                <Input prefix={<UploadOutlined />} />
              </Form.Item>
              <Form.Item>
                <Space>
                  <Button type="primary" htmlType="submit">保存修改</Button>
                  <Button icon={<SyncOutlined />} onClick={handleVectorizeProject}>转向量</Button>
                </Space>
              </Form.Item>
            </Form>
          </div>
        )
      },
      {
        key: 'plugins',
        label: '插件中心',
        children: (
          <div className="card-grid">
            {projectDetails.plugins && projectDetails.plugins.map((plugin: any) => (
              <div key={plugin.id} className="project-card" style={{ padding: '24px', height: 'auto', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <AppstoreOutlined style={{ fontSize: '24px', color: '#1890ff' }} />
                    <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{plugin.name}</span>
                  </div>
                  <Switch 
                    checked={!!plugin.is_enabled} 
                    onChange={(checked) => handleTogglePlugin(plugin.id, checked)}
                  />
                </div>
                <div style={{ color: '#666', fontSize: '14px', lineHeight: '1.5' }}>
                  {plugin.description}
                </div>
              </div>
            ))}
          </div>
        )
      }
    ];

    return (
      <div>
        <Breadcrumb style={{ margin: '16px 0' }} items={[
          { title: <span style={{cursor:'pointer'}} onClick={() => setCurrentPage('creation-center')}>创作中心</span> },
          { title: '项目管理' },
        ]} />
        <div style={{ background: 'white', padding: '24px', borderRadius: '8px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
              <img src={projectDetails.cover_image || 'https://via.placeholder.com/150'} style={{ width: 100, height: 100, objectFit: 'cover', borderRadius: 8 }} />
              <div>
                <h1 style={{ margin: 0, fontSize: 24 }}>{projectDetails.title}</h1>
                <div style={{ marginTop: 8, color: '#666' }}>
                  <Tag color="blue">{projectDetails.level}</Tag>
                  <span style={{ marginLeft: 8 }}>{projectDetails.status === 'published' ? '已发布' : '草稿'}</span>
                </div>
              </div>
            </div>
            <Button 
              type="primary" 
              style={{ background: '#222', borderColor: '#222', height: 40, padding: '0 24px', borderRadius: 20 }}
              onClick={() => window.open(`/preparation/${currentProjectId}`, '_blank')}
            >
              备课
            </Button>
            <Button 
              style={{ height: 40, padding: '0 24px', borderRadius: 20, marginLeft: 12 }}
              onClick={() => window.open(`/classroom/${currentProjectId}`, '_blank')}
            >
              开始学习
            </Button>
            <Button 
              danger
              icon={<DeleteOutlined />}
              style={{ height: 40, padding: '0 24px', borderRadius: 20, marginLeft: 12 }}
              onClick={handleDeleteProject}
            >
              删除项目
            </Button>
          </div>
        </div>
        <div style={{ background: 'white', padding: '0 24px', borderRadius: '8px', minHeight: '500px' }}>
          <Tabs defaultActiveKey="content" items={items} />
        </div>
      </div>
    );
  };

  const renderPathDetail = () => {
    const path = myPaths.find(p => p.id === currentPathId);
    if (!path) return <div>Path not found</div>;

    const items = [
      {
        key: '1',
        label: '项目管理',
        children: (
          <div>
            <div style={{ margin: '16px 0' }}>
              <Button type="primary" style={{ background: '#222', borderColor: '#222', borderRadius: '20px' }} icon={<PlusOutlined />} onClick={() => setIsAddActivityModalOpen(true)}>
                添加项目
              </Button>
            </div>
            
            <div style={{ background: 'white', borderRadius: '8px', overflow: 'hidden' }}>
              {path.projects.length > 0 ? path.projects.map((project: any, index: number) => (
                <div key={project.id} style={{ display: 'flex', alignItems: 'center', padding: '16px', borderBottom: '1px solid #f0f0f0' }}>
                  <div style={{ marginRight: '16px', color: '#ccc', cursor: 'grab' }}><MoreOutlined /></div>
                  <img src={project.image} alt={project.title} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '4px' }} />
                  <div style={{ flex: 1, marginLeft: '16px' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{project.title}</div>
                    <div style={{ color: '#888', fontSize: '12px', marginTop: '4px' }}>参与人数: 0</div>
                  </div>
                  <Space>
                    <Button type="text" danger onClick={() => handleRemoveActivity(project.id)}>移除</Button>
                    <Button>管理项目</Button>
                    <Button>数据分析</Button>
                    <Button type="primary" style={{ background: '#222', borderColor: '#222' }}>制作教学</Button>
                  </Space>
                </div>
              )) : (
                <div style={{ padding: '40px', textAlign: 'center', color: '#888' }}>暂无项目，请添加</div>
              )}
            </div>

            <Modal
              title="添加项目"
              open={isAddActivityModalOpen}
              onCancel={() => setIsAddActivityModalOpen(false)}
              footer={null}
              width={800}
            >
              <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {myProjects.map(project => {
                  const isAdded = path.projects.find((p: any) => p.id === project.id);
                  return (
                    <div key={project.id} style={{ display: 'flex', alignItems: 'center', padding: '12px', borderBottom: '1px solid #f0f0f0' }}>
                      <img src={project.image} alt={project.title} style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px' }} />
                      <div style={{ flex: 1, marginLeft: '12px' }}>
                        <div style={{ fontWeight: 'bold' }}>{project.title}</div>
                        <Tag>{project.level}</Tag>
                      </div>
                      <Button 
                        type={isAdded ? 'default' : 'primary'} 
                        disabled={!!isAdded}
                        onClick={() => handleAddActivity(project.id)}
                      >
                        {isAdded ? '已添加' : '添加'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </Modal>
          </div>
        ),
      },
      {
        key: '2',
        label: '成员管理',
        children: <div style={{ padding: '20px', textAlign: 'center', color: '#888' }}>成员管理模块开发中...</div>,
      },
      {
        key: '3',
        label: '批阅中心',
        children: <div style={{ padding: '20px', textAlign: 'center', color: '#888' }}>批阅中心模块开发中...</div>,
      },
      {
        key: '4',
        label: '数据管理',
        children: <div style={{ padding: '20px', textAlign: 'center', color: '#888' }}>数据管理模块开发中...</div>,
      },
    ];

    return (
      <div>
        <Breadcrumb style={{ margin: '16px 0' }} items={[
          { title: <span style={{cursor:'pointer'}} onClick={() => setCurrentPage('my-space')}>我的空间</span> },
          { title: '教学路径管理' },
        ]} />
        
        <div style={{ background: 'white', padding: '24px', borderRadius: '8px', marginBottom: '24px', display: 'flex', alignItems: 'center' }}>
          <div style={{ width: '80px', height: '60px', background: '#f0f0f0', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: '24px' }}>
            <FolderFilled style={{ fontSize: '32px', color: '#d9d9d9' }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '20px', fontWeight: 'bold', marginRight: '12px' }}>{path.title}</span>
              <Tag>{path.type === 'clearance' ? '通关模式' : '普通模式'}</Tag>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '40px', marginRight: '40px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{path.projectCount}</div>
              <div style={{ fontSize: '12px', color: '#888' }}>项目总数</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{path.memberCount}</div>
              <div style={{ fontSize: '12px', color: '#888' }}>成员总数</div>
            </div>
          </div>
          <Space>
            <Button>删除</Button>
            <Button>编辑</Button>
          </Space>
        </div>

        <div style={{ background: 'white', padding: '0 24px', borderRadius: '8px', minHeight: '500px' }}>
          <Tabs defaultActiveKey="1" items={items} />
        </div>
      </div>
    );
  };

  const renderAdminPanel = () => (
    <div>
      <Breadcrumb style={{ margin: '16px 0' }} items={[
        { title: <span style={{cursor:'pointer'}} onClick={() => setCurrentPage('home')}>首页</span> },
        { title: '管理员面板' },
      ]} />
      <TemplateAdminPanel />
    </div>
  );

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="logo-area">
          <div className="logo-icon"></div>
          <span>项目酷</span>
        </div>
        <div className="user-area">
          <div className="icon-group">
            <Button type="primary" size="small" style={{ marginRight: 8 }} onClick={() => window.open('/creator-center', '_blank')}>
              创作中心
            </Button>
            <Button
              size="small"
              style={{ marginRight: 16, background: '#722ed1', borderColor: '#722ed1', color: '#fff' }}
              onClick={() => setCurrentPage('admin-panel')}
            >
              管理员
            </Button>
            {user && (
              <Popover
                content={<UserLevelSystem userId={user.id} mode="dropdown" />}
                trigger="click"
                placement="bottomRight"
                overlayStyle={{ padding: 0 }}
              >
                <div className="icon-btn" style={{ marginRight: 8, cursor: 'pointer' }} title="我的等级">
                   <div style={{ 
                     width: 28, height: 28, borderRadius: '50%', background: '#ff4d4f', color: 'white', 
                     display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 'bold',
                     boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                   }}>
                     等级
                   </div>
                </div>
              </Popover>
            )}
            <div className="icon-btn">
              <AppstoreOutlined />
            </div>
            <div className="icon-btn">
              <BellOutlined />
            </div>
          </div>
          <div className="user-profile">
            <div className="avatar">
              <img src={user?.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=guest"} alt="avatar" style={{width: '100%', height: '100%'}} />
            </div>
            <div className="user-info">
              <span className="user-name">{user?.username || '未登录'}</span>
              <span className="user-role" onClick={handleLogout} style={{ cursor: 'pointer', color: '#1890ff' }}>
                {user ? '退出登录' : '点击登录'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* User Level System Modal/Drawer trigger or integrated view - MOVED TO HEADER */}
      {/* {user && currentPage === 'my-space' && (
        <div style={{ margin: '0 20px 20px', background: '#fff', padding: '20px', borderRadius: '8px' }}>
            <UserLevelSystem userId={user.id} />
        </div>
      )} */}

      <Modal
        title="用户登录 / 注册"
        open={isLoginModalOpen}
        footer={null}
        closable={false}
        maskClosable={false}
        centered
      >
        <Form form={loginForm} onFinish={handleLogin} layout="vertical">
          <div style={{ marginBottom: 24, color: '#666', fontSize: 14 }}>
            欢迎使用项目酷！请输入用户名进行登录。
            <br />
            <span style={{ fontSize: 12, color: '#999' }}>* 如果该用户名不存在，系统将为您自动注册新账号。</span>
          </div>
          <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input placeholder="请输入用户名" size="large" prefix={<UserOutlined />} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block size="large" onClick={() => loginForm.submit()}>
              登录 / 注册
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <div className="main-layout">
        {/* Sidebar */}
        <aside className="sidebar">
          <div 
            className={`menu-item ${currentPage === 'home' ? 'active' : ''}`}
            onClick={() => setCurrentPage('home')}
          >
            <HomeOutlined />
            <span>首页</span>
          </div>
          <div 
            className={`menu-item ${['my-space', 'path-detail'].includes(currentPage) ? 'active' : ''}`}
            onClick={() => setCurrentPage('my-space')}
          >
            <GlobalOutlined />
            <span>我的空间</span>
          </div>
          <div
            className={`menu-item ${currentPage === 'learning-map' ? 'active' : ''}`}
            onClick={handleLearningMapClick}
          >
            <NodeIndexOutlined />
            <span>学习地图</span>
          </div>
          <div 
            className={`menu-item ${currentPage === 'creation-center' ? 'active' : ''}`}
            onClick={() => setCurrentPage('creation-center')}
          >
            <BulbOutlined />
            <span>创作中心</span>
          </div>
          <div 
            className={`menu-item ${currentPage === 'project-center' ? 'active' : ''}`}
            onClick={() => setCurrentPage('project-center')}
          >
            <FolderOpenOutlined />
            <span>项目中心</span>
            <span className="go-tag">GO</span>
          </div>
          <div className="menu-item">
            <TrophyOutlined />
            <span>比赛中心</span>
          </div>
          <div
            className={`menu-item ${currentPage === 'admin-panel' ? 'active' : ''}`}
            onClick={() => setCurrentPage('admin-panel')}
            style={{ marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.1)', opacity: 0.7 }}
          >
            <TeamOutlined />
            <span>管理员</span>
          </div>
        </aside>

        {/* Content */}
        <main className="content-area">
          {currentPage === 'home' && renderHome()}
          {currentPage === 'my-space' && renderMySpace()}
          {currentPage === 'learning-map' && (
            showLearningMapOnboarding ? (
              <LearningMapOnboarding
                userId={user.id}
                onComplete={handleOnboardingComplete}
              />
            ) : (
              <LearningMapView user={user} />
            )
          )}
          {currentPage === 'project-center' && renderProjectCenter()}
          {currentPage === 'creation-center' && renderCreationCenter()}
          {currentPage === 'path-detail' && renderPathDetail()}
          {currentPage === 'project-manage' && renderProjectManagement()}
          {currentPage === 'admin-panel' && renderAdminPanel()}
        </main>
      </div>
    </div>
  );
}

export default App;