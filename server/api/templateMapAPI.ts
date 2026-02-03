import express from 'express';
import { getDB } from '../db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

const router = express.Router();

// ============================================
// 类型定义
// ============================================

interface TemplateTag {
  tag_id: number;
  tag_name: string;
  relevance: number;
  is_primary: boolean;
}

interface TemplateProject {
  project_id: number;
  project_title: string;
  sequence_order: number;
  is_optional: boolean;
  learning_objectives: string;
  estimated_hours: number;
}

interface UserInterest {
  tag_id: number;
  tag_name: string;
  interest_score: number;
}

interface UserAbilities {
  level: number;
  technical_proficiency: number;
  learning_velocity: number;
  problem_solving: number;
  project_complexity: number;
  consistency: number;
}

// ============================================
// 公开API - 获取地图模板
// ============================================

// 获取所有已发布的地图模板（支持筛选）
router.get('/learning-maps/templates', async (req, res) => {
  try {
    const { goal_type, domain, difficulty_level, is_featured } = req.query;
    const db = getDB();

    let sql = `
      SELECT
        t.id,
        t.title,
        t.description,
        t.cover_image,
        t.goal_type,
        t.primary_domain,
        t.difficulty_level,
        t.estimated_hours,
        t.is_featured,
        t.publish_order,
        t.created_at,
        GROUP_CONCAT(DISTINCT tag.name ORDER BY tt.is_primary DESC, tag.name SEPARATOR ',') as tags,
        COUNT(DISTINCT tp.project_id) as project_count
      FROM learning_map_templates t
      LEFT JOIN template_tags tt ON t.id = tt.template_id
      LEFT JOIN tags tag ON tt.tag_id = tag.id
      LEFT JOIN template_projects tp ON t.id = tp.template_id
      WHERE t.status = 'published'
    `;

    const params: any[] = [];

    // 添加筛选条件
    if (goal_type) {
      sql += ' AND t.goal_type = ?';
      params.push(goal_type);
    }
    if (domain) {
      sql += ' AND t.primary_domain = ?';
      params.push(domain);
    }
    if (difficulty_level) {
      sql += ' AND t.difficulty_level LIKE ?';
      params.push(`%${difficulty_level}%`);
    }
    if (is_featured !== undefined) {
      sql += ' AND t.is_featured = ?';
      params.push(is_featured === 'true' ? 1 : 0);
    }

    sql += ` GROUP BY t.id, t.title, t.description, t.cover_image, t.goal_type,
             t.primary_domain, t.difficulty_level, t.estimated_hours, t.is_featured,
             t.publish_order, t.created_at
             ORDER BY t.is_featured DESC, t.publish_order ASC, t.created_at DESC`;

    const [templates] = await db.query(sql, params);

    res.json({
      success: true,
      data: templates,
      count: (templates as any[]).length
    });
  } catch (error) {
    console.error('Error fetching templates:', error);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

// 获取单个地图模板的详细信息
router.get('/learning-maps/templates/:templateId', async (req, res) => {
  try {
    const { templateId } = req.params;
    const db = getDB();

    // 获取模板基本信息
    const [templates] = await db.query(`
      SELECT
        id,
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
        is_featured,
        created_at,
        updated_at
      FROM learning_map_templates
      WHERE id = ? AND status = 'published'
    `, [templateId]);

    if ((templates as any[]).length === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }

    const template = (templates as any[])[0];

    // 获取关联的项目列表
    const [projects] = await db.query(`
      SELECT
        tp.project_id,
        p.title as project_title,
        p.description as project_description,
        p.level as difficulty_level,
        tp.sequence_order,
        tp.is_optional,
        tp.learning_objectives,
        tp.estimated_hours
      FROM template_projects tp
      JOIN projects p ON tp.project_id = p.id
      WHERE tp.template_id = ?
      ORDER BY tp.sequence_order ASC
    `, [templateId]);

    // 获取关联的标签
    const [tags] = await db.query(`
      SELECT
        tt.tag_id,
        t.name as tag_name,
        t.category as tag_category,
        tt.relevance,
        tt.is_primary
      FROM template_tags tt
      JOIN tags t ON tt.tag_id = t.id
      WHERE tt.template_id = ?
      ORDER BY tt.is_primary DESC, tt.relevance DESC
    `, [templateId]);

    // 获取项目数量
    const projectCount = (projects as any[]).length;

    res.json({
      success: true,
      data: {
        ...template,
        project_count: projectCount,
        projects: projects,
        tags: tags
      }
    });
  } catch (error) {
    console.error('Error fetching template details:', error);
    res.status(500).json({ error: 'Failed to fetch template details' });
  }
});

// ============================================
// 个性化推荐API
// ============================================

// 为用户推荐地图模板
router.get('/users/:userId/learning-maps/recommended-templates', async (req, res) => {
  try {
    const { userId } = req.params;
    const limit = parseInt(req.query.limit as string) || 9;
    const db = getDB();

    console.log(`[推荐] 为用户 ${userId} 推荐地图模板...`);

    // 获取用户兴趣和能力
    const userInterests = await getUserTopInterests(parseInt(userId));
    const userAbilities = await getUserAbilities(parseInt(userId));

    // 获取所有已发布的模板
    const [templates] = await db.query(`
      SELECT
        t.id,
        t.title,
        t.description,
        t.cover_image,
        t.goal_type,
        t.primary_domain,
        t.difficulty_level,
        t.estimated_hours,
        t.is_featured,
        t.publish_order
      FROM learning_map_templates t
      WHERE t.status = 'published'
    `);

    if ((templates as any[]).length === 0) {
      return res.json({ success: true, data: [], count: 0 });
    }

    // 为每个模板获取标签、项目数量并计算推荐分数
    const scoredTemplates = await Promise.all(
      (templates as any[]).map(async (template: any) => {
        const [tags] = await db.query(`
          SELECT tt.tag_id, tt.relevance, tt.is_primary
          FROM template_tags tt
          WHERE tt.template_id = ?
        `, [template.id]);

        // 获取项目数量
        const [projectCount] = await db.query(`
          SELECT COUNT(*) as count
          FROM template_projects
          WHERE template_id = ?
        `, [template.id]);

        const score = calculateRecommendationScore(
          template,
          tags as TemplateTag[],
          userInterests,
          userAbilities
        );

        return {
          ...template,
          project_count: (projectCount as any[])[0].count,
          score
        };
      })
    );

    // 排序并返回Top N
    const recommended = scoredTemplates
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    // 为推荐结果添加标签信息
    const enrichedRecommendations = await Promise.all(
      recommended.map(async (template) => {
        const [tags] = await db.query(`
          SELECT t.name
          FROM template_tags tt
          JOIN tags t ON tt.tag_id = t.id
          WHERE tt.template_id = ?
          ORDER BY tt.is_primary DESC, tt.relevance DESC
          LIMIT 5
        `, [template.id]);

        return {
          ...template,
          tags: (tags as any[]).map(t => t.name).join(',')
        };
      })
    );

    console.log(`[推荐] 成功推荐 ${enrichedRecommendations.length} 个模板`);

    res.json({
      success: true,
      data: enrichedRecommendations,
      count: enrichedRecommendations.length
    });
  } catch (error) {
    console.error('Error recommending templates:', error);
    res.status(500).json({ error: 'Failed to recommend templates' });
  }
});

// ============================================
// 使用模板创建学习地图
// ============================================

// 用户使用模板创建个人学习地图
router.post('/users/:userId/learning-maps/use-template', async (req, res) => {
  try {
    const { userId } = req.params;
    const { templateId } = req.body;
    const db = getDB();

    console.log(`[使用模板] 用户 ${userId} 使用模板 ${templateId}`);

    // 检查模板是否存在且已发布
    const [templates] = await db.query(`
      SELECT id, title FROM learning_map_templates
      WHERE id = ? AND status = 'published'
    `, [templateId]);

    if ((templates as any[]).length === 0) {
      return res.status(404).json({ error: 'Template not found or not published' });
    }

    // 检查用户是否已有活跃的学习地图
    const [existingMaps] = await db.query(`
      SELECT id FROM learning_maps WHERE user_id = ?
    `, [userId]);

    let mapId: number;

    if ((existingMaps as any[]).length > 0) {
      // 用户已有地图，删除旧的节点并使用新模板
      mapId = (existingMaps as any[])[0].id;
      console.log(`[使用模板] 用户已有地图 ${mapId}，删除旧节点...`);

      await db.execute(`
        DELETE FROM learning_map_nodes WHERE map_id = ?
      `, [mapId]);

      await db.execute(`
        UPDATE learning_maps
        SET updated_at = NOW()
        WHERE id = ?
      `, [mapId]);
    } else {
      // 创建新的学习地图
      console.log(`[使用模板] 创建新地图...`);
      const [result] = await db.execute(`
        INSERT INTO learning_maps (user_id, created_at, updated_at)
        VALUES (?, NOW(), NOW())
      `, [userId]);

      mapId = (result as ResultSetHeader).insertId;
    }

    // 获取模板的项目列表
    const [templateProjects] = await db.query(`
      SELECT project_id, sequence_order, is_optional, learning_objectives
      FROM template_projects
      WHERE template_id = ?
      ORDER BY sequence_order ASC
    `, [templateId]);

    if ((templateProjects as any[]).length === 0) {
      return res.status(400).json({ error: 'Template has no projects' });
    }

    // 创建学习地图节点
    for (let i = 0; i < (templateProjects as any[]).length; i++) {
      const project = (templateProjects as any[])[i];
      const status = i === 0 ? 'current' : 'locked';

      await db.execute(`
        INSERT INTO learning_map_nodes
          (map_id, project_id, sequence_order, status, created_at)
        VALUES (?, ?, ?, ?, NOW())
      `, [mapId, project.project_id, project.sequence_order, status]);
    }

    // 记录用户使用模板
    await db.execute(`
      INSERT INTO user_template_usage
        (user_id, template_id, map_id, started_at)
      VALUES (?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        map_id = VALUES(map_id),
        started_at = NOW(),
        completed_at = NULL,
        completion_rate = 0
    `, [userId, templateId, mapId]);

    console.log(`[使用模板] 成功创建学习地图 ${mapId}，共 ${(templateProjects as any[]).length} 个项目`);

    res.json({
      success: true,
      mapId,
      projectCount: (templateProjects as any[]).length
    });
  } catch (error) {
    console.error('Error using template:', error);
    res.status(500).json({ error: 'Failed to use template' });
  }
});

// ============================================
// 辅助函数
// ============================================

// 获取用户的Top兴趣标签
async function getUserTopInterests(userId: number, limit: number = 15): Promise<UserInterest[]> {
  const db = getDB();

  try {
    const [interests] = await db.query(`
      SELECT ui.tag_id, t.name as tag_name, ui.interest_score
      FROM user_interests ui
      JOIN tags t ON ui.tag_id = t.id
      WHERE ui.user_id = ?
      ORDER BY ui.interest_score DESC
      LIMIT ?
    `, [userId, limit]);

    return interests as UserInterest[];
  } catch (error) {
    console.error('Error fetching user interests:', error);
    return [];
  }
}

// 获取用户能力数据
async function getUserAbilities(userId: number): Promise<UserAbilities> {
  const db = getDB();

  try {
    const [abilities] = await db.query(`
      SELECT
        level,
        technical_proficiency,
        learning_velocity,
        problem_solving,
        project_complexity,
        consistency
      FROM user_abilities
      WHERE user_id = ?
    `, [userId]);

    if ((abilities as any[]).length === 0) {
      // 返回默认值
      return {
        level: 1,
        technical_proficiency: 50,
        learning_velocity: 50,
        problem_solving: 50,
        project_complexity: 50,
        consistency: 50
      };
    }

    return (abilities as any[])[0] as UserAbilities;
  } catch (error) {
    console.error('Error fetching user abilities:', error);
    return {
      level: 1,
      technical_proficiency: 50,
      learning_velocity: 50,
      problem_solving: 50,
      project_complexity: 50,
      consistency: 50
    };
  }
}

// 计算推荐分数
function calculateRecommendationScore(
  template: any,
  templateTags: TemplateTag[],
  userInterests: UserInterest[],
  userAbilities: UserAbilities
): number {
  // 1. 兴趣匹配分（0-100）
  const interestScore = calculateInterestMatch(userInterests, templateTags);

  // 2. 难度适配分（0-100）
  const difficultyScore = calculateDifficultyMatch(userAbilities.level, template.difficulty_level);

  // 3. 精选加权
  const featuredBonus = template.is_featured ? 20 : 0;

  // 4. 综合评分（移除热度分，因为暂时没有使用统计）
  const finalScore =
    interestScore * 0.6 +      // 兴趣匹配 60%
    difficultyScore * 0.4 +    // 难度匹配 40%
    featuredBonus;             // 精选加分

  return finalScore;
}

// 计算热度分数（暂时不使用，为未来扩展保留）
function calculatePopularity(usageCount: number = 0, completionCount: number = 0): number {
  // 完成率
  const completionRate = usageCount > 0 ? (completionCount / usageCount) * 100 : 0;

  // 使用量得分（对数增长，避免过度偏向热门）
  const usageScore = Math.min(50, Math.log10(usageCount + 1) * 20);

  // 完成率得分
  const completionScore = completionRate * 0.5;

  return usageScore + completionScore;
}

// 计算兴趣匹配度
function calculateInterestMatch(userInterests: UserInterest[], templateTags: TemplateTag[]): number {
  if (userInterests.length === 0) {
    return 50; // 新用户默认分
  }

  if (templateTags.length === 0) {
    return 30; // 模板没有标签，给较低分
  }

  let matchScore = 0;
  let totalWeight = 0;

  templateTags.forEach(templateTag => {
    const userInterest = userInterests.find(ui => ui.tag_id === templateTag.tag_id);

    if (userInterest) {
      // 主标签权重加倍
      const weight = templateTag.is_primary ? 2 : 1;
      matchScore += userInterest.interest_score * weight * templateTag.relevance;
      totalWeight += weight;
    }
  });

  return totalWeight > 0 ? Math.min(100, matchScore / totalWeight) : 30;
}

// 计算难度适配度
function calculateDifficultyMatch(userLevel: number, templateDifficulty: string): number {
  if (!templateDifficulty) {
    return 50; // 没有难度信息，给中等分
  }

  // 解析难度范围，如 "L2-L4" 或 "L3"
  const levels = templateDifficulty.match(/L(\d+)/g);
  if (!levels || levels.length === 0) {
    return 50;
  }

  const parsedLevels = levels.map(l => parseInt(l.substring(1)));
  const minLevel = Math.min(...parsedLevels);
  const maxLevel = Math.max(...parsedLevels);

  if (userLevel >= minLevel && userLevel <= maxLevel) {
    return 100; // 完全适配
  } else if (userLevel === minLevel - 1 || userLevel === maxLevel + 1) {
    return 70; // 接近适配
  } else if (userLevel < minLevel) {
    // 太难了
    const gap = minLevel - userLevel;
    return Math.max(0, 50 - gap * 15);
  } else {
    // 太简单了
    const gap = userLevel - maxLevel;
    return Math.max(0, 50 - gap * 10);
  }
}

// ============================================
// 管理员API - 地图模板管理
// ============================================

// 简单的管理员权限检查（实际项目中应该有完整的权限系统）
function isAdmin(req: any): boolean {
  // TODO: 实现真正的管理员权限检查
  // 这里简单示例，实际应该检查用户角色或权限
  const adminHeader = req.headers['x-admin-key'];
  console.log('[权限检查] X-Admin-Key:', adminHeader);
  console.log('[权限检查] 环境变量 ADMIN_KEY:', process.env.ADMIN_KEY);
  const isValid = adminHeader === process.env.ADMIN_KEY || adminHeader === 'admin-secret-key';
  console.log('[权限检查] 验证结果:', isValid);
  return isValid;
}

// 创建地图模板
router.post('/admin/learning-maps/templates', async (req, res) => {
  try {
    console.log('[管理员] 收到创建模板请求');
    console.log('[管理员] 请求体:', JSON.stringify(req.body, null, 2));
    console.log('[管理员] 请求头 X-Admin-Key:', req.headers['x-admin-key']);

    if (!isAdmin(req)) {
      console.error('[管理员] 权限验证失败');
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    const {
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
      status = 'draft',
      is_featured = false,
      publish_order = 0
    } = req.body;

    console.log('[管理员] 解析后的字段:', { title, goal_type, primary_domain, status });

    if (!title || !goal_type || !primary_domain) {
      console.error('[管理员] 缺少必填字段');
      return res.status(400).json({ error: 'Missing required fields: title, goal_type, primary_domain' });
    }

    const db = getDB();
    console.log('[管理员] 开始执行数据库插入...');

    const [result] = await db.execute(`
      INSERT INTO learning_map_templates (
        title, description, cover_image, goal_type, primary_domain, secondary_domains,
        difficulty_level, learning_objectives, prerequisites, target_audience,
        estimated_hours, status, is_featured, publish_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `, [
      title,
      description || null,
      cover_image || null,
      goal_type,
      primary_domain,
      secondary_domains ? JSON.stringify(secondary_domains) : null,
      difficulty_level || null,
      learning_objectives || null,
      prerequisites || null,
      target_audience || null,
      estimated_hours || null,
      status,
      is_featured ? 1 : 0,
      publish_order || 0
    ]);

    const templateId = (result as ResultSetHeader).insertId;
    console.log('[管理员] 数据库插入成功，模板ID:', templateId);

    // 获取创建的模板
    const [templates] = await db.query(
      'SELECT * FROM learning_map_templates WHERE id = ?',
      [templateId]
    );

    console.log(`[管理员] 创建地图模板成功: ${templateId} - ${title}`);

    res.json({
      success: true,
      data: (templates as any[])[0]
    });
  } catch (error: any) {
    console.error('[管理员] 创建模板失败:', error);
    console.error('[管理员] 错误堆栈:', error.stack);
    res.status(500).json({
      error: 'Failed to create template',
      details: error.message,
      code: error.code
    });
  }
});

// 更新地图模板
router.put('/admin/learning-maps/templates/:templateId', async (req, res) => {
  try {
    console.log('[管理员] 收到更新模板请求');
    console.log('[管理员] 模板ID:', req.params.templateId);
    console.log('[管理员] 更新数据:', JSON.stringify(req.body, null, 2));

    if (!isAdmin(req)) {
      console.error('[管理员] 权限验证失败');
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    const { templateId } = req.params;
    const updateData = req.body;
    const db = getDB();

    // 检查模板是否存在
    const [existing] = await db.query(
      'SELECT id FROM learning_map_templates WHERE id = ?',
      [templateId]
    );

    if ((existing as any[]).length === 0) {
      console.error('[管理员] 模板不存在:', templateId);
      return res.status(404).json({ error: 'Template not found' });
    }

    console.log('[管理员] 模板存在，开始构建更新字段');

    // 构建更新字段
    const allowedFields = [
      'title', 'description', 'cover_image', 'goal_type', 'primary_domain',
      'secondary_domains', 'difficulty_level', 'learning_objectives',
      'prerequisites', 'target_audience', 'estimated_hours', 'status',
      'is_featured', 'publish_order'
    ];

    const updates: string[] = [];
    const values: any[] = [];

    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        updates.push(`${field} = ?`);
        if (field === 'secondary_domains' && typeof updateData[field] === 'object') {
          values.push(JSON.stringify(updateData[field]));
        } else if (field === 'is_featured' && typeof updateData[field] === 'boolean') {
          values.push(updateData[field] ? 1 : 0);
        } else {
          values.push(updateData[field]);
        }
      }
    });

    if (updates.length === 0) {
      console.error('[管理员] 没有有效的更新字段');
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    console.log('[管理员] 更新字段:', updates);
    console.log('[管理员] 更新值:', values);

    updates.push('updated_at = NOW()');
    values.push(templateId);

    const sql = `UPDATE learning_map_templates SET ${updates.join(', ')} WHERE id = ?`;
    console.log('[管理员] 执行SQL:', sql);

    await db.execute(sql, values);

    console.log('[管理员] 数据库更新成功');

    // 获取更新后的模板
    const [templates] = await db.query(
      'SELECT * FROM learning_map_templates WHERE id = ?',
      [templateId]
    );

    console.log(`[管理员] 更新地图模板成功: ${templateId}`);

    res.json({
      success: true,
      data: (templates as any[])[0]
    });
  } catch (error: any) {
    console.error('[管理员] 更新模板失败:', error);
    console.error('[管理员] 错误堆栈:', error.stack);
    res.status(500).json({
      error: 'Failed to update template',
      details: error.message,
      code: error.code
    });
  }
});

// 删除地图模板
router.delete('/admin/learning-maps/templates/:templateId', async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    const { templateId } = req.params;
    const db = getDB();

    // 检查模板是否存在
    const [existing] = await db.query(
      'SELECT id, title FROM learning_map_templates WHERE id = ?',
      [templateId]
    );

    if ((existing as any[]).length === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }

    const templateTitle = (existing as any[])[0].title;

    // 删除模板（级联删除会自动删除关联的template_projects和template_tags）
    await db.execute('DELETE FROM learning_map_templates WHERE id = ?', [templateId]);

    console.log(`[管理员] 删除地图模板成功: ${templateId} - ${templateTitle}`);

    res.json({
      success: true,
      message: `Template "${templateTitle}" deleted successfully`
    });
  } catch (error) {
    console.error('Error deleting template:', error);
    res.status(500).json({ error: 'Failed to delete template' });
  }
});

// 为模板添加项目
router.post('/admin/learning-maps/templates/:templateId/projects', async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    const { templateId } = req.params;
    const { project_id, sequence_order, is_optional = false, learning_objectives, estimated_hours } = req.body;

    if (!project_id || sequence_order === undefined) {
      return res.status(400).json({ error: 'Missing required fields: project_id, sequence_order' });
    }

    const db = getDB();

    // 检查模板和项目是否存在
    const [templates] = await db.query(
      'SELECT id FROM learning_map_templates WHERE id = ?',
      [templateId]
    );
    const [projects] = await db.query(
      'SELECT id FROM projects WHERE id = ?',
      [project_id]
    );

    if ((templates as any[]).length === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }
    if ((projects as any[]).length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // 添加项目到模板
    await db.execute(`
      INSERT INTO template_projects (
        template_id, project_id, sequence_order, is_optional, learning_objectives, estimated_hours
      ) VALUES (?, ?, ?, ?, ?, ?)
    `, [templateId, project_id, sequence_order, is_optional, learning_objectives, estimated_hours]);

    console.log(`[管理员] 为模板 ${templateId} 添加项目 ${project_id}`);

    res.json({
      success: true,
      message: 'Project added to template successfully'
    });
  } catch (error: any) {
    console.error('Error adding project to template:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Project already exists in this template' });
    }
    res.status(500).json({ error: 'Failed to add project to template' });
  }
});

