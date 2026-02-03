-- 用户等级升级系统数据库设计
-- 基于现有 ProjectClassroom 数据库结构扩展

-- 1. 用户能力档案表
CREATE TABLE IF NOT EXISTS user_abilities (
    user_id INT PRIMARY KEY,
    level INT DEFAULT 1,                          -- 当前等级 (1-10)
    total_exp INT DEFAULT 0,                      -- 总经验值

    -- 五维能力值 (0-1000分制)
    technical_proficiency INT DEFAULT 0,         -- 技术熟练度
    learning_velocity INT DEFAULT 0,             -- 学习速度
    problem_solving INT DEFAULT 0,               -- 问题解决力
    project_complexity INT DEFAULT 0,            -- 项目复杂度
    consistency INT DEFAULT 0,                   -- 持续投入度

    -- 统计数据
    projects_completed INT DEFAULT 0,            -- 完成项目数
    total_study_hours DECIMAL(10,2) DEFAULT 0,   -- 总学习时长(小时)
    streak_days INT DEFAULT 0,                   -- 连续学习天数
    last_active_date DATE,                       -- 最后活跃日期

    -- 防作弊数据
    daily_exp_earned INT DEFAULT 0,              -- 今日已获得经验
    last_exp_date DATE,                          -- 最后获得经验日期

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 2. 项目完成记录表
CREATE TABLE IF NOT EXISTS project_completions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    project_id INT NOT NULL,

    -- 完成质量评估
    completion_quality DECIMAL(3,2) DEFAULT 0,   -- 完成质量 (0-1)
    time_efficiency DECIMAL(3,2) DEFAULT 0,      -- 时间效率 (0-2)
    independence_score DECIMAL(3,2) DEFAULT 0,   -- 独立完成度 (0-1.5)

    -- 项目难度和经验
    project_difficulty DECIMAL(3,2) DEFAULT 1,   -- 项目难度系数 (1-5)
    exp_earned INT DEFAULT 0,                    -- 获得经验值

    -- AI助教交互数据
    total_messages INT DEFAULT 0,               -- 总消息数
    hint_requests INT DEFAULT 0,                -- 提示请求次数
    direct_answers INT DEFAULT 0,               -- 直接要答案次数

    -- 时间数据
    start_time TIMESTAMP,                       -- 开始时间
    completion_time TIMESTAMP,                  -- 完成时间
    actual_duration INT,                        -- 实际用时(分钟)
    expected_duration INT,                      -- 预期用时(分钟)

    -- 防作弊
    similarity_score DECIMAL(3,2),              -- 与其他作品相似度
    is_suspicious BOOLEAN DEFAULT FALSE,         -- 是否可疑

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,

    -- 防止重复完成同一项目获得满经验
    UNIQUE KEY unique_completion (user_id, project_id)
);

-- 3. 经验值获得记录表
CREATE TABLE IF NOT EXISTS exp_transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    project_id INT,

    -- 经验值详情
    exp_amount INT NOT NULL,                    -- 经验值数量
    exp_type ENUM('project_completion', 'daily_bonus', 'streak_bonus', 'achievement', 'penalty') NOT NULL,

    -- 计算详情 (JSON格式存储计算过程)
    calculation_details JSON,                  -- 存储计算公式和各项系数

    -- 能力值变化
    ability_changes JSON,                      -- 五维能力值变化记录

    description TEXT,                          -- 经验获得描述
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
);

-- 4. 用户成就表
CREATE TABLE IF NOT EXISTS user_achievements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    achievement_type VARCHAR(50) NOT NULL,      -- 成就类型
    achievement_name VARCHAR(100) NOT NULL,     -- 成就名称
    description TEXT,                          -- 成就描述
    icon VARCHAR(255),                         -- 成就图标
    exp_reward INT DEFAULT 0,                  -- 经验奖励
    earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

    -- 防止重复获得同一成就
    UNIQUE KEY unique_achievement (user_id, achievement_type, achievement_name)
);

