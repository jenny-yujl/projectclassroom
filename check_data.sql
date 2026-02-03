-- 检查项目数量和状态
SELECT 
  COUNT(*) as total_projects,
  SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published_projects,
  SUM(CASE WHEN difficulty_level IS NOT NULL THEN 1 ELSE 0 END) as has_difficulty,
  SUM(CASE WHEN required_level IS NOT NULL THEN 1 ELSE 0 END) as has_required_level
FROM projects;

-- 检查项目标签
SELECT COUNT(DISTINCT project_id) as projects_with_tags FROM project_tags;

-- 检查用户兴趣
SELECT COUNT(*) as user_interests FROM user_interests;

-- 查看示例项目
SELECT id, title, status, difficulty_level, required_level FROM projects LIMIT 5;
