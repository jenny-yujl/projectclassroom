import React, { useState, useEffect } from 'react';
import { Card, Progress, Tag, Button, Empty, Spin, Avatar, Switch, Row, Col, Tabs, Tooltip, Modal, Select, message } from 'antd';
import { LockOutlined, PlayCircleOutlined, CheckCircleOutlined, RocketOutlined, RightOutlined, UserOutlined, SwapOutlined, CheckSquareOutlined, BorderOutlined, FilterOutlined, ClockCircleOutlined, FolderOutlined, StarOutlined, TeamOutlined } from '@ant-design/icons';
import './LearningMapView.css';

interface LearningMapViewProps {
  user: any;
}

interface MapNode {
  id: number;
  project_id: number;
  sequence_order: number;
  status: 'locked' | 'current' | 'completed' | 'skipped';
  tag_match_score: number;
  interest_alignment: number;
  title: string;
  description: string;
  cover_image: string;
  difficulty_level: number;
  estimated_hours: number;
  primary_tags: number[];
  level?: string; // Add level if available
}

interface UserLevelData {
  level: number;
  totalExp: number;
  projectsCompleted: number;
  streakDays: number;
  levelConfig: {
    levelName: string;
  };
  levelUpCheck: {
    nextLevel: number;
  };
}

interface RecommendedMap {
  id: number;
  title: string;
  description: string;
  cover_image: string;
  goal_type: 'career' | 'skill' | 'interest' | 'certification' | 'portfolio';
  primary_domain: string;
  difficulty_level: string;
  project_count: number;
  estimated_hours: number;
  usage_count: number;
  completion_count: number;
  completion_rate: number;
  is_featured: boolean;
  tags?: string;
  score?: number;
}

