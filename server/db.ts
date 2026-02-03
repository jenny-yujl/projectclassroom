import mysql from 'mysql2/promise';
// @ts-ignore
import { Pool } from 'pg';

let dbPool: mysql.Pool | null = null;
let pgPool: Pool | null = null;

export const initDB = async () => {
  if (dbPool) return dbPool;

  const dbUrl = process.env.MYSQL_URL;
  if (!dbUrl) {
    throw new Error('MYSQL_URL is not defined in environment variables');
  }

  console.log(`Connecting to MySQL database...`);

  try {
    const pool = mysql.createPool(dbUrl);
    
    // Test connection
    await pool.getConnection();
    
    // Create system_info table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS system_info (
        \`key\` VARCHAR(255) PRIMARY KEY,
        \`value\` TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Create write_tests table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS write_tests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        content TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create users table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        avatar VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create projects table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS projects (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        level VARCHAR(50) DEFAULT 'L1',
        status VARCHAR(50) DEFAULT 'draft',
        cover_image VARCHAR(1024),
        views INT DEFAULT 0,
        comments INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        teaching_mode VARCHAR(50) DEFAULT 'linear',
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);

    // Check if user_id exists in projects, if not add it
    try {
      await pool.execute('SELECT user_id FROM projects LIMIT 1');
    } catch (e) {
      await pool.execute('ALTER TABLE projects ADD COLUMN user_id INT');
      await pool.execute('ALTER TABLE projects ADD CONSTRAINT fk_projects_users FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL');
      console.log('Added user_id column to projects');
    }

    // Create project_stages table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS project_stages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        project_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        sort_order INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      )
    `);

    // Create project_contents table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS project_contents (
        id INT AUTO_INCREMENT PRIMARY KEY,
        project_id INT NOT NULL,
        stage_id INT,
        title VARCHAR(255) NOT NULL,
        type VARCHAR(50) NOT NULL,
        content TEXT,
        sort_order INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      )
    `);
    
    // Check if stage_id exists in project_contents, if not add it
    try {
      await pool.execute('SELECT stage_id FROM project_contents LIMIT 1');
    } catch (e) {
      await pool.execute('ALTER TABLE project_contents ADD COLUMN stage_id INT');
      console.log('Added stage_id column to project_contents');
    }

    // Check if teaching_mode exists in projects, if not add it
    try {
      await pool.execute('SELECT teaching_mode FROM projects LIMIT 1');
    } catch (e) {
      await pool.execute("ALTER TABLE projects ADD COLUMN teaching_mode VARCHAR(50) DEFAULT 'linear'");
      console.log('Added teaching_mode column to projects');
    }

    // Check if progress and badges exist in projects, if not add them
    try {
      await pool.execute('SELECT progress FROM projects LIMIT 1');
    } catch (e) {
      await pool.execute('ALTER TABLE projects ADD COLUMN progress INT DEFAULT 0');
      await pool.execute('ALTER TABLE projects ADD COLUMN badges TEXT'); // JSON string
      console.log('Added progress and badges columns to projects');
    }

    // Create project_ai_configs table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS project_ai_configs (
        project_id INT PRIMARY KEY,
        ai_name VARCHAR(255) DEFAULT 'AI 助教',
        ai_avatar VARCHAR(1024),
        base_prompt TEXT,
        welcome_message TEXT,
        skills_config TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      )
    `);

    // Add skills_config to project_ai_configs if not exist
    try {
      await pool.execute('SELECT skills_config FROM project_ai_configs LIMIT 1');
    } catch (e) {
      await pool.execute('ALTER TABLE project_ai_configs ADD COLUMN skills_config TEXT');
      console.log('Added skills_config column to project_ai_configs');
    }

    // Add AI fields to project_stages if not exist
    try {
      await pool.execute('SELECT ai_guidance FROM project_stages LIMIT 1');
    } catch (e) {
      await pool.execute('ALTER TABLE project_stages ADD COLUMN ai_guidance TEXT');
      await pool.execute('ALTER TABLE project_stages ADD COLUMN allowed_skills TEXT');
      console.log('Added AI columns to project_stages');
    }

    // Create plugins table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS plugins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        icon VARCHAR(255),
        key_name VARCHAR(100) UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create chat_messages table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        project_id INT NOT NULL,
        stage_id INT,
        sender VARCHAR(50) NOT NULL, -- 'user' or 'ai'
        content TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      )
    `);
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS project_plugins (
        project_id INT NOT NULL,
        plugin_id INT NOT NULL,
        is_enabled BOOLEAN DEFAULT TRUE,
        config TEXT,
        PRIMARY KEY (project_id, plugin_id),
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        FOREIGN KEY (plugin_id) REFERENCES plugins(id) ON DELETE CASCADE
      )
    `);

    // Insert default plugins if not exist
    const [plugins] = await pool.query('SELECT count(*) as count FROM plugins');
    if ((plugins as any[])[0].count === 0) {
      await pool.execute(`
        INSERT INTO plugins (name, description, key_name, icon) VALUES 
        ('AI 助教', '提供智能问答和辅导功能', 'ai_tutor', 'RobotOutlined'),
        ('代码沙箱', '在线编写和运行代码', 'code_sandbox', 'CodeOutlined'),
        ('实时协作', '支持多人同时编辑和讨论', 'collaboration', 'TeamOutlined'),
        ('数据分析', '详细的学习数据统计', 'analytics', 'BarChartOutlined')
      `);
    }

    // Create virtual_orders table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS virtual_orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        template VARCHAR(255),
        cover_image VARCHAR(1024),
        requirement TEXT,
        industry VARCHAR(100),
        product_category VARCHAR(100),
        unit VARCHAR(50),
        is_deleted BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Check if is_deleted exists in virtual_orders, if not add it
    try {
      await pool.execute('SELECT is_deleted FROM virtual_orders LIMIT 1');
    } catch (e) {
      await pool.execute('ALTER TABLE virtual_orders ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE');
      console.log('Added is_deleted column to virtual_orders');
    }

    // --- Level System Tables ---

    // 1. user_abilities
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS user_abilities (
        user_id INT PRIMARY KEY,
        level INT DEFAULT 1,
        total_exp INT DEFAULT 0,
        technical_proficiency INT DEFAULT 0,
        learning_velocity INT DEFAULT 0,
        problem_solving INT DEFAULT 0,
        project_complexity INT DEFAULT 0,
        consistency INT DEFAULT 0,
        projects_completed INT DEFAULT 0,
        total_study_hours DECIMAL(10,2) DEFAULT 0,
        streak_days INT DEFAULT 0,
        last_active_date DATE,
        daily_exp_earned INT DEFAULT 0,
        last_exp_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // 2. project_completions
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS project_completions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        project_id INT NOT NULL,
        completion_quality DECIMAL(3,2) DEFAULT 0,
        time_efficiency DECIMAL(3,2) DEFAULT 0,
        independence_score DECIMAL(3,2) DEFAULT 0,
        project_difficulty DECIMAL(3,2) DEFAULT 1,
        exp_earned INT DEFAULT 0,
        total_messages INT DEFAULT 0,
        hint_requests INT DEFAULT 0,
        direct_answers INT DEFAULT 0,
        start_time TIMESTAMP,
        completion_time TIMESTAMP,
        actual_duration INT,
        expected_duration INT,
        similarity_score DECIMAL(3,2),
        is_suspicious BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        UNIQUE KEY unique_completion (user_id, project_id)
      )
    `);

    // 3. exp_transactions
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS exp_transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        project_id INT,
        exp_amount INT NOT NULL,
        exp_type ENUM('project_completion', 'daily_bonus', 'streak_bonus', 'achievement', 'penalty') NOT NULL,
        calculation_details JSON,
        ability_changes JSON,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
      )
    `);

    // 4. user_achievements
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS user_achievements (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        achievement_type VARCHAR(50) NOT NULL,
        achievement_name VARCHAR(100) NOT NULL,
        description TEXT,
        icon VARCHAR(255),
        exp_reward INT DEFAULT 0,
        earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_achievement (user_id, achievement_type, achievement_name)
      )
    `);

    // 5. level_configs
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS level_configs (
        level INT PRIMARY KEY,
        level_name VARCHAR(50) NOT NULL,
        min_exp INT NOT NULL,
        min_projects_completed INT DEFAULT 0,
        min_ability_threshold JSON,
        special_requirements JSON,
        daily_exp_limit INT DEFAULT 1000,
        project_difficulty_access DECIMAL(3,2) DEFAULT 5.0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 6. anti_cheat_logs
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS anti_cheat_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        project_id INT,
        cheat_type ENUM('similarity_high', 'time_suspicious', 'exp_farming', 'ai_abuse') NOT NULL,
        severity ENUM('low', 'medium', 'high') DEFAULT 'medium',
        details JSON,
        action_taken VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
      )
    `);

    // Initialize level configs if empty
    const [levelConfigs] = await pool.query('SELECT count(*) as count FROM level_configs');
    if ((levelConfigs as any[])[0].count === 0) {
      await pool.execute(`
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
        (10, '大师', 18000, 70, '{"technical_proficiency": 950, "learning_velocity": 940, "problem_solving": 930, "project_complexity": 940, "consistency": 950}', 2000)
      `);
    }

    // Extend projects table
    try {
        await pool.execute('SELECT difficulty_level FROM projects LIMIT 1');
    } catch (e) {
        await pool.execute('ALTER TABLE projects ADD COLUMN difficulty_level DECIMAL(3,2) DEFAULT 1.0');
        await pool.execute('ALTER TABLE projects ADD COLUMN estimated_hours INT DEFAULT 0');
        await pool.execute('ALTER TABLE projects ADD COLUMN required_level INT DEFAULT 1');
        await pool.execute('ALTER TABLE projects ADD COLUMN skill_tags JSON');
        console.log('Extended projects table for level system');
    }

    // Note: Vector tables are now in PostgreSQL, see initVectorDB

    // Initialize Learning Map tables
    await initLearningMapTables(pool);

    // Insert initial data if empty
    const [rows] = await pool.query('SELECT * FROM system_info WHERE `key` = ?', ['init_time']);
    if ((rows as any[]).length === 0) {
      await pool.execute('INSERT INTO system_info (`key`, `value`) VALUES (?, ?)', ['init_time', new Date().toISOString()]);
    }

    console.log('✅ MySQL database connected successfully');
    dbPool = pool;
    return pool;
  } catch (error) {
    console.error('❌ Failed to connect to MySQL database:', error);
    throw error;
  }
};