// 从模板删除项目
router.delete('/admin/learning-maps/templates/:templateId/projects/:projectId', async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    const { templateId, projectId } = req.params;
    const db = getDB();

    const [result] = await db.execute(
      'DELETE FROM template_projects WHERE template_id = ? AND project_id = ?',
      [templateId, projectId]
    );

    if ((result as ResultSetHeader).affectedRows === 0) {
      return res.status(404).json({ error: 'Project not found in template' });
    }

    console.log(`[管理员] 从模板 ${templateId} 删除项目 ${projectId}`);

    res.json({
      success: true,
      message: 'Project removed from template successfully'
    });
  } catch (error) {
    console.error('Error removing project from template:', error);
    res.status(500).json({ error: 'Failed to remove project from template' });
  }
});

// 为模板添加标签
router.post('/admin/learning-maps/templates/:templateId/tags', async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    const { templateId } = req.params;
    const { tag_id, relevance = 1.0, is_primary = false } = req.body;

    if (!tag_id) {
      return res.status(400).json({ error: 'Missing required field: tag_id' });
    }

    const db = getDB();

    // 检查模板和标签是否存在
    const [templates] = await db.query(
      'SELECT id FROM learning_map_templates WHERE id = ?',
      [templateId]
    );
    const [tags] = await db.query(
      'SELECT id FROM tags WHERE id = ?',
      [tag_id]
    );

    if ((templates as any[]).length === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }
    if ((tags as any[]).length === 0) {
      return res.status(404).json({ error: 'Tag not found' });
    }

    // 添加标签到模板
    await db.execute(`
      INSERT INTO template_tags (template_id, tag_id, relevance, is_primary)
      VALUES (?, ?, ?, ?)
    `, [templateId, tag_id, relevance, is_primary]);

    console.log(`[管理员] 为模板 ${templateId} 添加标签 ${tag_id}`);

    res.json({
      success: true,
      message: 'Tag added to template successfully'
    });
  } catch (error: any) {
    console.error('Error adding tag to template:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Tag already exists in this template' });
    }
    res.status(500).json({ error: 'Failed to add tag to template' });
  }
});

