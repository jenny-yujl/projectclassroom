-- ============================================
-- 学习地图模板系统数据库表
-- 用于实现"找地图"功能的官方地图模板管理
-- ============================================

-- 1. 学习地图模板表（官方）
CREATE TABLE IF NOT EXISTS learning_map_templates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(200) NOT NULL COMMENT '地图标题',
  description TEXT COMMENT '详细描述',
  cover_image VARCHAR(500) COMMENT '封面图片URL',

  -- 目标和分类
  goal_type ENUM('career', 'skill', 'interest', 'certification', 'portfolio') NOT NULL COMMENT '学习目标类型',
  primary_domain VARCHAR(100) COMMENT '主要技术领域：frontend, backend, fullstack, ai, mobile, game, data等',
  secondary_domains TEXT COMMENT 'JSON数组，次要技术领域',
  difficulty_level VARCHAR(10) COMMENT '难度等级范围，如L1, L2-L4, L3-L5等',

  -- 学习路径信息
  learning_objectives TEXT COMMENT '整体学习目标描述',
  prerequisites TEXT COMMENT '前置要求',
  target_audience VARCHAR(500) COMMENT '适合人群',

  -- 统计数据
  project_count INT DEFAULT 0 COMMENT '包含的项目数量',
  estimated_hours INT COMMENT '预估总学习时长（小时）',
  usage_count INT DEFAULT 0 COMMENT '使用这个模板的用户数',
  completion_count INT DEFAULT 0 COMMENT '完成这个模板的用户数',

  -- 状态和展示
  status ENUM('draft', 'published', 'archived') DEFAULT 'draft' COMMENT '状态：草稿/已发布/已归档',
  is_featured BOOLEAN DEFAULT FALSE COMMENT '是否为精选推荐',
  publish_order INT DEFAULT 0 COMMENT '展示顺序，数字越小越靠前',

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_status (status),
  INDEX idx_goal_type (goal_type),
  INDEX idx_domain (primary_domain),
  INDEX idx_featured (is_featured),
  INDEX idx_publish_order (publish_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='学习地图模板表';

-- 2. 模板项目关联表
CREATE TABLE IF NOT EXISTS template_projects (
  id INT PRIMARY KEY AUTO_INCREMENT,
  template_id INT NOT NULL COMMENT '地图模板ID',
  project_id INT NOT NULL COMMENT '项目ID',
  sequence_order INT NOT NULL COMMENT '在路径中的顺序（从1开始）',
  is_optional BOOLEAN DEFAULT FALSE COMMENT '是否为可选项目',
  learning_objectives TEXT COMMENT '这个项目在路径中要达成的具体学习目标',
  estimated_hours INT COMMENT '预估完成时间（小时）',

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (template_id) REFERENCES learning_map_templates(id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,

  UNIQUE KEY uk_template_project (template_id, project_id),
  INDEX idx_template_order (template_id, sequence_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='模板项目关联表';

-- 3. 模板标签关联表
CREATE TABLE IF NOT EXISTS template_tags (
  template_id INT NOT NULL COMMENT '地图模板ID',
  tag_id INT NOT NULL COMMENT '标签ID',
  relevance DECIMAL(3,2) DEFAULT 1.0 COMMENT '标签相关度（0-1）',
  is_primary BOOLEAN DEFAULT FALSE COMMENT '是否为主要标签',

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (template_id, tag_id),
  FOREIGN KEY (template_id) REFERENCES learning_map_templates(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE,

  INDEX idx_template (template_id),
  INDEX idx_tag (tag_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='模板标签关联表';

-- 4. 用户使用模板记录表
CREATE TABLE IF NOT EXISTS user_template_usage (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT '用户ID',
  template_id INT NOT NULL COMMENT '地图模板ID',
  map_id INT COMMENT '基于模板生成的实际地图ID',

  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '开始使用时间',
  completed_at TIMESTAMP NULL COMMENT '完成时间',
  completion_rate DECIMAL(5,2) DEFAULT 0 COMMENT '完成百分比（0-100）',

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (template_id) REFERENCES learning_map_templates(id) ON DELETE CASCADE,
  FOREIGN KEY (map_id) REFERENCES learning_maps(id) ON DELETE SET NULL,

  UNIQUE KEY uk_user_template (user_id, template_id),
  INDEX idx_user (user_id),
  INDEX idx_template (template_id),
  INDEX idx_completion (completed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户使用模板记录表';

-- ============================================
-- 触发器：自动更新模板统计数据
-- ============================================

-- 当用户开始使用模板时，增加 usage_count
DELIMITER $$
CREATE TRIGGER IF NOT EXISTS after_template_usage_insert
AFTER INSERT ON user_template_usage
FOR EACH ROW
BEGIN
  UPDATE learning_map_templates
  SET usage_count = usage_count + 1
  WHERE id = NEW.template_id;
END$$
DELIMITER ;

-- 当用户完成模板时，增加 completion_count
DELIMITER $$
CREATE TRIGGER IF NOT EXISTS after_template_completion
AFTER UPDATE ON user_template_usage
FOR EACH ROW
BEGIN
  IF NEW.completed_at IS NOT NULL AND OLD.completed_at IS NULL THEN
    UPDATE learning_map_templates
    SET completion_count = completion_count + 1
    WHERE id = NEW.template_id;
  END IF;
END$$
DELIMITER ;

-- 当添加项目到模板时，更新 project_count
DELIMITER $$
CREATE TRIGGER IF NOT EXISTS after_template_project_insert
AFTER INSERT ON template_projects
FOR EACH ROW
BEGIN
  UPDATE learning_map_templates
  SET project_count = (
    SELECT COUNT(*) FROM template_projects WHERE template_id = NEW.template_id
  )
  WHERE id = NEW.template_id;
END$$
DELIMITER ;

-- 当从模板删除项目时，更新 project_count
DELIMITER $$
CREATE TRIGGER IF NOT EXISTS after_template_project_delete
AFTER DELETE ON template_projects
FOR EACH ROW
BEGIN
  UPDATE learning_map_templates
  SET project_count = (
    SELECT COUNT(*) FROM template_projects WHERE template_id = OLD.template_id
  )
  WHERE id = OLD.template_id;
END$$
DELIMITER ;

-- ============================================
-- 查询视图：方便获取模板完整信息
-- ============================================

CREATE OR REPLACE VIEW v_template_summary AS
SELECT
  t.id,
  t.title,
  t.description,
  t.cover_image,
  t.goal_type,
  t.primary_domain,
  t.difficulty_level,
  t.project_count,
  t.estimated_hours,
  t.usage_count,
  t.completion_count,
  CASE
    WHEN t.usage_count > 0 THEN ROUND((t.completion_count / t.usage_count) * 100, 2)
    ELSE 0
  END as completion_rate_percent,
  t.is_featured,
  t.status,
  t.publish_order,
  t.created_at,
  t.updated_at,
  GROUP_CONCAT(DISTINCT tag.name ORDER BY tt.is_primary DESC, tag.name SEPARATOR ',') as tags
FROM learning_map_templates t
LEFT JOIN template_tags tt ON t.id = tt.template_id
LEFT JOIN tags tag ON tt.tag_id = tag.id
GROUP BY t.id;

-- ============================================
-- 说明
-- ============================================
-- 执行此SQL文件以创建学习地图模板系统所需的所有表、触发器和视图
--
-- goal_type 说明：
--   - career: 求职导向（如"前端工程师求职路线"）
--   - skill: 技能提升（如"React进阶之路"）
--   - interest: 兴趣探索（如"游戏开发入门"）
--   - certification: 认证考试（如"前端工程师认证准备"）
--   - portfolio: 作品集建设（如"打造个人作品集"）
--
-- 使用方式：
-- 1. 创建模板：INSERT INTO learning_map_templates
-- 2. 添加项目：INSERT INTO template_projects
-- 3. 关联标签：INSERT INTO template_tags
-- 4. 用户使用：POST /api/users/:userId/learning-maps/use-template