export const initVectorDB = async () => {
  if (pgPool) return pgPool;
  
  const pgUrl = process.env.POSTGRES_URL;
  if (!pgUrl) {
    console.warn('POSTGRES_URL is not defined, skipping vector DB init');
    return null;
  }
  
  console.log(`Connecting to PostgreSQL database...`);
  
  try {
    const pool = new Pool({ connectionString: pgUrl });
    await pool.query('SELECT NOW()'); // Test connection
    
    // Create vector tables
    await pool.query(`
      CREATE TABLE IF NOT EXISTS activity_vectors (
        id SERIAL PRIMARY KEY,
        virtual_order_id INT NOT NULL,
        vector JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS project_content_vectors (
        id SERIAL PRIMARY KEY,
        content_id INT NOT NULL,
        vector JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS project_vectors (
        id SERIAL PRIMARY KEY,
        project_id INTEGER NOT NULL UNIQUE,
        vector JSONB,
        summary TEXT
      )
    `);

    // Check if summary column exists in project_vectors (for migration)
    try {
      await pool.query('SELECT summary FROM project_vectors LIMIT 1');
    } catch (e) {
      await pool.query('ALTER TABLE project_vectors ADD COLUMN summary TEXT');
      console.log('Added summary column to project_vectors');
    }

    console.log('✅ PostgreSQL database connected successfully');
    pgPool = pool;
    return pool;
  } catch (error) {
    console.error('❌ Failed to connect to PostgreSQL database:', error);
    return null;
  }
};