// 从模板删除标签
router.delete('/admin/learning-maps/templates/:templateId/tags/:tagId', async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    const { templateId, tagId } = req.params;
    const db = getDB();

    const [result] = await db.execute(
      'DELETE FROM template_tags WHERE template_id = ? AND tag_id = ?',
      [templateId, tagId]
    );

    if ((result as ResultSetHeader).affectedRows === 0) {
      return res.status(404).json({ error: 'Tag not found in template' });
    }

    console.log(`[管理员] 从模板 ${templateId} 删除标签 ${tagId}`);

    res.json({
      success: true,
      message: 'Tag removed from template successfully'
    });
  } catch (error) {
    console.error('Error removing tag from template:', error);
    res.status(500).json({ error: 'Failed to remove tag from template' });
  }
});

// 获取所有模板（包括草稿，管理员专用）
router.get('/admin/learning-maps/templates', async (req, res) => {
  try {
    console.log('[管理员API] 收到获取所有模板请求');

    if (!isAdmin(req)) {
      console.log('[管理员API] 权限验证失败');
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    console.log('[管理员API] 权限验证通过');
    const { status } = req.query;
    const db = getDB();

    // First get all templates
    let sql = `SELECT * FROM learning_map_templates`;
    const params: any[] = [];

    if (status) {
      sql += ' WHERE status = ?';
      params.push(status);
    }

    sql += ' ORDER BY updated_at DESC';

    console.log('[管理员API] 执行SQL查询:', sql);
    const [templates] = await db.query(sql, params);
    console.log('[管理员API] 查询到模板数量:', (templates as any[]).length);

    // Then get tags for each template
    const templatesWithTags = await Promise.all(
      (templates as any[]).map(async (template: any) => {
        const [tags] = await db.query(`
          SELECT tag.name
          FROM template_tags tt
          LEFT JOIN tags tag ON tt.tag_id = tag.id
          WHERE tt.template_id = ?
          ORDER BY tt.is_primary DESC, tag.name
        `, [template.id]);

        const tagNames = (tags as any[]).map((t: any) => t.name).join(',');

        // Get project count
        const [projectCount] = await db.query(
          'SELECT COUNT(*) as count FROM template_projects WHERE template_id = ?',
          [template.id]
        );

        return {
          ...template,
          tags: tagNames,
          project_count: (projectCount as any[])[0]?.count || 0
        };
      })
    );

    console.log('[管理员API] 返回数据成功');
    res.json({
      success: true,
      data: templatesWithTags,
      count: templatesWithTags.length
    });
  } catch (error: any) {
    console.error('[管理员API] 获取模板失败:', error);
    console.error('[管理员API] 错误堆栈:', error.stack);
    res.status(500).json({
      error: 'Failed to fetch templates',
      message: error.message,
      details: error.stack
    });
  }
});

// 批量添加项目到模板
router.post('/admin/learning-maps/templates/:templateId/projects/batch', async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    const { templateId } = req.params;
    const { projects } = req.body; // Array of {project_id, sequence_order, is_optional, learning_objectives, estimated_hours}

    if (!Array.isArray(projects) || projects.length === 0) {
      return res.status(400).json({ error: 'Invalid projects array' });
    }

    const db = getDB();

    // 检查模板是否存在
    const [templates] = await db.query(
      'SELECT id FROM learning_map_templates WHERE id = ?',
      [templateId]
    );

    if ((templates as any[]).length === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }

    // 批量插入项目
    for (const project of projects) {
      const { project_id, sequence_order, is_optional = false, learning_objectives, estimated_hours } = project;

      if (!project_id || sequence_order === undefined) {
        continue; // 跳过无效的项目
      }

      try {
        await db.execute(`
          INSERT INTO template_projects (
            template_id, project_id, sequence_order, is_optional, learning_objectives, estimated_hours
          ) VALUES (?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            sequence_order = VALUES(sequence_order),
            is_optional = VALUES(is_optional),
            learning_objectives = VALUES(learning_objectives),
            estimated_hours = VALUES(estimated_hours)
        `, [templateId, project_id, sequence_order, is_optional, learning_objectives, estimated_hours]);
      } catch (error) {
        console.error(`Failed to add project ${project_id}:`, error);
      }
    }

    console.log(`[管理员] 批量添加 ${projects.length} 个项目到模板 ${templateId}`);

    res.json({
      success: true,
      message: `${projects.length} projects processed successfully`
    });
  } catch (error) {
    console.error('Error batch adding projects:', error);
    res.status(500).json({ error: 'Failed to batch add projects' });
  }
});

