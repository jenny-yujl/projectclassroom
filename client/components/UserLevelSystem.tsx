// 用户等级系统前端组件
import React, { useState, useEffect } from 'react';
import { Card, Progress, Badge, Tooltip, Row, Col, Statistic, Avatar, List, Modal, Tabs } from 'antd';
import { TrophyOutlined, FireOutlined, BookOutlined, BulbOutlined, ClockCircleOutlined, StarOutlined } from '@ant-design/icons';

interface UserAbilities {
  technicalProficiency: number;
  learningVelocity: number;
  problemSolving: number;
  projectComplexity: number;
  consistency: number;
}

interface UserLevelData {
  id: number;
  level: number;
  totalExp: number;
  projectsCompleted: number;
  streakDays: number;
  technicalProficiency: number;
  learningVelocity: number;
  problemSolving: number;
  projectComplexity: number;
  consistency: number;
  levelConfig: {
    levelName: string;
    minExp: number;
    dailyExpLimit: number;
  };
  levelUpCheck: {
    canLevelUp: boolean;
    nextLevel: number;
    missingRequirements: string[];
  };
}

interface Achievement {
  id: number;
  achievementType: string;
  achievementName: string;
  description: string;
  icon: string;
  expReward: number;
  earnedAt: string;
}

const UserLevelSystem: React.FC<{ userId: number; mode?: 'full' | 'dropdown' }> = ({ userId, mode = 'full' }) => {
  const [levelData, setLevelData] = useState<UserLevelData | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [expHistory, setExpHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    fetchUserLevelData();
    fetchAchievements();
    fetchExpHistory();
  }, [userId]);

  const fetchUserLevelData = async () => {
    try {
      const response = await fetch(`/api/users/${userId}/level`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const result = await response.json();
      if (result.success) {
        setLevelData(result.data);
      } else {
        throw new Error(result.error || '获取数据失败');
      }
    } catch (error: any) {
      console.error('获取用户等级数据失败:', error);
      setError(error.message || '未知错误');
    } finally {
      setLoading(false);
    }
  };

  const fetchAchievements = async () => {
    try {
      const response = await fetch(`/api/users/${userId}/achievements`);
      const result = await response.json();
      if (result.success) {
        setAchievements(result.data);
      }
    } catch (error) {
      console.error('获取用户成就失败:', error);
    }
  };

  const fetchExpHistory = async () => {
    try {
      const response = await fetch(`/api/users/${userId}/exp-history?limit=10`);
      const result = await response.json();
      if (result.success) {
        setExpHistory(result.data.records);
      }
    } catch (error) {
      console.error('获取经验记录失败:', error);
    }
  };

  if (loading) {
    return <Card loading={true} />;
  }

  if (error) {
    return (
      <Card title="等级系统">
        <div style={{ color: '#ff4d4f', textAlign: 'center', padding: '20px' }}>
          无法加载等级信息: {error}
          <br />
          <a onClick={() => { setLoading(true); setError(null); fetchUserLevelData(); }}>重试</a>
        </div>
      </Card>
    );
  }

  if (!levelData) {
    return null;
  }

  // 计算下一级所需经验
  // 假设 level 是 1，我们需要 expRequirements[0] (0) 到 expRequirements[1] (200)
  // expRequirements 数组定义的是“达到等级 N+1 所需的累计经验”或者说“等级 N 的起步经验”？
  // 根据数组 [0, 200, 500...]：
  // Lv.1: 0
  // Lv.2: 200
  // 所以当前等级 Lv.n 的起步经验是 expRequirements[n-1]
  // 下一级 Lv.n+1 的起步经验是 expRequirements[n]

  const currentLevelExp = getLevelRequiredExp(levelData.level - 1);
  
  const nextLevelExp = levelData.levelUpCheck.canLevelUp ?
    levelData.totalExp : // 如果可以升级，上限暂定为当前经验（显示100%），或者显示下一级的目标
    getLevelRequiredExp(levelData.level);

  const expProgress = Math.max(0, Math.min(100, ((levelData.totalExp - currentLevelExp) / (nextLevelExp - currentLevelExp || 1)) * 100));

  // 五维能力雷达图数据
  const abilityData = [
    { name: '技术熟练度', value: levelData.technicalProficiency, icon: <BookOutlined />, color: '#1890ff' },
    { name: '学习速度', value: levelData.learningVelocity, icon: <FireOutlined />, color: '#52c41a' },
    { name: '问题解决', value: levelData.problemSolving, icon: <BulbOutlined />, color: '#faad14' },
    { name: '项目复杂度', value: levelData.projectComplexity, icon: <TrophyOutlined />, color: '#f5222d' },
    { name: '持续投入', value: levelData.consistency, icon: <ClockCircleOutlined />, color: '#722ed1' }
  ];

  return (
    <div className="user-level-system" style={mode === 'dropdown' ? { width: 380, maxHeight: '80vh', overflowY: 'auto', padding: '0 8px' } : undefined}>
      {/* 等级概览卡片 */}
      <Card
        size={mode === 'dropdown' ? 'small' : 'default'}
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Avatar size={40} style={{ backgroundColor: getLevelColor(levelData.level) }}>
              Lv.{levelData.level}
            </Avatar>
            <div>
              <div style={{ fontSize: 18, fontWeight: 'bold' }}>
                {levelData.levelConfig.levelName} Lv.{levelData.level}
              </div>
              <div style={{ fontSize: 12, color: '#666' }}>
                {levelData.totalExp} / {nextLevelExp} EXP
              </div>
            </div>
          </div>
        }
        extra={
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span style={{ marginRight: 8, fontSize: 12, color: '#888', display: 'none', sm: { display: 'inline' } }}>连续签到</span>
            <Badge
              count={levelData.streakDays}
              showZero
              style={{ backgroundColor: '#52c41a' }}
              title={`连续学习 ${levelData.streakDays} 天`}
            />
          </div>
        }
        style={{ marginBottom: 16 }}
      >
        {/* 经验进度条 */}
        <Progress
          percent={Math.min(100, expProgress)}
          strokeColor={{
            '0%': getLevelColor(levelData.level),
            '100%': getLevelColor(levelData.level + 1)
          }}
          format={() => `${Math.round(expProgress)}%`}
          style={{ marginBottom: 16 }}
        />

        {/* 升级提示 */}
        {levelData.levelUpCheck.canLevelUp ? (
          <div style={{
            padding: 12,
            background: '#f6ffed',
            border: '1px solid #b7eb8f',
            borderRadius: 6,
            marginBottom: 16,
            width: '100%',
            boxSizing: 'border-box',
            whiteSpace: 'normal',
            wordBreak: 'break-word'
          }}>
            <div style={{ color: '#52c41a', fontWeight: 'bold' }}>
              🎉 恭喜！您可以升级到 Lv.{levelData.levelUpCheck.nextLevel}
            </div>
          </div>
        ) : levelData.levelUpCheck.missingRequirements.length > 0 && (
          <div style={{
            padding: 12,
            background: '#fff7e6',
            border: '1px solid #ffd591',
            borderRadius: 6,
            marginBottom: 16,
            width: '100%',
            boxSizing: 'border-box',
            whiteSpace: 'normal',
            wordBreak: 'break-word'
          }}>
            <div style={{ color: '#fa8c16', fontWeight: 'bold', marginBottom: 8 }}>
              升级到 Lv.{levelData.levelUpCheck.nextLevel} 还需要：
            </div>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {levelData.levelUpCheck.missingRequirements.map((req, index) => (
                <li key={index} style={{ color: '#fa8c16' }}>{req}</li>
              ))}
            </ul>
          </div>
        )}

        {/* 统计数据 */}
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={8}>
            <Statistic
              title="完成项目"
              value={levelData.projectsCompleted}
              prefix={<BookOutlined />}
            />
          </Col>
          <Col xs={24} sm={8}>
            <Statistic
              title="总经验值"
              value={levelData.totalExp}
              prefix={<StarOutlined />}
            />
          </Col>
          <Col xs={24} sm={8}>
            <Statistic
              title="连续天数"
              value={levelData.streakDays}
              prefix={<FireOutlined />}
              suffix="天"
            />
          </Col>
        </Row>
      </Card>

      {/* 五维能力雷达图 (目前使用进度条展示) */}
      <Card title="能力分布" style={{ marginBottom: 16 }} size={mode === 'dropdown' ? 'small' : 'default'}>
        <Row gutter={[24, 16]}>
          {abilityData.map((ability, index) => (
            <Col xs={24} sm={12} key={index}>
              <div style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ color: ability.color }}>{ability.icon}</span>
                    <span>{ability.name}</span>
                  </span>
                  <span style={{ fontWeight: 'bold', fontSize: 12, color: '#666' }}>{ability.value}/1000</span>
                </div>
                <Progress
                  percent={(ability.value / 1000) * 100}
                  strokeColor={ability.color}
                  showInfo={false}
                  size="small"
                />
              </div>
            </Col>
          ))}
        </Row>
      </Card>

      {/* 成就展示 */}
      <Card
        title={`成就徽章 (${achievements.length})`}
        extra={<a onClick={() => setShowDetails(true)}>查看详情</a>}
        style={{ marginBottom: 16 }}
        size={mode === 'dropdown' ? 'small' : 'default'}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {achievements.slice(0, 6).map((achievement) => (
            <Tooltip key={achievement.id} title={achievement.description}>
              <Badge
                count={`+${achievement.expReward}`}
                size="small"
                style={{ backgroundColor: '#faad14' }}
              >
                <Avatar
                  size={48}
                  style={{ backgroundColor: '#f56a00' }}
                  icon={<TrophyOutlined />}
                />
              </Badge>
            </Tooltip>
          ))}
          {achievements.length > 6 && (
            <Avatar
              size={48}
              style={{ backgroundColor: '#d9d9d9', color: '#666' }}
            >
              +{achievements.length - 6}
            </Avatar>
          )}
        </div>
      </Card>

      {/* 详情弹窗 */}
      <Modal
        title="等级系统详情"
        open={showDetails}
        onCancel={() => setShowDetails(false)}
        footer={null}
        width={800}
      >
        <Tabs defaultActiveKey="achievements">
          <Tabs.TabPane tab="成就徽章" key="achievements">
            <List
              dataSource={achievements}
              renderItem={(achievement) => (
                <List.Item>
                  <List.Item.Meta
                    avatar={
                      <Avatar
                        style={{ backgroundColor: '#f56a00' }}
                        icon={<TrophyOutlined />}
                      />
                    }
                    title={achievement.achievementName}
                    description={achievement.description}
                  />
                  <div>
                    <Badge
                      count={`+${achievement.expReward} EXP`}
                      style={{ backgroundColor: '#52c41a' }}
                    />
                    <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
                      {new Date(achievement.earnedAt).toLocaleDateString()}
                    </div>
                  </div>
                </List.Item>
              )}
            />
          </Tabs.TabPane>

          <Tabs.TabPane tab="经验记录" key="exp-history">
            <List
              dataSource={expHistory}
              renderItem={(record) => (
                <List.Item>
                  <List.Item.Meta
                    title={record.description}
                    description={
                      <div>
                        <div>类型: {getExpTypeLabel(record.exp_type)}</div>
                        <div style={{ fontSize: 12, color: '#999' }}>
                          {new Date(record.created_at).toLocaleString()}
                        </div>
                      </div>
                    }
                  />
                  <div style={{
                    color: record.exp_amount > 0 ? '#52c41a' : '#f5222d',
                    fontWeight: 'bold'
                  }}>
                    {record.exp_amount > 0 ? '+' : ''}{record.exp_amount} EXP
                  </div>
                </List.Item>
              )}
            />
          </Tabs.TabPane>
        </Tabs>
      </Modal>
    </div>
  );
};

// 辅助函数
function getLevelColor(level: number): string {
  const colors = [
    '#d9d9d9', '#52c41a', '#1890ff', '#722ed1',
    '#fa8c16', '#f5222d', '#eb2f96', '#13c2c2',
    '#fadb14', '#a0d911'
  ];
  return colors[Math.min(level - 1, colors.length - 1)] || colors[colors.length - 1];
}

function getLevelRequiredExp(level: number): number {
  // 等级所需经验值映射
  const expRequirements = [
    0, 200, 500, 1000, 2000, 3500, 5500, 8000, 12000, 18000, 25000
  ];
  return expRequirements[Math.min(level, expRequirements.length - 1)] || expRequirements[expRequirements.length - 1];
}

function getExpTypeLabel(type: string): string {
  const labels = {
    'project_completion': '项目完成',
    'daily_bonus': '每日奖励',
    'streak_bonus': '连续奖励',
    'achievement': '成就奖励',
    'penalty': '惩罚扣分'
  };
  return labels[type as keyof typeof labels] || type;
}

export default UserLevelSystem;