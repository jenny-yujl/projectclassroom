-- ============================================
-- 学习地图系统数据库设计
-- ============================================

-- 1. 标签库（预定义标签池）
CREATE TABLE IF NOT EXISTS tags (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  category ENUM('domain', 'tech', 'scenario') NOT NULL,
  parent_id INT,
  description TEXT,
  icon VARCHAR(255),
  color VARCHAR(20),
  popularity INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (parent_id) REFERENCES tags(id) ON DELETE SET NULL,
  INDEX idx_category (category),
  INDEX idx_popularity (popularity DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. 用户兴趣标签（显式 + 隐式）
CREATE TABLE IF NOT EXISTS user_interests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  tag_id INT NOT NULL,

  -- 兴趣权重（0-100）
  interest_score FLOAT DEFAULT 50.0,

  -- 来源分析
  source_type ENUM('explicit', 'implicit') DEFAULT 'implicit',
  explicit_weight FLOAT DEFAULT 0,
  implicit_weight FLOAT DEFAULT 0,

  -- 隐式兴趣数据
  projects_completed INT DEFAULT 0,
  total_study_hours FLOAT DEFAULT 0,
  avg_completion_quality FLOAT DEFAULT 0,
  avg_time_efficiency FLOAT DEFAULT 0,

  -- 时间衰减
  last_interaction_date DATE,
  decay_rate FLOAT DEFAULT 0.95,

  -- 成长趋势
  trend ENUM('rising', 'stable', 'declining') DEFAULT 'stable',
  trend_score FLOAT DEFAULT 0,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE,

  UNIQUE KEY unique_user_tag (user_id, tag_id),
  INDEX idx_user_score (user_id, interest_score DESC),
  INDEX idx_trend (user_id, trend)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. 项目标签关联表
CREATE TABLE IF NOT EXISTS project_tags (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  tag_id INT NOT NULL,

  -- 标签相关度（0-1）
  relevance FLOAT DEFAULT 1.0,
  is_primary BOOLEAN DEFAULT FALSE,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE,

  UNIQUE KEY unique_project_tag (project_id, tag_id),
  INDEX idx_project (project_id),
  INDEX idx_tag (tag_id),
  INDEX idx_primary (is_primary)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. 标签关系表
CREATE TABLE IF NOT EXISTS tag_relations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tag_id_1 INT NOT NULL,
  tag_id_2 INT NOT NULL,

  relation_type ENUM('prerequisite', 'related', 'advanced') NOT NULL,
  strength FLOAT DEFAULT 0.5,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tag_id_1) REFERENCES tags(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id_2) REFERENCES tags(id) ON DELETE CASCADE,

  UNIQUE KEY unique_relation (tag_id_1, tag_id_2, relation_type),
  INDEX idx_relation_type (relation_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. 用户标签交互记录
CREATE TABLE IF NOT EXISTS user_tag_interactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  tag_id INT NOT NULL,
  project_id INT,

  interaction_type ENUM(
    'project_completed',
    'project_started',
    'long_study_session',
    'high_quality',
    'browsed',
    'bookmarked'
  ) NOT NULL,

  weight FLOAT DEFAULT 1.0,
  metadata JSON,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,

  INDEX idx_user_date (user_id, created_at DESC),
  INDEX idx_interaction_type (interaction_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. 学习地图表
CREATE TABLE IF NOT EXISTS learning_maps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_map (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. 学习地图节点
CREATE TABLE IF NOT EXISTS learning_map_nodes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  map_id INT NOT NULL,
  project_id INT NOT NULL,

  sequence_order INT NOT NULL,
  status ENUM('locked', 'current', 'completed', 'skipped') DEFAULT 'locked',

  unlock_condition JSON,
  recommended_date DATE,

  started_at TIMESTAMP NULL,
  completed_at TIMESTAMP NULL,
  skip_reason VARCHAR(255) NULL,

  performance_score FLOAT,
  tag_match_score FLOAT DEFAULT 0,
  primary_tags JSON,
  interest_alignment FLOAT DEFAULT 0,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (map_id) REFERENCES learning_maps(id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,

  INDEX idx_map_status (map_id, status),
  INDEX idx_sequence (map_id, sequence_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. 能力缺口分析表
CREATE TABLE IF NOT EXISTS ability_gaps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,

  dimension VARCHAR(50) NOT NULL,
  current_score FLOAT NOT NULL,
  target_score FLOAT NOT NULL,
  gap FLOAT NOT NULL,
  priority INT NOT NULL,

  recommended_projects JSON,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_priority (user_id, priority DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. 学习地图引导记录
CREATE TABLE IF NOT EXISTS learning_map_onboarding (
  user_id INT PRIMARY KEY,

  status ENUM('not_started', 'in_progress', 'completed', 'skipped') DEFAULT 'not_started',
  onboarding_type ENUM('quick', 'direct', 'detailed') DEFAULT 'quick',

  quick_chat_answers JSON,
  swiped_projects JSON,

  started_at TIMESTAMP NULL,
  completed_at TIMESTAMP NULL,
  time_spent_seconds INT DEFAULT 0,

  initial_map_id INT,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (initial_map_id) REFERENCES learning_maps(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 10. 精选引导项目池
CREATE TABLE IF NOT EXISTS featured_onboarding_projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  category VARCHAR(50) NOT NULL,
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,

  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  INDEX idx_category (category, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 初始化标签数据
-- ============================================

INSERT INTO tags (name, category, description, color) VALUES
-- 领域标签
('前端开发', 'domain', 'Web前端技术栈', '#3b82f6'),
('后端开发', 'domain', '服务端开发技术', '#10b981'),
('全栈开发', 'domain', '前后端全栈技术', '#8b5cf6'),
('移动端开发', 'domain', 'iOS/Android应用开发', '#a855f7'),
('AI/机器学习', 'domain', '人工智能与机器学习', '#f59e0b'),
('数据分析', 'domain', '数据处理与可视化', '#06b6d4'),
('UI/UX设计', 'domain', '用户界面与体验设计', '#ec4899'),
('DevOps', 'domain', '运维与自动化', '#6366f1'),

-- 技术标签（前端）
('React', 'tech', 'React框架', '#61dafb'),
('Vue', 'tech', 'Vue.js框架', '#42b883'),
('TypeScript', 'tech', 'TypeScript语言', '#3178c6'),
('JavaScript', 'tech', 'JavaScript语言', '#f7df1e'),
('CSS', 'tech', '层叠样式表', '#1572b6'),
('HTML', 'tech', '超文本标记语言', '#e34f26'),
('Tailwind CSS', 'tech', 'CSS工具类框架', '#06b6d4'),

-- 技术标签（后端）
('Node.js', 'tech', 'JavaScript运行时', '#339933'),
('Python', 'tech', 'Python语言', '#3776ab'),
('Java', 'tech', 'Java语言', '#007396'),
('Express', 'tech', 'Node.js框架', '#000000'),
('MySQL', 'tech', '关系型数据库', '#4479a1'),
('PostgreSQL', 'tech', '关系型数据库', '#4169e1'),
('MongoDB', 'tech', 'NoSQL数据库', '#47a248'),

-- 技术标签（AI/数据）
('TensorFlow', 'tech', '深度学习框架', '#ff6f00'),
('PyTorch', 'tech', '深度学习框架', '#ee4c2c'),
('Pandas', 'tech', '数据分析库', '#150458'),

-- 场景标签
('电商系统', 'scenario', '在线购物平台', '#f97316'),
('社交网络', 'scenario', '社交媒体应用', '#8b5cf6'),
('教育平台', 'scenario', '在线教育系统', '#10b981'),
('内容管理', 'scenario', 'CMS系统', '#6366f1'),
('数据可视化', 'scenario', '数据图表展示', '#06b6d4'),
('实时通讯', 'scenario', '即时通讯应用', '#ec4899'),
('游戏开发', 'scenario', '游戏项目', '#f59e0b'),
('企业管理', 'scenario', 'ERP/OA系统', '#3b82f6'),
('自动化工具', 'scenario', '效率工具和脚本', '#84cc16'),
('创意编程', 'scenario', '艺术和创意项目', '#f472b6')
ON DUPLICATE KEY UPDATE name=name;

-- ============================================
-- 插入标签关系
-- ============================================

INSERT INTO tag_relations (tag_id_1, tag_id_2, relation_type, strength)
SELECT t1.id, t2.id, 'prerequisite', 0.9
FROM tags t1, tags t2
WHERE t1.name = 'JavaScript' AND t2.name = 'TypeScript'
ON DUPLICATE KEY UPDATE strength=strength;

INSERT INTO tag_relations (tag_id_1, tag_id_2, relation_type, strength)
SELECT t1.id, t2.id, 'prerequisite', 0.8
FROM tags t1, tags t2
WHERE t1.name = 'HTML' AND t2.name = 'React'
ON DUPLICATE KEY UPDATE strength=strength;

INSERT INTO tag_relations (tag_id_1, tag_id_2, relation_type, strength)
SELECT t1.id, t2.id, 'prerequisite', 0.8
FROM tags t1, tags t2
WHERE t1.name = 'CSS' AND t2.name = 'React'
ON DUPLICATE KEY UPDATE strength=strength;

INSERT INTO tag_relations (tag_id_1, tag_id_2, relation_type, strength)
SELECT t1.id, t2.id, 'prerequisite', 0.8
FROM tags t1, tags t2
WHERE t1.name = 'JavaScript' AND t2.name = 'React'
ON DUPLICATE KEY UPDATE strength=strength;

INSERT INTO tag_relations (tag_id_1, tag_id_2, relation_type, strength)
SELECT t1.id, t2.id, 'prerequisite', 0.8
FROM tags t1, tags t2
WHERE t1.name = 'JavaScript' AND t2.name = 'Vue'
ON DUPLICATE KEY UPDATE strength=strength;

INSERT INTO tag_relations (tag_id_1, tag_id_2, relation_type, strength)
SELECT t1.id, t2.id, 'prerequisite', 0.9
FROM tags t1, tags t2
WHERE t1.name = 'Node.js' AND t2.name = 'Express'
ON DUPLICATE KEY UPDATE strength=strength;

INSERT INTO tag_relations (tag_id_1, tag_id_2, relation_type, strength)
SELECT t1.id, t2.id, 'related', 0.7
FROM tags t1, tags t2
WHERE t1.name = 'React' AND t2.name = 'Vue'
ON DUPLICATE KEY UPDATE strength=strength;

INSERT INTO tag_relations (tag_id_1, tag_id_2, relation_type, strength)
SELECT t1.id, t2.id, 'related', 0.85
FROM tags t1, tags t2
WHERE t1.name = '前端开发' AND t2.name = '后端开发'
ON DUPLICATE KEY UPDATE strength=strength;

-- ============================================
-- 创建索引优化查询性能
-- ============================================

CREATE INDEX idx_user_abilities_level ON user_abilities(level);
CREATE INDEX idx_user_abilities_total_exp ON user_abilities(total_exp);
CREATE INDEX idx_projects_difficulty ON projects(difficulty_level);
CREATE INDEX idx_projects_required_level ON projects(required_level);
