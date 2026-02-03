-- ============================================
-- 学习地图模板示例数据
-- 用于测试和演示"找地图"功能
-- ============================================

-- 注意：执行此文件前，请确保：
-- 1. 已经执行过 database_learning_map_templates.sql 创建了所有必需的表
-- 2. tags 表中已有标签数据
-- 3. projects 表中已有项目数据

-- ============================================
-- 1. 插入官方学习地图模板
-- ============================================

-- 模板1: 前端工程师求职路线
INSERT INTO learning_map_templates (
  title,
  description,
  cover_image,
  goal_type,
  primary_domain,
  secondary_domains,
  difficulty_level,
  learning_objectives,
  prerequisites,
  target_audience,
  estimated_hours,
  status,
  is_featured,
  publish_order
) VALUES (
  '前端工程师求职路线',
  '从HTML/CSS基础到React高级应用，系统掌握前端开发核心技能，完成3-5个高质量项目，打造个人作品集，为求职做好充分准备。',
  '/images/templates/frontend-career.jpg',
  'career',
  'frontend',
  '["javascript", "react", "css"]',
  'L2-L4',
  '• 掌握HTML/CSS/JavaScript核心语法和最佳实践
• 熟练使用React框架开发单页应用
• 理解前端工程化和性能优化
• 完成响应式网站、交互应用等多个项目
• 建立完整的GitHub作品集',
  '• 基本的编程概念理解
• 能够使用文本编辑器和浏览器
• 愿意投入3-6个月学习时间',
  '• 计算机相关专业学生准备实习/求职
• 转行进入前端开发领域的学习者
• 自学前端希望系统化提升的开发者',
  120,
  'published',
  1,
  1
);

-- 模板2: React进阶之路
INSERT INTO learning_map_templates (
  title,
  description,
  cover_image,
  goal_type,
  primary_domain,
  secondary_domains,
  difficulty_level,
  learning_objectives,
  prerequisites,
  target_audience,
  estimated_hours,
  status,
  is_featured,
  publish_order
) VALUES (
  'React进阶之路',
  '从React基础到高级特性，深入理解组件化思想、状态管理、性能优化，掌握现代React开发的最佳实践。',
  '/images/templates/react-advanced.jpg',
  'skill',
  'frontend',
  '["react", "javascript", "typescript"]',
  'L3-L5',
  '• 深入理解React核心原理和生命周期
• 掌握Hooks的使用和自定义Hooks开发
• 熟练使用状态管理方案（Redux/Zustand等）
• 理解性能优化和代码分割
• 掌握React生态工具链和最佳实践',
  '• 已掌握JavaScript ES6+语法
• 了解React基础概念
• 完成过至少1个React项目',
  '• 有React基础希望深入学习的开发者
• 希望提升React技能的前端工程师
• 准备React相关技术面试的求职者',
  80,
  'published',
  1,
  2
);

-- 模板3: 全栈开发完整路径
INSERT INTO learning_map_templates (
  title,
  description,
  cover_image,
  goal_type,
  primary_domain,
  secondary_domains,
  difficulty_level,
  learning_objectives,
  prerequisites,
  target_audience,
  estimated_hours,
  status,
  is_featured,
  publish_order
) VALUES (
  '全栈开发完整路径',
  '从前端到后端，从数据库到部署，完整掌握全栈开发技能栈，能够独立完成Web应用的设计、开发和上线。',
  '/images/templates/fullstack.jpg',
  'career',
  'fullstack',
  '["frontend", "backend", "database", "devops"]',
  'L2-L5',
  '• 掌握前端开发（HTML/CSS/JS/React）
• 掌握后端开发（Node.js/Express或其他框架）
• 理解数据库设计和SQL/NoSQL使用
• 了解RESTful API设计和开发
• 掌握Git版本控制和团队协作
• 理解云服务和应用部署',
  '• 基本的编程基础
• 愿意投入6-12个月学习时间
• 有较强的学习动力和自驱力',
  '• 计算机专业学生全面提升技能
• 希望转型全栈开发的程序员
• 创业者希望独立开发产品
• 自由职业者扩展技能范围',
  200,
  'published',
  1,
  3
);

