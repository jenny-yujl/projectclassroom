import React, { useState, useEffect } from 'react';
import { Button, Card, Tag } from 'antd';
import { CloseOutlined, HeartOutlined } from '@ant-design/icons';
import './ProjectSwipe.css';

interface ProjectSwipeProps {
  userId: number;
  onComplete: (likedProjects: number[], passedProjects: number[]) => void;
  onSkip: () => void;
}

const ProjectSwipe: React.FC<ProjectSwipeProps> = ({ userId, onComplete, onSkip }) => {
  const [projects, setProjects] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [likedProjects, setLikedProjects] = useState<number[]>([]);
  const [passedProjects, setPassedProjects] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const response = await fetch(`/api/projects?limit=10&featured=true`);
      if (response.ok) {
        const data = await response.json();
        setProjects(data);
        setLoading(false);
      }
    } catch (error) {
      console.error('Error loading projects:', error);
      setLoading(false);
    }
  };

  const handleSwipe = (direction: 'left' | 'right') => {
    if (currentIndex >= projects.length) return;

    const project = projects[currentIndex];

    if (direction === 'right') {
      setLikedProjects([...likedProjects, project.id]);
    } else {
      setPassedProjects([...passedProjects, project.id]);
    }

    if (currentIndex >= 4) {
      // 看了5个项目，足够了
      finishSwipe([...likedProjects, ...(direction === 'right' ? [project.id] : [])]);
    } else {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const finishSwipe = (liked: number[] = likedProjects) => {
    onComplete(liked, passedProjects);
  };

  if (loading) {
    return <div className="project-swipe loading">加载项目中...</div>;
  }

  if (currentIndex >= projects.length || projects.length === 0) {
    return (
      <div className="project-swipe">
        <div className="no-more-projects">
          <h3>项目加载完毕</h3>
          <Button type="primary" onClick={() => finishSwipe()}>
            继续生成学习地图
          </Button>
        </div>
      </div>
    );
  }

  const currentProject = projects[currentIndex];

  return (
    <div className="project-swipe">
      <div className="swipe-header">
        <h2>快速了解你的兴趣</h2>
        <p>左滑跳过，右滑感兴趣 ({currentIndex + 1}/5)</p>
      </div>

      <div className="swipe-card-container">
        <Card
          className="project-card"
          cover={
            currentProject.cover_image ? (
              <img alt={currentProject.title} src={currentProject.cover_image} />
            ) : (
              <div className="placeholder-cover">
                <span style={{ fontSize: 64 }}>📦</span>
              </div>
            )
          }
        >
          <Card.Meta
            title={currentProject.title}
            description={
              <div>
                <p className="project-description">{currentProject.description}</p>
                <div className="project-meta">
                  <Tag color="blue">{currentProject.level || 'L1'}</Tag>
                  {currentProject.difficulty_level && (
                    <Tag color="orange">难度 {currentProject.difficulty_level}</Tag>
                  )}
                  {currentProject.estimated_hours && (
                    <Tag>约 {currentProject.estimated_hours} 小时</Tag>
                  )}
                </div>
              </div>
            }
          />
        </Card>
      </div>

      <div className="swipe-actions">
        <Button
          icon={<CloseOutlined />}
          size="large"
          shape="circle"
          onClick={() => handleSwipe('left')}
          className="pass-button"
        />
        <Button
          icon={<HeartOutlined />}
          type="primary"
          size="large"
          shape="circle"
          onClick={() => handleSwipe('right')}
          className="like-button"
        />
      </div>

      <div className="swipe-footer">
        <Button type="link" onClick={() => finishSwipe()}>
          已经够了，直接开始
        </Button>
      </div>
    </div>
  );
};

export default ProjectSwipe;
