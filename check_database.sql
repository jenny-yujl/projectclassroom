-- 快速检查脚本 - 验证学习地图模板功能所需的数据库表和数据

-- 检查所有必需的表是否存在
SELECT 'Checking tables...' as status;

SELECT
    table_name,
    CASE
        WHEN table_name IN (
            'tags',
            'projects',
            'learning_map_templates',
            'template_projects',
            'template_tags',
            'user_template_usage'
        ) THEN '✓ 存在'
        ELSE '✗ 缺失'
    END as status
FROM information_schema.tables
WHERE table_schema = DATABASE()
AND table_name IN (
    'tags',
    'projects',
    'learning_map_templates',
    'template_projects',
    'template_tags',
    'user_template_usage'
);

-- 检查tags表数据
SELECT 'Checking tags data...' as status;
SELECT COUNT(*) as tag_count, 'tags表记录数' as description FROM tags;
SELECT * FROM tags LIMIT 5;

-- 检查projects表数据
SELECT 'Checking projects data...' as status;
SELECT COUNT(*) as project_count, 'projects表记录数' as description FROM projects;
SELECT id, title, level, status FROM projects LIMIT 5;

-- 检查learning_map_templates表数据
SELECT 'Checking templates data...' as status;
SELECT COUNT(*) as template_count, 'learning_map_templates表记录数' as description FROM learning_map_templates;
SELECT id, title, goal_type, status FROM learning_map_templates LIMIT 5;

-- 如果tags表为空，显示初始化提示
SELECT
    CASE
        WHEN (SELECT COUNT(*) FROM tags) = 0
        THEN '⚠️ 警告：tags表为空！请运行 database_learning_map.sql 初始化标签数据'
        ELSE '✓ tags表有数据'
    END as tags_status;

-- 如果templates表为空，显示初始化提示
SELECT
    CASE
        WHEN (SELECT COUNT(*) FROM learning_map_templates) = 0
        THEN '⚠️ 提示：learning_map_templates表为空！可运行 database_template_sample_data.sql 添加示例数据'
        ELSE '✓ learning_map_templates表有数据'
    END as templates_status;