-- 模板4: Python数据分析入门
INSERT INTO learning_map_templates (
  title,
  description,
  cover_image,
  goal_type,
  primary_domain,
  secondary_domains,
  difficulty_level,
  learning_objectives,
  prerequisites,
  target_audience,
  estimated_hours,
  status,
  is_featured,
  publish_order
) VALUES (
  'Python数据分析入门',
  '从Python基础到数据分析实战，学习使用Pandas、NumPy等工具进行数据处理、可视化和分析。',
  '/images/templates/python-data.jpg',
  'skill',
  'data',
  '["python", "ai"]',
  'L1-L3',
  '• 掌握Python编程基础语法
• 熟练使用Pandas进行数据处理
• 掌握数据可视化技巧（Matplotlib/Seaborn）
• 理解统计分析基础概念
• 完成真实数据集的分析项目',
  '• 基本的数学和统计概念
• 愿意学习编程
• 对数据分析感兴趣',
  '• 数据分析初学者
• 业务人员希望提升数据技能
• 学生准备数据分析相关工作
• 希望转型数据领域的职场人士',
  60,
  'published',
  0,
  4
);

-- 模板5: 游戏开发入门之旅
INSERT INTO learning_map_templates (
  title,
  description,
  cover_image,
  goal_type,
  primary_domain,
  secondary_domains,
  difficulty_level,
  learning_objectives,
  prerequisites,
  target_audience,
  estimated_hours,
  status,
  is_featured,
  publish_order
) VALUES (
  '游戏开发入门之旅',
  '从零开始学习游戏开发，使用Unity或Godot引擎，完成2D小游戏到3D场景的进阶学习。',
  '/images/templates/game-dev.jpg',
  'interest',
  'game',
  '["unity", "csharp"]',
  'L1-L3',
  '• 理解游戏开发基础概念和流程
• 掌握游戏引擎的基本使用
• 学习游戏物理、碰撞检测等核心机制
• 完成2-3个可玩的小游戏
• 理解游戏设计思维',
  '• 基本的编程逻辑理解
• 对游戏开发有兴趣和热情
• 愿意投入时间学习和实践',
  '• 游戏开发初学者和爱好者
• 希望从事游戏行业的学生
• 想要开发独立游戏的创作者',
  90,
  'published',
  0,
  5
);

-- 模板6: AI应用开发实战
INSERT INTO learning_map_templates (
  title,
  description,
  cover_image,
  goal_type,
  primary_domain,
  secondary_domains,
  difficulty_level,
  learning_objectives,
  prerequisites,
  target_audience,
  estimated_hours,
  status,
  is_featured,
  publish_order
) VALUES (
  'AI应用开发实战',
  '学习使用大语言模型API开发智能应用，从聊天机器人到AI助手，掌握AI应用开发的核心技能。',
  '/images/templates/ai-app.jpg',
  'skill',
  'ai',
  '["python", "api"]',
  'L2-L4',
  '• 理解大语言模型的基本原理和应用场景
• 掌握OpenAI/Claude等API的使用
• 学习Prompt Engineering技巧
• 开发AI聊天应用、文本分析工具等
• 理解AI应用的设计和优化',
  '• Python基础编程能力
• 基本的Web开发知识
• 对AI应用感兴趣',
  '• 希望学习AI应用开发的程序员
• 产品经理了解AI应用可能性
• 创业者开发AI产品
• 学生探索AI技术应用',
  70,
  'published',
  1,
  6
);

-- ============================================
-- 2. 关联标签（假设tags表中已有这些标签）
-- ============================================

-- 为模板1: 前端工程师求职路线 添加标签
-- 注意：实际执行时需要根据你的tags表中的实际ID进行调整
INSERT INTO template_tags (template_id, tag_id, relevance, is_primary)
SELECT 1, id, 1.0, (name IN ('React', '前端开发')) as is_primary
FROM tags
WHERE name IN ('React', 'JavaScript', 'HTML', 'CSS', '前端开发', 'Web开发')
ON DUPLICATE KEY UPDATE relevance = VALUES(relevance);

-- 为模板2: React进阶之路 添加标签
INSERT INTO template_tags (template_id, tag_id, relevance, is_primary)
SELECT 2, id, 1.0, (name = 'React') as is_primary
FROM tags
WHERE name IN ('React', 'JavaScript', 'TypeScript', 'Redux', 'Hooks')
ON DUPLICATE KEY UPDATE relevance = VALUES(relevance);