-- 5. 等级配置表
CREATE TABLE IF NOT EXISTS level_configs (
    level INT PRIMARY KEY,
    level_name VARCHAR(50) NOT NULL,           -- 等级名称 (新手、学徒等)
    min_exp INT NOT NULL,                      -- 升级所需最低经验

    -- 升级条件
    min_projects_completed INT DEFAULT 0,      -- 最少完成项目数
    min_ability_threshold JSON,                -- 五维能力最低要求
    special_requirements JSON,                 -- 特殊要求 (验证项目、作品集等)

    -- 等级权益
    daily_exp_limit INT DEFAULT 1000,         -- 每日经验上限
    project_difficulty_access DECIMAL(3,2) DEFAULT 5.0, -- 可访问项目难度上限

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. 项目难度配置表 (扩展现有projects表)
ALTER TABLE projects ADD COLUMN IF NOT EXISTS difficulty_level DECIMAL(3,2) DEFAULT 1.0; -- 项目难度系数
ALTER TABLE projects ADD COLUMN IF NOT EXISTS estimated_hours INT DEFAULT 0;              -- 预估完成时长
ALTER TABLE projects ADD COLUMN IF NOT EXISTS required_level INT DEFAULT 1;              -- 要求用户等级
ALTER TABLE projects ADD COLUMN IF NOT EXISTS skill_tags JSON;                          -- 技能标签

-- 7. 防作弊记录表
CREATE TABLE IF NOT EXISTS anti_cheat_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    project_id INT,

    cheat_type ENUM('similarity_high', 'time_suspicious', 'exp_farming', 'ai_abuse') NOT NULL,
    severity ENUM('low', 'medium', 'high') DEFAULT 'medium',

    details JSON,                              -- 详细信息
    action_taken VARCHAR(100),                 -- 采取的措施

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
);

-- 初始化等级配置数据
INSERT INTO level_configs (level, level_name, min_exp, min_projects_completed, min_ability_threshold, daily_exp_limit) VALUES
(1, '新手', 0, 0, '{"technical_proficiency": 0, "learning_velocity": 0, "problem_solving": 0, "project_complexity": 0, "consistency": 0}', 500),
(2, '新手', 200, 2, '{"technical_proficiency": 50, "learning_velocity": 50, "problem_solving": 30, "project_complexity": 40, "consistency": 60}', 600),
(3, '学徒', 500, 5, '{"technical_proficiency": 120, "learning_velocity": 100, "problem_solving": 80, "project_complexity": 100, "consistency": 120}', 700),
(4, '学徒', 1000, 8, '{"technical_proficiency": 200, "learning_velocity": 180, "problem_solving": 150, "project_complexity": 180, "consistency": 200}', 800),
(5, '熟练', 2000, 12, '{"technical_proficiency": 300, "learning_velocity": 280, "problem_solving": 250, "project_complexity": 280, "consistency": 300}', 900),
(6, '熟练', 3500, 18, '{"technical_proficiency": 420, "learning_velocity": 400, "problem_solving": 380, "project_complexity": 400, "consistency": 420}', 1000),
(7, '专家', 5500, 25, '{"technical_proficiency": 560, "learning_velocity": 540, "problem_solving": 520, "project_complexity": 540, "consistency": 560}', 1200),
(8, '专家', 8000, 35, '{"technical_proficiency": 720, "learning_velocity": 700, "problem_solving": 680, "project_complexity": 700, "consistency": 720}', 1400),
(9, '大师', 12000, 50, '{"technical_proficiency": 850, "learning_velocity": 830, "problem_solving": 820, "project_complexity": 840, "consistency": 860}', 1600),
(10, '大师', 18000, 70, '{"technical_proficiency": 950, "learning_velocity": 940, "problem_solving": 930, "project_complexity": 940, "consistency": 950}', 2000);

-- 创建索引优化查询性能
CREATE INDEX idx_user_abilities_level ON user_abilities(level);
CREATE INDEX idx_user_abilities_total_exp ON user_abilities(total_exp);
CREATE INDEX idx_project_completions_user_project ON project_completions(user_id, project_id);
CREATE INDEX idx_project_completions_completion_time ON project_completions(completion_time);
CREATE INDEX idx_exp_transactions_user_date ON exp_transactions(user_id, created_at);
CREATE INDEX idx_projects_difficulty ON projects(difficulty_level);
CREATE INDEX idx_projects_required_level ON projects(required_level);