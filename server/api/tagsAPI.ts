import express from 'express';
import { getDB } from '../db';

const router = express.Router();

// ============================================
// 标签相关API
// ============================================

// 获取所有标签（可按分类筛选）
router.get('/tags', async (req, res) => {
  try {
    const { category } = req.query;
    const db = getDB();

    let query = 'SELECT * FROM tags';
    const params: any[] = [];

    if (category) {
      query += ' WHERE category = ?';
      params.push(category);
    }

    query += ' ORDER BY category, popularity DESC, name';

    const [tags] = await db.query(query, params);
    res.json(tags);
  } catch (error) {
    console.error('Error fetching tags:', error);
    res.status(500).json({ error: 'Failed to fetch tags' });
  }
});

// 获取单个标签详情
router.get('/tags/:tagId', async (req, res) => {
  try {
    const { tagId } = req.params;
    const db = getDB();

    const [tags] = await db.query(
      'SELECT * FROM tags WHERE id = ?',
      [tagId]
    );

    if ((tags as any[]).length === 0) {
      return res.status(404).json({ error: 'Tag not found' });
    }

    res.json((tags as any[])[0]);
  } catch (error) {
    console.error('Error fetching tag:', error);
    res.status(500).json({ error: 'Failed to fetch tag' });
  }
});

// ============================================
// 用户兴趣标签API
// ============================================

// 获取用户兴趣列表
router.get('/users/:userId/interests', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();

    const [interests] = await db.query(`
      SELECT
        ui.*,
        t.name as tag_name,
        t.category,
        t.color,
        t.icon
      FROM user_interests ui
      JOIN tags t ON ui.tag_id = t.id
      WHERE ui.user_id = ?
      ORDER BY ui.interest_score DESC
    `, [userId]);

    res.json(interests);
  } catch (error) {
    console.error('Error fetching user interests:', error);
    res.status(500).json({ error: 'Failed to fetch user interests' });
  }
});

// 初始化用户兴趣（新用户首次设置）
router.post('/users/:userId/interests', async (req, res) => {
  try {
    const { userId } = req.params;
    const userIdNum = parseInt(userId);
    const { tagIds } = req.body;
    const db = getDB();

    if (!Array.isArray(tagIds) || tagIds.length === 0) {
      return res.status(400).json({ error: 'tagIds must be a non-empty array' });
    }

    // 批量插入用户兴趣
    for (const tagId of tagIds) {
      await db.execute(`
        INSERT INTO user_interests
          (user_id, tag_id, interest_score, source_type, explicit_weight, last_interaction_date)
        VALUES (?, ?, 80.0, 'explicit', 80.0, CURDATE())
        ON DUPLICATE KEY UPDATE
          interest_score = 80.0,
          explicit_weight = 80.0,
          last_interaction_date = CURDATE()
      `, [userId, tagId]);
    }

    // 基于选择的标签，自动添加相关标签
    await inferRelatedInterests(userIdNum, tagIds);

    // 返回更新后的兴趣列表
    const [interests] = await db.query(`
      SELECT
        ui.*,
        t.name as tag_name,
        t.category,
        t.color
      FROM user_interests ui
      JOIN tags t ON ui.tag_id = t.id
      WHERE ui.user_id = ?
      ORDER BY ui.interest_score DESC
    `, [userId]);

    res.json({ success: true, interests });
  } catch (error) {
    console.error('Error initializing user interests:', error);
    res.status(500).json({ error: 'Failed to initialize user interests' });
  }
});

// 推断相关兴趣标签
async function inferRelatedInterests(userId: number, baseTagIds: number[]) {
  const db = getDB();

  try {
    const [relatedTags] = await db.query(`
      SELECT DISTINCT
        tr.tag_id_2 as tag_id,
        AVG(tr.strength) * 30 as inferred_score
      FROM tag_relations tr
      WHERE tr.tag_id_1 IN (?)
        AND tr.relation_type IN ('related', 'advanced')
        AND tr.tag_id_2 NOT IN (
          SELECT tag_id FROM user_interests WHERE user_id = ?
        )
      GROUP BY tr.tag_id_2
      HAVING inferred_score > 15
    `, [baseTagIds, userId]);

    for (const tag of relatedTags as any[]) {
      await db.execute(`
        INSERT INTO user_interests
          (user_id, tag_id, interest_score, source_type, implicit_weight, last_interaction_date)
        VALUES (?, ?, ?, 'implicit', ?, CURDATE())
        ON DUPLICATE KEY UPDATE
          interest_score = VALUES(interest_score),
          implicit_weight = VALUES(implicit_weight)
      `, [userId, tag.tag_id, tag.inferred_score, tag.inferred_score]);
    }
  } catch (error) {
    console.error('Error inferring related interests:', error);
  }
}