-- 为模板3: 全栈开发完整路径 添加标签
INSERT INTO template_tags (template_id, tag_id, relevance, is_primary)
SELECT 3, id, 1.0, (name IN ('全栈开发', 'Web开发')) as is_primary
FROM tags
WHERE name IN ('全栈开发', 'React', 'Node.js', 'Express', 'MySQL', 'MongoDB', 'Web开发', 'API设计')
ON DUPLICATE KEY UPDATE relevance = VALUES(relevance);

-- 为模板4: Python数据分析入门 添加标签
INSERT INTO template_tags (template_id, tag_id, relevance, is_primary)
SELECT 4, id, 1.0, (name IN ('Python', '数据分析')) as is_primary
FROM tags
WHERE name IN ('Python', '数据分析', 'Pandas', 'NumPy', '数据可视化')
ON DUPLICATE KEY UPDATE relevance = VALUES(relevance);

-- 为模板5: 游戏开发入门之旅 添加标签
INSERT INTO template_tags (template_id, tag_id, relevance, is_primary)
SELECT 5, id, 1.0, (name = '游戏开发') as is_primary
FROM tags
WHERE name IN ('游戏开发', 'Unity', 'C#', '3D建模')
ON DUPLICATE KEY UPDATE relevance = VALUES(relevance);

-- 为模板6: AI应用开发实战 添加标签
INSERT INTO template_tags (template_id, tag_id, relevance, is_primary)
SELECT 6, id, 1.0, (name IN ('AI', '人工智能')) as is_primary
FROM tags
WHERE name IN ('AI', '人工智能', 'Python', 'API开发', '机器学习', '大语言模型')
ON DUPLICATE KEY UPDATE relevance = VALUES(relevance);

-- ============================================
-- 3. 关联项目（需要根据实际的项目数据调整）
-- ============================================

-- 说明：以下SQL需要根据你的projects表中实际的项目ID进行调整
-- 这里提供模板，实际使用时需要替换project_id

-- 示例：为模板1添加项目（假设项目ID为1-12）
-- INSERT INTO template_projects (template_id, project_id, sequence_order, is_optional, learning_objectives, estimated_hours)
-- VALUES
-- (1, 1, 1, FALSE, '掌握HTML5语义化标签和CSS3基础样式', 8),
-- (1, 2, 2, FALSE, '理解响应式设计原理，完成响应式个人主页', 10),
-- (1, 3, 3, FALSE, '学习JavaScript DOM操作和事件处理', 12),
-- (1, 4, 4, FALSE, '使用原生JavaScript完成交互式Web应用', 15),
-- (1, 5, 5, FALSE, '初识React，理解组件化思想', 10),
-- (1, 6, 6, FALSE, '使用React开发Todo应用，掌握状态管理', 12),
-- (1, 7, 7, FALSE, 'React Hooks深入，开发天气查询应用', 10),
-- (1, 8, 8, FALSE, '学习React Router，开发多页面应用', 12),
-- (1, 9, 9, TRUE, '可选：学习Redux状态管理', 8),
-- (1, 10, 10, FALSE, '前端工程化：Webpack/Vite配置', 8),
-- (1, 11, 11, FALSE, '完成电商网站前端开发（综合项目）', 20),
-- (1, 12, 12, FALSE, '开发个人作品集网站并部署上线', 15);

-- ============================================
-- 验证数据
-- ============================================

-- 查询所有已发布的模板
SELECT
  id,
  title,
  goal_type,
  primary_domain,
  difficulty_level,
  project_count,
  estimated_hours,
  usage_count,
  is_featured
FROM learning_map_templates
WHERE status = 'published'
ORDER BY is_featured DESC, publish_order ASC;

-- 查询模板的标签
SELECT
  t.id,
  t.title,
  GROUP_CONCAT(tag.name ORDER BY tt.is_primary DESC SEPARATOR ', ') as tags
FROM learning_map_templates t
LEFT JOIN template_tags tt ON t.id = tt.template_id
LEFT JOIN tags tag ON tt.tag_id = tag.id
WHERE t.status = 'published'
GROUP BY t.id;

-- ============================================
-- 说明
-- ============================================
-- 1. 执行此文件将创建6个示例学习地图模板
-- 2. 标签关联会自动查找tags表中的匹配标签，如果标签不存在需要先创建
-- 3. 项目关联部分需要根据实际的projects表数据进行调整
-- 4. 可以通过更新is_featured和publish_order字段来调整展示顺序
-- 5. cover_image路径需要在实际部署时提供真实的图片资源
