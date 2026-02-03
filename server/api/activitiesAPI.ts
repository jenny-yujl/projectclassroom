import express from 'express';
import { getDB } from '../db';

const router = express.Router();

// Get activity templates (for project creation)
router.get('/activity-templates', async (req, res) => {
  try {
    const db = getDB();
    const { projectType } = req.query;

    let query = 'SELECT * FROM activity_templates WHERE is_official = true';
    const params: any[] = [];

    if (projectType) {
      // Filter templates suitable for the project type
      query += ' AND (suitable_for_project_types IS NULL OR JSON_CONTAINS(suitable_for_project_types, ?))';
      params.push(JSON.stringify(projectType));
    }

    query += ' ORDER BY difficulty_level, created_at';

    const [templates] = await db.query(query, params);

    // Parse JSON fields
    (templates as any[]).forEach((template: any) => {
      if (typeof template.content === 'string') {
        template.content = JSON.parse(template.content);
      }
      if (typeof template.suitable_for_project_types === 'string') {
        template.suitable_for_project_types = JSON.parse(template.suitable_for_project_types);
      }
    });

    res.json({ templates });
  } catch (error) {
    console.error('Failed to fetch activity templates:', error);
    res.status(500).json({ error: '获取活动模板失败' });
  }
});

// Get project activities
router.get('/projects/:projectId/activities', async (req, res) => {
  try {
    const db = getDB();
    const { projectId } = req.params;
    const { stage, type } = req.query;

    let query = 'SELECT * FROM project_activities WHERE project_id = ? AND is_active = true';
    const params: any[] = [projectId];

    if (stage) {
      query += ' AND related_stage = ?';
      params.push(stage);
    }
    if (type) {
      query += ' AND activity_type = ?';
      params.push(type);
    }

    query += ' ORDER BY display_order, created_at';

    const [activities] = await db.query(query, params);

    // Parse JSON fields
    (activities as any[]).forEach((activity: any) => {
      if (typeof activity.content === 'string') {
        activity.content = JSON.parse(activity.content);
      }
    });

    res.json({ activities });
  } catch (error) {
    console.error('Failed to fetch project activities:', error);
    res.status(500).json({ error: '获取项目活动失败' });
  }
});

// Get single activity detail
router.get('/projects/:projectId/activities/:activityId', async (req, res) => {
  try {
    const db = getDB();
    const { projectId, activityId } = req.params;

    // First, try to get from project_activities
    const [activities] = await db.query(
      'SELECT * FROM project_activities WHERE project_id = ? AND activity_id = ?',
      [projectId, activityId]
    );

    if ((activities as any[]).length > 0) {
      // Activity exists in project, return it
      const activity = (activities as any[])[0];
      if (typeof activity.content === 'string') {
        activity.content = JSON.parse(activity.content);
      }
      return res.json(activity);
    }

    // Activity not in project, try to get from templates
    console.log(`Activity ${activityId} not found in project ${projectId}, checking templates...`);
    const [templates] = await db.query(
      'SELECT * FROM activity_templates WHERE template_id = ?',
      [activityId]
    );

    if ((templates as any[]).length === 0) {
      return res.status(404).json({ error: '活动不存在' });
    }

    // Template found, copy it to project
    const template = (templates as any[])[0];
    console.log(`Copying template ${activityId} to project ${projectId}...`);

    await db.query(
      `INSERT INTO project_activities
       (project_id, activity_id, title, description, activity_type, difficulty_level,
        estimated_minutes, content, source_type, template_id, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'template', ?, true)`,
      [
        projectId,
        template.template_id,
        template.title,
        template.description,
        template.activity_type,
        template.difficulty_level,
        template.estimated_minutes,
        typeof template.content === 'string' ? template.content : JSON.stringify(template.content),
        template.template_id
      ]
    );

    console.log(`✅ Activity ${activityId} added to project ${projectId}`);

    // Return the activity (parse content if needed)
    const activity = {
      ...template,
      activity_id: template.template_id,
      project_id: projectId,
      source_type: 'template'
    };

    if (typeof activity.content === 'string') {
      activity.content = JSON.parse(activity.content);
    }

    res.json(activity);
  } catch (error) {
    console.error('Failed to fetch activity detail:', error);
    res.status(500).json({ error: '获取活动详情失败' });
  }
});

// Batch add activities to project
router.post('/projects/:projectId/activities/batch', async (req, res) => {
  try {
    const db = getDB();
    const { projectId } = req.params;
    const { activities } = req.body;

    if (!Array.isArray(activities) || activities.length === 0) {
      return res.status(400).json({ error: '活动列表不能为空' });
    }

    const values = activities.map((activity: any) => [
      projectId,
      activity.activity_id,
      activity.title,
      activity.description || null,
      activity.activity_type,
      activity.difficulty_level || null,
      activity.estimated_minutes || null,
      JSON.stringify(activity.content),
      activity.related_stage || null,
      activity.related_milestone || null,
      activity.source_type || 'custom',
      activity.template_id || null,
      activity.display_order || 0
    ]);

    await db.query(
      `INSERT INTO project_activities
       (project_id, activity_id, title, description, activity_type, difficulty_level,
        estimated_minutes, content, related_stage, related_milestone, source_type,
        template_id, display_order)
       VALUES ?`,
      [values]
    );

    res.json({ success: true, count: activities.length });
  } catch (error) {
    console.error('Failed to batch add activities:', error);
    res.status(500).json({ error: '批量添加活动失败' });
  }
});