// 更新用户兴趣权重
router.put('/users/:userId/interests/:tagId', async (req, res) => {
  try {
    const { userId, tagId } = req.params;
    const { explicitWeight } = req.body;
    const db = getDB();

    if (explicitWeight === undefined || explicitWeight < 0 || explicitWeight > 100) {
      return res.status(400).json({ error: 'explicitWeight must be between 0 and 100' });
    }

    await db.execute(`
      UPDATE user_interests
      SET
        explicit_weight = ?,
        interest_score = (explicit_weight * 0.4 + implicit_weight * 0.6),
        last_interaction_date = CURDATE()
      WHERE user_id = ? AND tag_id = ?
    `, [explicitWeight, userId, tagId]);

    res.json({ success: true });
  } catch (error) {
    console.error('Error updating user interest:', error);
    res.status(500).json({ error: 'Failed to update user interest' });
  }
});

// 删除用户兴趣
router.delete('/users/:userId/interests/:tagId', async (req, res) => {
  try {
    const { userId, tagId } = req.params;
    const db = getDB();

    await db.execute(
      'DELETE FROM user_interests WHERE user_id = ? AND tag_id = ?',
      [userId, tagId]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting user interest:', error);
    res.status(500).json({ error: 'Failed to delete user interest' });
  }
});

// 获取用户Top N兴趣标签
router.get('/users/:userId/top-interests', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 15 } = req.query;
    const db = getDB();

    const [interests] = await db.query(`
      SELECT
        ui.tag_id,
        ui.interest_score,
        ui.trend,
        t.name,
        t.category,
        t.color
      FROM user_interests ui
      JOIN tags t ON ui.tag_id = t.id
      WHERE ui.user_id = ?
      ORDER BY ui.interest_score DESC
      LIMIT ?
    `, [userId, parseInt(limit as string)]);

    res.json(interests);
  } catch (error) {
    console.error('Error fetching top interests:', error);
    res.status(500).json({ error: 'Failed to fetch top interests' });
  }
});

// ============================================
// 项目标签API
// ============================================

// 获取项目的标签
router.get('/projects/:projectId/tags', async (req, res) => {
  try {
    const { projectId } = req.params;
    const db = getDB();

    const [tags] = await db.query(`
      SELECT
        pt.*,
        t.name,
        t.category,
        t.color,
        t.icon
      FROM project_tags pt
      JOIN tags t ON pt.tag_id = t.id
      WHERE pt.project_id = ?
      ORDER BY pt.is_primary DESC, pt.relevance DESC
    `, [projectId]);

    res.json(tags);
  } catch (error) {
    console.error('Error fetching project tags:', error);
    res.status(500).json({ error: 'Failed to fetch project tags' });
  }
});

// 为项目添加标签
router.post('/projects/:projectId/tags', async (req, res) => {
  try {
    const { projectId } = req.params;
    const { tagIds, primaryTagId } = req.body;
    const db = getDB();

    if (!Array.isArray(tagIds) || tagIds.length === 0) {
      return res.status(400).json({ error: 'tagIds must be a non-empty array' });
    }

    // 删除现有标签
    await db.execute('DELETE FROM project_tags WHERE project_id = ?', [projectId]);

    // 添加新标签
    for (const tagId of tagIds) {
      const isPrimary = tagId === primaryTagId;
      await db.execute(`
        INSERT INTO project_tags (project_id, tag_id, relevance, is_primary)
        VALUES (?, ?, 1.0, ?)
      `, [projectId, tagId, isPrimary]);
    }

    // 更新标签热度
    await db.execute(`
      UPDATE tags
      SET popularity = (
        SELECT COUNT(*) FROM project_tags WHERE tag_id = tags.id
      )
      WHERE id IN (?)
    `, [tagIds]);

    res.json({ success: true });
  } catch (error) {
    console.error('Error adding project tags:', error);
    res.status(500).json({ error: 'Failed to add project tags' });
  }
});

// 删除项目标签
router.delete('/projects/:projectId/tags/:tagId', async (req, res) => {
  try {
    const { projectId, tagId } = req.params;
    const db = getDB();

    await db.execute(
      'DELETE FROM project_tags WHERE project_id = ? AND tag_id = ?',
      [projectId, tagId]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting project tag:', error);
    res.status(500).json({ error: 'Failed to delete project tag' });
  }
});

// ============================================
// 辅助工具API
// ============================================

// 根据名称获取或创建标签
router.post('/tags/get-or-create', async (req, res) => {
  try {
    const { name, category = 'tech' } = req.body;
    const db = getDB();

    // 尝试查找现有标签
    const [existing] = await db.query(
      'SELECT * FROM tags WHERE name = ?',
      [name]
    );

    if ((existing as any[]).length > 0) {
      return res.json((existing as any[])[0]);
    }

    // 创建新标签
    const [result] = await db.execute(
      'INSERT INTO tags (name, category) VALUES (?, ?)',
      [name, category]
    ) as any;

    const [newTag] = await db.query(
      'SELECT * FROM tags WHERE id = ?',
      [result.insertId]
    );

    res.json((newTag as any[])[0]);
  } catch (error) {
    console.error('Error getting or creating tag:', error);
    res.status(500).json({ error: 'Failed to get or create tag' });
  }
});

export default router;