const LearningMapView: React.FC<LearningMapViewProps> = ({ user }) => {
  const userId = user?.id;
  const [map, setMap] = useState<any>(null);
  const [nodes, setNodes] = useState<MapNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentProject, setCurrentProject] = useState<MapNode | null>(null);
  
  // Tab State
  const [activeTab, setActiveTab] = useState<'recommended' | 'find_map'>('find_map');
  const [recommendedMaps, setRecommendedMaps] = useState<RecommendedMap[]>([]);
  const [allMaps, setAllMaps] = useState<RecommendedMap[]>([]);
  const [filteredMaps, setFilteredMaps] = useState<RecommendedMap[]>([]);

  // Filter State
  const [goalTypeFilter, setGoalTypeFilter] = useState<string | undefined>(undefined);
  const [domainFilter, setDomainFilter] = useState<string | undefined>(undefined);
  const [difficultyFilter, setDifficultyFilter] = useState<string | undefined>(undefined);

  // Modal State
  const [selectedMap, setSelectedMap] = useState<RecommendedMap | null>(null);
  const [mapDetailVisible, setMapDetailVisible] = useState(false);
  const [mapDetailData, setMapDetailData] = useState<any>(null);
  const [usingTemplate, setUsingTemplate] = useState(false);

  // User Level Data
  const [levelData, setLevelData] = useState<UserLevelData | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);

  useEffect(() => {
    loadLearningMap();
    fetchUserLevelData();
    fetchAllMaps();
    fetchRecommendedMaps();
    // Load user profile from local storage for name/avatar
    const storedUser = localStorage.getItem('project_classroom_user');
    if (storedUser) {
      setUserProfile(JSON.parse(storedUser));
    }
  }, [userId]);

  // Apply filters when filter state changes
  useEffect(() => {
    applyFilters();
  }, [goalTypeFilter, domainFilter, difficultyFilter, allMaps]);

  const fetchAllMaps = async () => {
    try {
      const response = await fetch('/api/learning-maps/templates');
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setAllMaps(result.data);
          setFilteredMaps(result.data);
        }
      }
    } catch (error) {
      console.error('Failed to fetch all maps:', error);
    }
  };

  const fetchRecommendedMaps = async () => {
    try {
      const response = await fetch(`/api/users/${userId}/learning-maps/recommended-templates?limit=9`);
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setRecommendedMaps(result.data);
        }
      }
    } catch (error) {
      console.error('Failed to fetch recommended maps:', error);
    }
  };

  const applyFilters = () => {
    let filtered = [...allMaps];

    if (goalTypeFilter) {
      filtered = filtered.filter(m => m.goal_type === goalTypeFilter);
    }
    if (domainFilter) {
      filtered = filtered.filter(m => m.primary_domain === domainFilter);
    }
    if (difficultyFilter) {
      filtered = filtered.filter(m => m.difficulty_level.includes(difficultyFilter));
    }

    setFilteredMaps(filtered);
  };

  const handleViewMapDetail = async (map: RecommendedMap) => {
    setSelectedMap(map);
    setMapDetailVisible(true);
    setMapDetailData(null);

    try {
      const response = await fetch(`/api/learning-maps/templates/${map.id}`);
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setMapDetailData(result.data);
        }
      }
    } catch (error) {
      console.error('Failed to fetch map details:', error);
      message.error('加载地图详情失败');
    }
  };

  const handleUseTemplate = async (templateId: number) => {
    setUsingTemplate(true);
    try {
      const response = await fetch(`/api/users/${userId}/learning-maps/use-template`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateId })
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          message.success('已成功使用该学习地图！');
          setMapDetailVisible(false);
          loadLearningMap();
          setActiveTab('recommended');
        } else {
          message.error('使用地图失败');
        }
      } else {
        message.error('使用地图失败');
      }
    } catch (error) {
      console.error('Failed to use template:', error);
      message.error('使用地图失败');
    } finally {
      setUsingTemplate(false);
    }
  };

  const getGoalTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      career: '求职导向',
      skill: '技能提升',
      interest: '兴趣探索',
      certification: '认证考试',
      portfolio: '作品集建设'
    };
    return labels[type] || type;
  };

  const getGoalTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      career: '#1890ff',
      skill: '#52c41a',
      interest: '#fa8c16',
      certification: '#722ed1',
      portfolio: '#eb2f96'
    };
    return colors[type] || '#1890ff';
  };

  const loadLearningMap = async () => {
    try {
      // console.log('[学习地图] 开始加载学习地图，用户ID:', userId);
      const response = await fetch(`/api/users/${userId}/learning-map`);

      if (response.ok) {
        const data = await response.json();
        // console.log('[学习地图] 加载成功，数据:', data);
        setMap(data);
        setNodes(data.nodes || []);
        setCurrentProject(data.nodes?.find((n: MapNode) => n.status === 'current') || data.nodes?.[0] || null);
      } else {
        const errorText = await response.text();
        console.error('[学习地图] 加载失败:', response.status, errorText);
      }
      setLoading(false);
    } catch (error) {
      console.error('[学习地图] 加载错误:', error);
      setLoading(false);
    }
  };

  const fetchUserLevelData = async () => {
    try {
      const response = await fetch(`/api/users/${userId}/level`);
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setLevelData(result.data);
        }
      }
    } catch (error) {
      console.error('获取用户等级数据失败:', error);
    }
  };

  const handleStartProject = (projectId: number) => {
    window.location.href = `/classroom/${projectId}`;
  };

  const handleCompleteProject = async () => {
    try {
      const response = await fetch(`/api/users/${userId}/learning-map/complete-current`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ performanceScore: 0.85 })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.mapCompleted) {
          alert('恭喜！你已完成整个学习地图！');
        }
        loadLearningMap();
        fetchUserLevelData(); // Refresh level after completion
      }
    } catch (error) {
      console.error('Error completing project:', error);
    }
  };

  // Helper to calculate progress for the level bar
  const getLevelProgress = () => {
    if (!levelData) return 0;
    const currentLevelExp = getLevelRequiredExp(levelData.level - 1);
    const nextLevelExp = getLevelRequiredExp(levelData.level);
    return Math.max(0, Math.min(100, ((levelData.totalExp - currentLevelExp) / (nextLevelExp - currentLevelExp || 1)) * 100));
  };

  const getNextLevelExpNeeded = () => {
    if (!levelData) return 0;
    const nextLevelExp = getLevelRequiredExp(levelData.level);
    return Math.max(0, nextLevelExp - levelData.totalExp);
  };

  if (loading) {
    return (
      <div className="learning-map-view-new loading">
        <Spin size="large" tip="加载学习地图中..." />
      </div>
    );
  }

  // Placeholder text for "Project Introduction" to match the screenshot
  const projectIntroText = `
    (说明——示例的描述；leaf叶子；示例中对对象像素...)
    leaves 解释，花瓣（leaf的分布），示例的背景，A Petal（地球的花瓣）；边界描述；项目场景的... 叶子
    叶子叶子叶子的表述... leaves 解释（重复的样例）... 项目... A Petal（地球的花瓣）... 示例（说明）... 之所以存在的...
    leaves 解释，花瓣（leaf的分布），示例的背景，A Petal（地球的花瓣）；边界描述；项目场景的... 叶子
    叶子叶子叶子的表述... leaves 解释（重复的样例）... 项目... A Petal（地球的花瓣）... 示例（说明）... 之所以存在的...
  `;

  return (
    <div className="learning-map-view-new">
      <div className="learning-map-container">
        {/* Left Content Area */}
        <div className="main-content-area">
          {/* Tabs */}
          <div className="map-tabs">
            <div 
              className={`map-tab-item ${activeTab === 'recommended' ? 'active' : ''}`}
              onClick={() => setActiveTab('recommended')}
            >
              <span className="tab-icon">{activeTab === 'recommended' ? <CheckSquareOutlined /> : <BorderOutlined />}</span>
              推荐项目
            </div>
            <div 
              className={`map-tab-item ${activeTab === 'find_map' ? 'active' : ''}`}
              onClick={() => setActiveTab('find_map')}
            >
              <span className="tab-icon">{activeTab === 'find_map' ? <CheckSquareOutlined /> : <BorderOutlined />}</span>
              找地图
            </div>
          </div>

          {activeTab === 'recommended' ? (
            <>
              {/* Project Card */}
              {currentProject ? (
                <div className="project-main-card">
                  <div className="project-card-header">
                    <h2 className="project-title">{currentProject.title}</h2>
                  </div>
                  <div className="project-card-body">
                    <div className="project-thumbnail">
                      {currentProject.cover_image ? (
                        <img 
                          src={currentProject.cover_image} 
                          alt={currentProject.title} 
                          style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }}
                        />
                      ) : (
                        <div className="thumbnail-placeholder"></div>
                      )}
                    </div>
                    <div className="project-details">
                      <div className="project-status-row">
                        <span className="project-level-tag">等级：L{currentProject.difficulty_level ? Math.round(currentProject.difficulty_level) : 1}</span>
                        <div className="project-progress-wrapper">
                          <span className="progress-label">完成进度：</span>
                          <div className="custom-progress-bar">
                            <div className="progress-fill" style={{ width: '0%' }}></div>
                          </div>
                        </div>
                      </div>
                      <div className="project-actions-row">
                        <div className="switch-project">
                          <SwapOutlined /> 换一个项目
                        </div>
                        <Button type="primary" className="complete-btn" onClick={handleCompleteProject}>
                          完成项目
                        </Button>
                        <Button className="start-btn" onClick={() => handleStartProject(currentProject.project_id)}>
                          开始学习
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <Empty description="暂无推荐项目" />
              )}

              {/* Project Introduction Section */}
              {currentProject && (
                <div className="project-intro-section">
                  <h3 className="section-title">项目介绍</h3>
                  <div className="intro-text">
                    {currentProject.description || projectIntroText}
                  </div>
                  
                  {/* Placeholders for images/content */}
                  <div className="intro-placeholders">
                    <div className="placeholder-large"></div>
                    <div className="placeholder-row">
                      <div className="placeholder-half"></div>
                      <div className="placeholder-half"></div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="find-map-view">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <h2 className="section-title" style={{ margin: 0 }}>
                  {goalTypeFilter || domainFilter || difficultyFilter ? '筛选结果' : '为您推荐学习地图'}
                </h2>
                <div style={{ display: 'flex', gap: 12 }}>
                  <Select
                    placeholder="学习目标"
                    style={{ width: 140 }}
                    allowClear
                    value={goalTypeFilter}
                    onChange={setGoalTypeFilter}
                    suffixIcon={<FilterOutlined />}
                  >
                    <Select.Option value="career">求职导向</Select.Option>
                    <Select.Option value="skill">技能提升</Select.Option>
                    <Select.Option value="interest">兴趣探索</Select.Option>
                    <Select.Option value="certification">认证考试</Select.Option>
                    <Select.Option value="portfolio">作品集建设</Select.Option>
                  </Select>
                  <Select
                    placeholder="技术领域"
                    style={{ width: 140 }}
                    allowClear
                    value={domainFilter}
                    onChange={setDomainFilter}
                    suffixIcon={<FilterOutlined />}
                  >
                    <Select.Option value="frontend">前端开发</Select.Option>
                    <Select.Option value="backend">后端开发</Select.Option>
                    <Select.Option value="fullstack">全栈开发</Select.Option>
                    <Select.Option value="ai">AI/机器学习</Select.Option>
                    <Select.Option value="data">数据科学</Select.Option>
                    <Select.Option value="mobile">移动开发</Select.Option>
                    <Select.Option value="game">游戏开发</Select.Option>
                  </Select>
                  <Select
                    placeholder="难度等级"
                    style={{ width: 120 }}
                    allowClear
                    value={difficultyFilter}
                    onChange={setDifficultyFilter}
                    suffixIcon={<FilterOutlined />}
                  >
                    <Select.Option value="L1">L1 初学</Select.Option>
                    <Select.Option value="L2">L2 入门</Select.Option>
                    <Select.Option value="L3">L3 进阶</Select.Option>
                    <Select.Option value="L4">L4 高级</Select.Option>
                    <Select.Option value="L5">L5 专家</Select.Option>
                  </Select>
                </div>
              </div>

              <Row gutter={[24, 24]}>
                {(activeTab === 'find_map' && !goalTypeFilter && !domainFilter && !difficultyFilter
                  ? recommendedMaps
                  : filteredMaps
                ).map(map => (
                  <Col xs={24} sm={12} md={8} key={map.id}>
                    <div className="map-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                      <div className="map-thumbnail">
                        {map.cover_image ? (
                          <img src={map.cover_image} alt={map.title} style={{ width: '100%', height: '180px', objectFit: 'cover' }} />
                        ) : (
                          <div className="map-thumbnail-placeholder" style={{
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            height: '180px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#fff',
                            fontSize: '24px',
                            fontWeight: 'bold'
                          }}>
                            {map.title.substring(0, 2)}
                          </div>
                        )}
                      </div>
                      <div className="map-card-content" style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                        <div style={{ marginBottom: '8px' }}>
                          <Tag color={getGoalTypeColor(map.goal_type)} style={{ marginRight: 8 }}>
                            {getGoalTypeLabel(map.goal_type)}
                          </Tag>
                          {map.is_featured && (
                            <Tag color="gold" icon={<StarOutlined />}>精选</Tag>
                          )}
                        </div>
                        <div className="map-title" style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px', minHeight: '48px' }}>
                          {map.title}
                        </div>
                        <div style={{ fontSize: '13px', color: '#999', marginBottom: '12px', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', minHeight: '40px' }}>
                          {map.description}
                        </div>
                        <div style={{ display: 'flex', gap: '16px', marginBottom: '12px', fontSize: '13px', color: '#666' }}>
                          <span>
                            <FolderOutlined /> {map.project_count}个项目
                          </span>
                          <span>
                            <ClockCircleOutlined /> {map.estimated_hours}小时
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '16px', marginBottom: '12px', fontSize: '12px', color: '#999' }}>
                          <span>
                            <TeamOutlined /> {map.usage_count}人在学
                          </span>
                          <span style={{ color: '#52c41a' }}>
                            {map.completion_rate}%完成率
                          </span>
                        </div>
                        {map.tags && (
                          <div style={{ marginBottom: '12px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                            {map.tags.split(',').slice(0, 3).map((tag, idx) => (
                              <Tag key={idx} style={{ fontSize: '11px', margin: 0 }}>{tag}</Tag>
                            ))}
                          </div>
                        )}
                        <Button
                          size="small"
                          className="map-action-btn"
                          style={{ marginTop: 'auto' }}
                          onClick={() => handleViewMapDetail(map)}
                        >
                          查看详情 <RightOutlined style={{ fontSize: 10 }} />
                        </Button>
                      </div>
                    </div>
                  </Col>
                ))}
              </Row>

              {(activeTab === 'find_map' && !goalTypeFilter && !domainFilter && !difficultyFilter
                ? recommendedMaps
                : filteredMaps
              ).length === 0 && (
                <Empty description="暂无符合条件的学习地图" style={{ marginTop: 60 }} />
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="right-sidebar">
           {/* User Level Card */}
           <div className="sidebar-card user-level-card">
              <div className="user-header">
                 <Avatar size={48} src={user?.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=guest"} icon={<UserOutlined />} />
                 <div className="user-info-text">
                    <div className="user-name">{user?.username || userProfile?.username || '用户'}</div>
                    <div className="user-tags">
                       <span className="user-tag">新锐</span>
                       <span className="user-tag">L{levelData?.level || 1}</span>
                    </div>
                 </div>
                 <div className="level-badge-icon">
                    {/* Icon placeholder */}
                 </div>
              </div>
              
              <div className="level-progress-section">
                 <div className="level-row">
                    <span className="current-level">L{levelData?.level || 1}</span>
                    <span className="next-level">L{(levelData?.level || 1) + 1}</span>
                 </div>
                 <Progress 
                    percent={getLevelProgress()} 
                    showInfo={false} 
                    strokeColor="#52c41a" 
                    trailColor="#f0f0f0"
                    size="small"
                    className="level-progress-bar"
                 />
                 <div className="level-text-info">
                    当前成长值 {levelData?.totalExp || 0}，距升到 L{(levelData?.level || 1) + 1} 还需 {getNextLevelExpNeeded()} 成长值
                 </div>
              </div>
           </div>

           {/* My Achievements */}
           <div className="sidebar-card achievements-card">
              <div className="card-header-row">
                 <span className="card-title">我的成绩</span>
              </div>
              <div className="achievements-list">
                 <div className="achievement-item">
                    <span className="ach-label">完成项目数</span>
                    <span className="ach-value">{levelData?.projectsCompleted || 0}</span>
                 </div>
                 <div className="achievement-item">
                    <span className="ach-label">总经验</span>
                    <span className="ach-value">{levelData?.totalExp || 0}</span>
                 </div>
                 <div className="achievement-item">
                    <span className="ach-label">连续天数</span>
                    <span className="ach-value">{levelData?.streakDays || 0}天</span>
                 </div>
              </div>
           </div>

           {/* My Projects Orbit Map */}
           <div className="sidebar-card orbit-card">
              <div className="card-header-row">
                 <span className="card-title">我的项目</span>
                 <span className="sub-title">项目轨道图</span>
              </div>
              <div className="orbit-visual">
                 <div className="orbit-container">
                    <div className="orbit-center"></div>
                    {/* Dynamic Rings */}
                    {(() => {
                      const maxLevel = Math.max(...nodes.map(n => Math.round(n.difficulty_level || 1)), 3);
                      const rings = Array.from({ length: maxLevel }, (_, i) => i + 1);
                      const baseSize = 60;
                      const stepSize = 40;

                      return (
                        <>
                          {rings.map(level => (
                             <div 
                               key={`ring-${level}`} 
                               className="orbit-ring"
                               style={{ 
                                 width: baseSize + (level - 1) * stepSize, 
                                 height: baseSize + (level - 1) * stepSize,
                                 zIndex: 1
                               }}
                             ></div>
                          ))}
                          {nodes.map((node) => {
                             const level = Math.round(node.difficulty_level || 1);
                             // Calculate position on the ring
                             const angle = (node.id * 137.5) % 360; 
                             const radius = (baseSize + (level - 1) * stepSize) / 2;
                             
                             const radians = angle * (Math.PI / 180);
                             const x = Math.cos(radians) * radius;
                             const y = Math.sin(radians) * radius;

                             const isCompleted = node.status === 'completed';
                             
                             return (
                                <Tooltip title={`[L${level}] ${node.title}`} key={node.id}>
                                  <div 
                                    className="orbit-dot"
                                    style={{
                                      top: `calc(50% + ${y}px)`,
                                      left: `calc(50% + ${x}px)`,
                                      backgroundColor: isCompleted ? '#52c41a' : 'rgba(255, 255, 255, 0.5)',
                                      boxShadow: isCompleted ? '0 0 5px #52c41a' : 'none',
                                      zIndex: 2,
                                      cursor: 'pointer',
                                      transform: 'translate(-50%, -50%)'
                                    }}
                                    onClick={() => setCurrentProject(node)}
                                  ></div>
                                </Tooltip>
                             );
                          })}
                        </>
                      );
                    })()}
                 </div>
              </div>
           </div>

           {/* My Badges */}
           <div className="sidebar-card badges-card">
              <div className="card-header-row">
                 <span className="card-title">我的勋章</span>
              </div>
              <div className="badges-grid">
                 {[1, 2, 3].map(i => (
                    <div className="badge-item" key={i}>
                       <div className="badge-icon-placeholder"></div>
                       <div className="badge-name">xxxx勋章</div>
                    </div>
                 ))}
                 <div className="badge-item">
                     <div className="badge-icon-placeholder"></div>
                     <div className="badge-name">...</div>
                 </div>
              </div>
           </div>
        </div>
      </div>

      {/* Map Detail Modal */}
      <Modal
        title={null}
        open={mapDetailVisible}
        onCancel={() => setMapDetailVisible(false)}
        footer={null}
        width={800}
        style={{ top: 20 }}
      >
        {mapDetailData ? (
          <div style={{ padding: '20px 0' }}>
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 12 }}>
                {mapDetailData.title}
              </h2>
              <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
                <Tag color={getGoalTypeColor(mapDetailData.goal_type)} style={{ fontSize: 14, padding: '4px 12px' }}>
                  {getGoalTypeLabel(mapDetailData.goal_type)}
                </Tag>
                <Tag style={{ fontSize: 14, padding: '4px 12px' }}>
                  {mapDetailData.difficulty_level}
                </Tag>
                <Tag style={{ fontSize: 14, padding: '4px 12px' }}>
                  <ClockCircleOutlined /> {mapDetailData.estimated_hours}小时
                </Tag>
                {mapDetailData.is_featured && (
                  <Tag color="gold" icon={<StarOutlined />} style={{ fontSize: 14, padding: '4px 12px' }}>
                    官方精选
                  </Tag>
                )}
              </div>
            </div>

            <div style={{ marginBottom: 24 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>📝 地图简介</h3>
              <p style={{ color: '#666', lineHeight: 1.8 }}>{mapDetailData.description}</p>
            </div>

            {mapDetailData.learning_objectives && (
              <div style={{ marginBottom: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>🎯 学习目标</h3>
                <div style={{ color: '#666', lineHeight: 1.8, whiteSpace: 'pre-line' }}>
                  {mapDetailData.learning_objectives}
                </div>
              </div>
            )}

            {mapDetailData.prerequisites && (
              <div style={{ marginBottom: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>📋 前置要求</h3>
                <div style={{ color: '#666', lineHeight: 1.8, whiteSpace: 'pre-line' }}>
                  {mapDetailData.prerequisites}
                </div>
              </div>
            )}

            {mapDetailData.target_audience && (
              <div style={{ marginBottom: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>👥 适合人群</h3>
                <div style={{ color: '#666', lineHeight: 1.8, whiteSpace: 'pre-line' }}>
                  {mapDetailData.target_audience}
                </div>
              </div>
            )}

            {mapDetailData.projects && mapDetailData.projects.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>
                  📚 学习路径 ({mapDetailData.projects.length}个项目)
                </h3>
                <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                  {mapDetailData.projects.map((project: any, index: number) => (
                    <div
                      key={index}
                      style={{
                        padding: '12px',
                        border: '1px solid #f0f0f0',
                        borderRadius: 8,
                        marginBottom: 8,
                        backgroundColor: '#fafafa'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            backgroundColor: '#1890ff',
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 12,
                            fontWeight: 600
                          }}
                        >
                          {project.sequence_order}
                        </div>
                        <span style={{ fontWeight: 500, flex: 1 }}>{project.project_title}</span>
                        {project.is_optional && (
                          <Tag color="default" style={{ fontSize: 11 }}>可选</Tag>
                        )}
                        {project.estimated_hours && (
                          <span style={{ fontSize: 12, color: '#999' }}>
                            {project.estimated_hours}h
                          </span>
                        )}
                      </div>
                      {project.learning_objectives && (
                        <div style={{ marginTop: 8, fontSize: 13, color: '#666', paddingLeft: 32 }}>
                          {project.learning_objectives}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {mapDetailData.tags && mapDetailData.tags.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>🏷️ 相关技术</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {mapDetailData.tags.map((tag: any, index: number) => (
                    <Tag
                      key={index}
                      color={tag.is_primary ? 'blue' : 'default'}
                      style={{ fontSize: 13, padding: '4px 12px' }}
                    >
                      {tag.tag_name}
                    </Tag>
                  ))}
                </div>
              </div>
            )}

            <div style={{ marginTop: 32, padding: '16px', backgroundColor: '#f5f5f5', borderRadius: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: 13, color: '#666' }}>
                  <div style={{ marginBottom: 4 }}>
                    <TeamOutlined /> 已有 <strong>{mapDetailData.usage_count}</strong> 人正在学习这条路径
                  </div>
                  <div style={{ color: '#52c41a' }}>
                    <CheckCircleOutlined /> 已有 <strong>{mapDetailData.completion_count}</strong> 人完成
                  </div>
                </div>
                <Button
                  type="primary"
                  size="large"
                  loading={usingTemplate}
                  onClick={() => handleUseTemplate(mapDetailData.id)}
                  icon={<RocketOutlined />}
                >
                  使用这个地图
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 60 }}>
            <Spin tip="加载地图详情..." />
          </div>
        )}
      </Modal>
    </div>
  );
};

// Helper functions duplicated from UserLevelSystem (simplified)
function getLevelRequiredExp(level: number): number {
  const expRequirements = [
    0, 200, 500, 1000, 2000, 3500, 5500, 8000, 12000, 18000, 25000
  ];
  return expRequirements[Math.min(level, expRequirements.length - 1)] || expRequirements[expRequirements.length - 1];
}

export default LearningMapView;