export const getDB = () => {
  if (!dbPool) {
    throw new Error('Database not initialized. Call initDB first.');
  }
  return dbPool;
};

export const getVectorDB = () => {
  if (!pgPool) {
    // Attempt to init if not ready? Or just return null if failed.
    // For now, throw if called but not ready is safer to debug
    return null;
  }
  return pgPool;
};

// Initialize Learning Map tables
async function initLearningMapTables(pool: mysql.Pool) {
  try {
    console.log('Initializing Learning Map tables...');

    // Check if learning_maps table exists
    let learningMapTablesExist = false;
    try {
      await pool.execute('SELECT 1 FROM learning_maps LIMIT 1');
      learningMapTablesExist = true;
      console.log('Core Learning Map tables already exist');
    } catch (e) {
      // Tables don't exist, create them
      console.log('Creating core Learning Map tables...');
    }

    // Always check and create activity tables (they might be missing even if other tables exist)
    let activityTablesExist = false;
    try {
      await pool.execute('SELECT 1 FROM activity_templates LIMIT 1');
      activityTablesExist = true;
      console.log('Activity tables already exist');
    } catch (e) {
      console.log('Creating activity tables...');
    }

    // Check if template tables exist
    let templateTablesExist = false;
    try {
      await pool.execute('SELECT 1 FROM learning_map_templates LIMIT 1');
      templateTablesExist = true;
      console.log('Template tables already exist');
    } catch (e) {
      console.log('Creating template tables...');
    }

    if (learningMapTablesExist && activityTablesExist && templateTablesExist) {
      console.log('All Learning Map tables already exist, skipping initialization');
      return;
    }

    // 1. Tags table
    await pool.execute(`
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 2. User interests table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS user_interests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        tag_id INT NOT NULL,
        interest_score FLOAT DEFAULT 50.0,
        source_type ENUM('explicit', 'implicit') DEFAULT 'implicit',
        explicit_weight FLOAT DEFAULT 0,
        implicit_weight FLOAT DEFAULT 0,
        projects_completed INT DEFAULT 0,
        total_study_hours FLOAT DEFAULT 0,
        avg_completion_quality FLOAT DEFAULT 0,
        avg_time_efficiency FLOAT DEFAULT 0,
        last_interaction_date DATE,
        decay_rate FLOAT DEFAULT 0.95,
        trend ENUM('rising', 'stable', 'declining') DEFAULT 'stable',
        trend_score FLOAT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_tag (user_id, tag_id),
        INDEX idx_user_score (user_id, interest_score DESC),
        INDEX idx_trend (user_id, trend)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 3. Project tags table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS project_tags (
        id INT AUTO_INCREMENT PRIMARY KEY,
        project_id INT NOT NULL,
        tag_id INT NOT NULL,
        relevance FLOAT DEFAULT 1.0,
        is_primary BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE,
        UNIQUE KEY unique_project_tag (project_id, tag_id),
        INDEX idx_project (project_id),
        INDEX idx_tag (tag_id),
        INDEX idx_primary (is_primary)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 4. Tag relations table
    await pool.execute(`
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 5. User tag interactions table
    await pool.execute(`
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 6. Learning maps table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS learning_maps (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_map (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 7. Learning map nodes table
    await pool.execute(`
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 8. Ability gaps table
    await pool.execute(`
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 9. Learning map onboarding table
    await pool.execute(`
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 10. Activity templates table (global templates)
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS activity_templates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        template_id VARCHAR(100) UNIQUE NOT NULL,
        title VARCHAR(200) NOT NULL,
        description TEXT,
        activity_type ENUM('technical_research', 'coding_practice', 'prototype_design', 'problem_solving', 'case_study') NOT NULL,
        difficulty_level INT,
        estimated_minutes INT,
        content JSON,
        suitable_for_project_types JSON,
        related_tags JSON,
        is_official BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_template_id (template_id),
        INDEX idx_type (activity_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 11. Project activities table (project-level activities)
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS project_activities (
        id INT AUTO_INCREMENT PRIMARY KEY,
        project_id INT NOT NULL,
        activity_id VARCHAR(100) NOT NULL,
        title VARCHAR(200) NOT NULL,
        description TEXT,
        activity_type ENUM('technical_research', 'coding_practice', 'prototype_design', 'problem_solving', 'case_study') NOT NULL,
        difficulty_level INT,
        estimated_minutes INT,
        content JSON,
        related_stage VARCHAR(50),
        related_milestone VARCHAR(100),
        source_type ENUM('template', 'custom', 'ai_generated') DEFAULT 'custom',
        template_id VARCHAR(100),
        is_active BOOLEAN DEFAULT true,
        display_order INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        UNIQUE KEY unique_project_activity (project_id, activity_id),
        INDEX idx_project (project_id),
        INDEX idx_stage (project_id, related_stage),
        INDEX idx_type (activity_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 12. User activity submissions table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS user_activity_submissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        project_id INT NOT NULL,
        activity_id VARCHAR(100) NOT NULL,
        submission_content TEXT,
        submitted_files JSON,
        evaluation_score INT,
        feedback TEXT,
        evaluated_at TIMESTAMP NULL,
        status ENUM('draft', 'submitted', 'evaluated', 'revised') DEFAULT 'draft',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        INDEX idx_user_project (user_id, project_id),
        INDEX idx_activity (project_id, activity_id),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 13. Featured onboarding projects table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS featured_onboarding_projects (
        id INT AUTO_INCREMENT PRIMARY KEY,
        project_id INT NOT NULL,
        category VARCHAR(50) NOT NULL,
        sort_order INT DEFAULT 0,
        is_active BOOLEAN DEFAULT TRUE,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        INDEX idx_category (category, sort_order)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 14. Learning map templates table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS learning_map_templates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        cover_image VARCHAR(1024),
        goal_type VARCHAR(50),
        primary_domain VARCHAR(50),
        secondary_domains TEXT,
        difficulty_level VARCHAR(20),
        learning_objectives TEXT,
        prerequisites TEXT,
        target_audience TEXT,
        estimated_hours INT,
        status ENUM('draft', 'published', 'archived') DEFAULT 'draft',
        is_featured BOOLEAN DEFAULT FALSE,
        publish_order INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_status (status),
        INDEX idx_featured (is_featured, publish_order),
        INDEX idx_domain (primary_domain)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 15. Template projects association table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS template_projects (
        id INT AUTO_INCREMENT PRIMARY KEY,
        template_id INT NOT NULL,
        project_id INT NOT NULL,
        sequence_order INT DEFAULT 0,
        is_optional BOOLEAN DEFAULT FALSE,
        learning_objectives TEXT,
        estimated_hours INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (template_id) REFERENCES learning_map_templates(id) ON DELETE CASCADE,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        UNIQUE KEY unique_template_project (template_id, project_id),
        INDEX idx_template (template_id, sequence_order)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 16. Template tags association table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS template_tags (
        id INT AUTO_INCREMENT PRIMARY KEY,
        template_id INT NOT NULL,
        tag_id INT NOT NULL,
        relevance DECIMAL(3,2) DEFAULT 1.00,
        is_primary BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (template_id) REFERENCES learning_map_templates(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE,
        UNIQUE KEY unique_template_tag (template_id, tag_id),
        INDEX idx_template (template_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    console.log('✅ Learning Map tables created successfully');

    // Initialize tags data
    await initializeTagsData(pool);

    // Initialize activity templates
    await initializeActivityTemplates(pool);

  } catch (error) {
    console.error('❌ Failed to initialize Learning Map tables:', error);
    throw error;
  }
}

// Initialize tags data
async function initializeTagsData(pool: mysql.Pool) {
  try {
    // Check if tags already exist
    const [existingTags] = await pool.query('SELECT COUNT(*) as count FROM tags');
    if ((existingTags as any[])[0].count > 0) {
      console.log('Tags already initialized, skipping');
      return;
    }

    console.log('Initializing tags data...');

    await pool.execute(`
      INSERT INTO tags (name, category, description, color) VALUES
      ('前端开发', 'domain', 'Web前端技术栈', '#3b82f6'),
      ('后端开发', 'domain', '服务端开发技术', '#10b981'),
      ('全栈开发', 'domain', '前后端全栈技术', '#8b5cf6'),
      ('移动端开发', 'domain', 'iOS/Android应用开发', '#a855f7'),
      ('AI/机器学习', 'domain', '人工智能与机器学习', '#f59e0b'),
      ('数据分析', 'domain', '数据处理与可视化', '#06b6d4'),
      ('UI/UX设计', 'domain', '用户界面与体验设计', '#ec4899'),
      ('DevOps', 'domain', '运维与自动化', '#6366f1'),
      ('React', 'tech', 'React框架', '#61dafb'),
      ('Vue', 'tech', 'Vue.js框架', '#42b883'),
      ('TypeScript', 'tech', 'TypeScript语言', '#3178c6'),
      ('JavaScript', 'tech', 'JavaScript语言', '#f7df1e'),
      ('CSS', 'tech', '层叠样式表', '#1572b6'),
      ('HTML', 'tech', '超文本标记语言', '#e34f26'),
      ('Tailwind CSS', 'tech', 'CSS工具类框架', '#06b6d4'),
      ('Node.js', 'tech', 'JavaScript运行时', '#339933'),
      ('Python', 'tech', 'Python语言', '#3776ab'),
      ('Java', 'tech', 'Java语言', '#007396'),
      ('Express', 'tech', 'Node.js框架', '#000000'),
      ('MySQL', 'tech', '关系型数据库', '#4479a1'),
      ('PostgreSQL', 'tech', '关系型数据库', '#4169e1'),
      ('MongoDB', 'tech', 'NoSQL数据库', '#47a248'),
      ('TensorFlow', 'tech', '深度学习框架', '#ff6f00'),
      ('PyTorch', 'tech', '深度学习框架', '#ee4c2c'),
      ('Pandas', 'tech', '数据分析库', '#150458'),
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
    `);

    console.log('✅ Tags data initialized successfully');

    // Initialize tag relations
    await pool.execute(`
      INSERT INTO tag_relations (tag_id_1, tag_id_2, relation_type, strength)
      SELECT t1.id, t2.id, 'prerequisite', 0.9
      FROM tags t1, tags t2
      WHERE t1.name = 'JavaScript' AND t2.name = 'TypeScript'
    `);

    await pool.execute(`
      INSERT INTO tag_relations (tag_id_1, tag_id_2, relation_type, strength)
      SELECT t1.id, t2.id, 'prerequisite', 0.8
      FROM tags t1, tags t2
      WHERE t1.name = 'HTML' AND t2.name = 'React'
    `);

    await pool.execute(`
      INSERT INTO tag_relations (tag_id_1, tag_id_2, relation_type, strength)
      SELECT t1.id, t2.id, 'prerequisite', 0.8
      FROM tags t1, tags t2
      WHERE t1.name = 'CSS' AND t2.name = 'React'
    `);

    await pool.execute(`
      INSERT INTO tag_relations (tag_id_1, tag_id_2, relation_type, strength)
      SELECT t1.id, t2.id, 'prerequisite', 0.8
      FROM tags t1, tags t2
      WHERE t1.name = 'JavaScript' AND t2.name = 'React'
    `);

    await pool.execute(`
      INSERT INTO tag_relations (tag_id_1, tag_id_2, relation_type, strength)
      SELECT t1.id, t2.id, 'related', 0.7
      FROM tags t1, tags t2
      WHERE t1.name = 'React' AND t2.name = 'Vue'
    `);

    console.log('✅ Tag relations initialized successfully');

  } catch (error) {
    console.error('❌ Failed to initialize tags data:', error);
  }
}

// Initialize activity templates
async function initializeActivityTemplates(pool: mysql.Pool) {
  try {
    // Check if templates already exist
    const [existingTemplates] = await pool.query('SELECT COUNT(*) as count FROM activity_templates');
    if ((existingTemplates as any[])[0].count > 0) {
      console.log('Activity templates already initialized, skipping');
      return;
    }

    console.log('Initializing activity templates...');

    const templates = [
      {
        template_id: 'web_data_storage',
        title: 'Web数据存储方案实践',
        description: '学习并实践localStorage、sessionStorage、Cookie、IndexedDB',
        activity_type: 'coding_practice',
        difficulty_level: 2,
        estimated_minutes: 30,
        suitable_for_project_types: JSON.stringify(['web_app', 'full_stack']),
        content: JSON.stringify({
          overview: '深入理解Web应用的各种数据存储方案',
          objectives: [
            '理解localStorage和sessionStorage的区别',
            '掌握Cookie的使用场景和限制',
            '了解IndexedDB的基本操作'
          ],
          steps: [
            {
              order: 1,
              title: '研究不同存储方案',
              description: '阅读MDN文档，对比localStorage、sessionStorage、Cookie、IndexedDB的特点',
              estimated_minutes: 15,
              resources: [
                {
                  type: 'doc',
                  url: 'https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Storage_API',
                  title: 'Web Storage API - MDN'
                }
              ]
            },
            {
              order: 2,
              title: '实践编码',
              description: '实现一个用户偏好存储模块',
              estimated_minutes: 15,
              code_template: '// 实现一个PreferenceStorage类\nclass PreferenceStorage {\n  // TODO: 保存用户偏好\n  save(key, value) {\n    // 你的代码\n  }\n  \n  // TODO: 读取用户偏好\n  get(key) {\n    // 你的代码\n  }\n}'
            }
          ],
          deliverables: [
            '一段工作代码（至少50行）',
            '简要说明你的实现思路和选择的存储方案'
          ]
        })
      },
      {
        template_id: 'html_structure',
        title: 'HTML页面结构实践',
        description: '掌握HTML页面的基本结构和常用标签',
        activity_type: 'coding_practice',
        difficulty_level: 1,
        estimated_minutes: 20,
        suitable_for_project_types: JSON.stringify(['web_app', 'full_stack']),
        content: JSON.stringify({
          overview: '学习HTML基础结构，为网页开发打下基础',
          objectives: [
            '理解HTML文档结构',
            '掌握常用HTML标签',
            '能创建一个基本网页'
          ],
          steps: [
            {
              order: 1,
              title: '了解HTML结构',
              description: '学习HTML文档的基本组成部分：DOCTYPE、html、head、body',
              estimated_minutes: 10
            },
            {
              order: 2,
              title: '创建你的第一个网页',
              description: '创建一个包含标题、段落、列表和按钮的简单网页',
              estimated_minutes: 10,
              code_template: '<!DOCTYPE html>\n<html>\n<head>\n  <title>我的网页</title>\n</head>\n<body>\n  <!-- 在这里添加你的内容 -->\n</body>\n</html>'
            }
          ],
          deliverables: [
            'HTML代码',
            '在浏览器中打开的截图'
          ]
        })
      },
      {
        template_id: 'api_integration',
        title: 'API集成入门',
        description: '理解API的概念，学习如何调用API',
        activity_type: 'technical_research',
        difficulty_level: 2,
        estimated_minutes: 25,
        suitable_for_project_types: JSON.stringify(['web_app', 'full_stack', 'mobile_app']),
        content: JSON.stringify({
          overview: '掌握API调用的基础知识，为项目接入外部服务做准备',
          objectives: [
            '理解什么是API',
            '学会阅读API文档',
            '能够成功调用一个公开API'
          ],
          steps: [
            {
              order: 1,
              title: 'API概念学习',
              description: '搜索并阅读"什么是API"，用自己的话总结',
              estimated_minutes: 10
            },
            {
              order: 2,
              title: '选择一个API',
              description: '找一个免费的公开API（如天气API、笑话API等），阅读其文档',
              estimated_minutes: 15,
              resources: [
                {
                  type: 'link',
                  url: 'https://github.com/public-apis/public-apis',
                  title: 'Public APIs列表'
                }
              ]
            }
          ],
          deliverables: [
            'API的定义（用自己的话，3-4句）',
            '你找到的API名称和链接',
            '这个API需要什么参数，返回什么数据'
          ]
        })
      },
      {
        template_id: 'css_styling',
        title: 'CSS样式美化',
        description: '学习使用CSS美化网页界面',
        activity_type: 'coding_practice',
        difficulty_level: 2,
        estimated_minutes: 30,
        suitable_for_project_types: JSON.stringify(['web_app', 'full_stack']),
        content: JSON.stringify({
          overview: '掌握CSS基础，让你的网页变得美观',
          objectives: [
            '理解CSS选择器',
            '掌握常用CSS属性',
            '能为网页添加样式'
          ],
          steps: [
            {
              order: 1,
              title: 'CSS基础学习',
              description: '学习CSS选择器、颜色、字体、布局等基础知识',
              estimated_minutes: 15
            },
            {
              order: 2,
              title: '美化练习',
              description: '为一个简单的HTML页面添加样式，包括颜色、字体、间距、布局等',
              estimated_minutes: 15
            }
          ],
          deliverables: [
            '带样式的HTML+CSS代码',
            '美化前后的对比截图'
          ]
        })
      },
      {
        template_id: 'debugging_practice',
        title: '调试技巧实践',
        description: '学会阅读错误信息和系统化调试',
        activity_type: 'problem_solving',
        difficulty_level: 2,
        estimated_minutes: 20,
        suitable_for_project_types: JSON.stringify(['web_app', 'full_stack', 'mobile_app', 'data_analysis']),
        content: JSON.stringify({
          overview: '掌握调试方法，快速定位和解决问题',
          objectives: [
            '学会阅读错误信息',
            '掌握基本调试技巧',
            '能够系统化地排查问题'
          ],
          steps: [
            {
              order: 1,
              title: '理解调试流程',
              description: '学习调试的基本步骤：复现问题、观察现象、缩小范围、验证假设',
              estimated_minutes: 10
            },
            {
              order: 2,
              title: '调试练习',
              description: '找出并修复以下代码中的错误',
              estimated_minutes: 10,
              code_template: 'function addNumbers(a, b) {\n  return a + b\n}\n\nlet result = addNumbers(5)\nconsole.log(result)'
            }
          ],
          deliverables: [
            '错误是什么？',
            '为什么会出错？',
            '修复后的代码'
          ]
        })
      }
    ];

    for (const template of templates) {
      await pool.execute(
        `INSERT INTO activity_templates
         (template_id, title, description, activity_type, difficulty_level,
          estimated_minutes, suitable_for_project_types, content, is_official)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, true)`,
        [
          template.template_id,
          template.title,
          template.description,
          template.activity_type,
          template.difficulty_level,
          template.estimated_minutes,
          template.suitable_for_project_types,
          template.content
        ]
      );
    }

    console.log('✅ Activity templates initialized successfully');

  } catch (error) {
    console.error('❌ Failed to initialize activity templates:', error);
  }
}