// Add single activity to project
router.post('/projects/:projectId/activities', async (req, res) => {
  try {
    const db = getDB();
    const { projectId } = req.params;
    const activity = req.body;

    await db.query(
      `INSERT INTO project_activities
       (project_id, activity_id, title, description, activity_type, difficulty_level,
        estimated_minutes, content, related_stage, related_milestone, source_type,
        template_id, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        activity.activity_id,
        activity.title,
        activity.description || null,
        activity.activity_type,
        activity.difficulty_level || null,
        activity.estimated_minutes || null,
        JSON.stringify(activity.content),
        activity.related_stage || null,
        activity.related_milestone || null,
        activity.source_type || 'custom',
        activity.template_id || null,
        activity.display_order || 0
      ]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Failed to add activity:', error);
    res.status(500).json({ error: '添加活动失败' });
  }
});

// Get user's previous submission for an activity
router.get('/projects/:projectId/activities/:activityId/submission', async (req, res) => {
  try {
    const db = getDB();
    const { projectId, activityId } = req.params;
    const userId = req.headers['x-user-id'] as string;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    const [submissions] = await db.query(
      `SELECT * FROM user_activity_submissions
       WHERE user_id = ? AND project_id = ? AND activity_id = ?
       ORDER BY created_at DESC LIMIT 1`,
      [userId, projectId, activityId]
    );

    res.json({ submission: (submissions as any[]).length > 0 ? (submissions as any[])[0] : null });
  } catch (error) {
    console.error('Failed to fetch submission:', error);
    res.status(500).json({ error: '获取提交记录失败' });
  }
});

// Submit activity answer
router.post('/projects/:projectId/activities/:activityId/submit', async (req, res) => {
  try {
    const db = getDB();
    const { projectId, activityId } = req.params;
    const { submissionContent, activityTitle } = req.body;
    const userId = req.headers['x-user-id'] as string;

    if (!userId) {
      return res.status(401).json({ error: '未授权' });
    }

    // Verify activity exists in this project (or copy from template)
    let [activities] = await db.query(
      'SELECT * FROM project_activities WHERE project_id = ? AND activity_id = ?',
      [projectId, activityId]
    );

    // If not in project, try to copy from template
    if ((activities as any[]).length === 0) {
      console.log(`Activity ${activityId} not in project ${projectId}, copying from template...`);

      const [templates] = await db.query(
        'SELECT * FROM activity_templates WHERE template_id = ?',
        [activityId]
      );

      if ((templates as any[]).length === 0) {
        return res.status(404).json({ error: '该项目中不存在此活动' });
      }

      const template = (templates as any[])[0];
      await db.query(
        `INSERT INTO project_activities
         (project_id, activity_id, title, description, activity_type, difficulty_level,
          estimated_minutes, content, source_type, template_id, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'template', ?, true)`,
        [
          projectId,
          template.template_id,
          template.title,
          template.description,
          template.activity_type,
          template.difficulty_level,
          template.estimated_minutes,
          typeof template.content === 'string' ? template.content : JSON.stringify(template.content),
          template.template_id
        ]
      );

      console.log(`✅ Activity ${activityId} copied to project ${projectId}`);

      // Re-query to get the activity
      [activities] = await db.query(
        'SELECT * FROM project_activities WHERE project_id = ? AND activity_id = ?',
        [projectId, activityId]
      );
    }

    // Save submission
    const [result] = await db.query(
      `INSERT INTO user_activity_submissions
       (user_id, project_id, activity_id, submission_content, status)
       VALUES (?, ?, ?, ?, 'submitted')`,
      [userId, projectId, activityId, submissionContent]
    );

    const submissionId = (result as any).insertId;

    // TODO: Call AI evaluation (integrate with answer-evaluate skill)
    // For now, return a simple success response
    const evaluationResult = await evaluateActivitySubmission({
      userId,
      projectId,
      activityId,
      activityTitle,
      submissionContent,
      activityContent: (activities as any[])[0].content
    });

    // Update with evaluation result
    await db.query(
      `UPDATE user_activity_submissions
       SET evaluation_score = ?, feedback = ?, evaluated_at = NOW(), status = 'evaluated'
       WHERE id = ?`,
      [evaluationResult.score, evaluationResult.feedback, submissionId]
    );

    res.json({
      success: true,
      submissionId,
      score: evaluationResult.score,
      feedback: evaluationResult.feedback
    });
  } catch (error) {
    console.error('Failed to submit activity:', error);
    res.status(500).json({ error: '提交失败' });
  }
});

// AI evaluation function (placeholder - to be integrated with skills system)
async function evaluateActivitySubmission(data: any) {
  // This is a placeholder. In production, this should call the answer-evaluate skill
  // through the AI skills system

  const contentLength = data.submissionContent.length;
  let score = 0;
  let feedback = '';

  if (contentLength < 50) {
    score = 40;
    feedback = `感谢你的提交！不过你的答案有点简短（${contentLength}字符）。

**建议**:
- 试着更详细地解释你的思路
- 可以添加代码示例或具体例子
- 说明你是如何理解这个概念的

继续努力，你可以做得更好！💪`;
  } else if (contentLength < 150) {
    score = 70;
    feedback = `不错的提交！你展示了对概念的基本理解。

**优点**:
- 回答了主要问题
- 有一定的思考深度

**改进建议**:
- 可以添加更多实际例子
- 考虑边界情况或特殊场景
- 如果有代码，可以添加注释说明

保持这个学习状态！👍`;
  } else {
    score = 85;
    feedback = `很棒的提交！你的答案展示了深入的理解。

**突出表现**:
- 内容详实，思路清晰
- 有自己的思考和总结
- 回答完整

**小建议**:
- 继续保持这种学习态度
- 可以尝试将学到的知识应用到你的项目中
- 如果遇到问题，记得随时向我提问

继续加油！🎉`;
  }

  return {
    score,
    feedback
  };
}

export default router;