// 批量添加标签到模板
router.post('/admin/learning-maps/templates/:templateId/tags/batch', async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }

    const { templateId } = req.params;
    const { tags } = req.body; // Array of {tag_id, relevance, is_primary}

    if (!Array.isArray(tags) || tags.length === 0) {
      return res.status(400).json({ error: 'Invalid tags array' });
    }

    const db = getDB();

    // 检查模板是否存在
    const [templates] = await db.query(
      'SELECT id FROM learning_map_templates WHERE id = ?',
      [templateId]
    );

    if ((templates as any[]).length === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }

    // 批量插入标签
    for (const tag of tags) {
      const { tag_id, relevance = 1.0, is_primary = false } = tag;

      if (!tag_id) {
        continue; // 跳过无效的标签
      }

      try {
        await db.execute(`
          INSERT INTO template_tags (template_id, tag_id, relevance, is_primary)
          VALUES (?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            relevance = VALUES(relevance),
            is_primary = VALUES(is_primary)
        `, [templateId, tag_id, relevance, is_primary]);
      } catch (error) {
        console.error(`Failed to add tag ${tag_id}:`, error);
      }
    }

    console.log(`[管理员] 批量添加 ${tags.length} 个标签到模板 ${templateId}`);

    res.json({
      success: true,
      message: `${tags.length} tags processed successfully`
    });
  } catch (error) {
    console.error('Error batch adding tags:', error);
    res.status(500).json({ error: 'Failed to batch add tags' });
  }
});

export default router;
