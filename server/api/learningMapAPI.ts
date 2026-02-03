import express from 'express';
import { getDB } from '../db';

const router = express.Router();

// ============================================
// 学习地图引导流程API
// ============================================

// 检查用户是否需要引导
router.get('/users/:userId/learning-map/onboarding-status', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();

    const [onboarding] = await db.query(`
      SELECT status, onboarding_type, completed_at
      FROM learning_map_onboarding
      WHERE user_id = ?
    `, [userId]);

    if ((onboarding as any[]).length === 0) {
      return res.json({
        needsOnboarding: true,
        status: 'not_started'
      });
    }

    const record = (onboarding as any[])[0];
    res.json({
      needsOnboarding: record.status !== 'completed',
      status: record.status,
      completedAt: record.completed_at
    });
  } catch (error) {
    console.error('Error checking onboarding status:', error);
    res.status(500).json({ error: 'Failed to check onboarding status' });
  }
});

// 开始引导
router.post('/users/:userId/learning-map/start-onboarding', async (req, res) => {
  try {
    const { userId } = req.params;
    const { type = 'quick' } = req.body;
    const db = getDB();

    await db.execute(`
      INSERT INTO learning_map_onboarding
        (user_id, status, onboarding_type, started_at)
      VALUES (?, 'in_progress', ?, NOW())
      ON DUPLICATE KEY UPDATE
        status = 'in_progress',
        onboarding_type = VALUES(onboarding_type),
        started_at = NOW()
    `, [userId, type]);

    res.json({ success: true });
  } catch (error) {
    console.error('Error starting onboarding:', error);
    res.status(500).json({ error: 'Failed to start onboarding' });
  }
});

// 保存快速问答答案
router.post('/users/:userId/learning-map/save-quick-chat', async (req, res) => {
  try {
    const { userId } = req.params;
    const { answers } = req.body;
    const db = getDB();

    await db.execute(`
      UPDATE learning_map_onboarding
      SET quick_chat_answers = ?
      WHERE user_id = ?
    `, [JSON.stringify(answers), userId]);

    // 根据答案生成用户兴趣标签
    await generateInterestsFromQuickChat(parseInt(userId), answers);

    res.json({ success: true });
  } catch (error) {
    console.error('Error saving quick chat answers:', error);
    res.status(500).json({ error: 'Failed to save quick chat answers' });
  }
});

// 根据快速问答生成兴趣标签
async function generateInterestsFromQuickChat(userId: number, answers: any) {
  const db = getDB();

  try {
    const scenario = answers.scenario || []; // 数组，可多选
    const experience = answers.experience ? answers.experience[0] : null;

    // 收集所有标签
    const tagWeights = new Map<string, number>();

    // 从场景答案提取标签
    for (const opt of scenario) {
      if (opt.tags && Array.isArray(opt.tags)) {
        for (const tagName of opt.tags) {
          const currentWeight = tagWeights.get(tagName) || 0;
          tagWeights.set(tagName, currentWeight + 40); // 基础权重40
        }
      }
    }

    // 从经验等级调整权重
    const levelBonus: { [key: string]: number } = {
      'absolute_beginner': 0,
      'some_basics': 10,
      'can_code': 20,
      'experienced': 30
    };

    const bonus = experience ? (levelBonus[experience.value] || 0) : 0;

    // 应用经验加成
    for (const [tag, weight] of tagWeights.entries()) {
      tagWeights.set(tag, weight + bonus);
    }

    // 保存到数据库
    for (const [tagName, weight] of tagWeights.entries()) {
      // 根据名称查找标签ID
      const [tags] = await db.query('SELECT id FROM tags WHERE name = ?', [tagName]);

      if ((tags as any[]).length > 0) {
        const tagId = (tags as any[])[0].id;

        await db.execute(`
          INSERT INTO user_interests
            (user_id, tag_id, interest_score, source_type, explicit_weight, last_interaction_date)
          VALUES (?, ?, ?, 'explicit', ?, CURDATE())
          ON DUPLICATE KEY UPDATE
            interest_score = VALUES(interest_score),
            explicit_weight = VALUES(explicit_weight),
            last_interaction_date = CURDATE()
        `, [userId, tagId, weight, weight]);
      }
    }
  } catch (error) {
    console.error('Error generating interests from quick chat:', error);
  }
}

// 保存滑动数据
router.post('/users/:userId/learning-map/save-swipes', async (req, res) => {
  try {
    const { userId } = req.params;
    const { likedProjects, passedProjects } = req.body;
    const db = getDB();

    await db.execute(`
      UPDATE learning_map_onboarding
      SET swiped_projects = ?
      WHERE user_id = ?
    `, [JSON.stringify({ liked: likedProjects, passed: passedProjects }), userId]);

    // 根据滑动数据更新兴趣标签
    await analyzeInterestsFromSwipes(parseInt(userId), likedProjects, passedProjects);

    res.json({ success: true });
  } catch (error) {
    console.error('Error saving swipes:', error);
    res.status(500).json({ error: 'Failed to save swipes' });
  }
});

// 根据滑动数据分析兴趣
async function analyzeInterestsFromSwipes(
  userId: number,
  likedProjectIds: number[],
  passedProjectIds: number[]
) {
  const db = getDB();

  try {
    if (likedProjectIds.length === 0) return;

    // 获取喜欢项目的所有标签
    const [likedTags] = await db.query(`
      SELECT pt.tag_id, t.name, COUNT(*) as frequency
      FROM project_tags pt
      JOIN tags t ON pt.tag_id = t.id
      WHERE pt.project_id IN (?)
      GROUP BY pt.tag_id
    `, [likedProjectIds]);

    // 获取跳过项目的标签（负信号）
    let passedTagIds = new Set<number>();
    if (passedProjectIds.length > 0) {
      const [passedTags] = await db.query(`
        SELECT pt.tag_id
        FROM project_tags pt
        WHERE pt.project_id IN (?)
        GROUP BY pt.tag_id
      `, [passedProjectIds]);

      passedTagIds = new Set((passedTags as any[]).map(t => t.tag_id));
    }

    // 计算权重
    for (const tag of likedTags as any[]) {
      const isAlsoInPassed = passedTagIds.has(tag.tag_id);
      const baseScore = tag.frequency * 20; // 每次喜欢+20分
      const penalty = isAlsoInPassed ? 10 : 0;
      const finalScore = Math.max(30, baseScore - penalty);

      await db.execute(`
        INSERT INTO user_interests
          (user_id, tag_id, interest_score, source_type, explicit_weight, last_interaction_date)
        VALUES (?, ?, ?, 'explicit', ?, CURDATE())
        ON DUPLICATE KEY UPDATE
          interest_score = GREATEST(interest_score, VALUES(interest_score)),
          explicit_weight = GREATEST(explicit_weight, VALUES(explicit_weight)),
          last_interaction_date = CURDATE()
      `, [userId, tag.tag_id, finalScore, finalScore]);
    }
  } catch (error) {
    console.error('Error analyzing interests from swipes:', error);
  }
}

// 完成引导
router.post('/users/:userId/learning-map/complete-onboarding', async (req, res) => {
  try {
    const { userId } = req.params;
    const { timeSpent = 0 } = req.body;
    const db = getDB();

    await db.execute(`
      UPDATE learning_map_onboarding
      SET
        status = 'completed',
        completed_at = NOW(),
        time_spent_seconds = ?
      WHERE user_id = ?
    `, [timeSpent, userId]);

    res.json({ success: true });
  } catch (error) {
    console.error('Error completing onboarding:', error);
    res.status(500).json({ error: 'Failed to complete onboarding' });
  }
});

// ============================================
// 学习地图生成API
// ============================================

// 生成学习地图
router.post('/users/:userId/learning-map/generate', async (req, res) => {
  try {
    const { userId } = req.params;
    const userIdNum = parseInt(userId);
    const db = getDB();

    console.log(`[API] 收到生成学习地图请求 - 用户ID: ${userId}`);

    // 检查是否已有学习地图
    const [existingMaps] = await db.query(
      'SELECT id FROM learning_maps WHERE user_id = ?',
      [userId]
    );

    if ((existingMaps as any[]).length > 0) {
      // 已有地图，重新生成
      const mapId = (existingMaps as any[])[0].id;
      console.log(`[API] 用户已有地图 ${mapId}，重新生成...`);
      await regenerateLearningMap(userIdNum, mapId);
      return res.json({ mapId, regenerated: true });
    }

    // 生成新地图
    console.log(`[API] 用户没有地图，生成新地图...`);
    const mapId = await generateLearningMap(userIdNum);
    console.log(`[API] 地图生成成功，返回地图ID: ${mapId}`);
    res.json({ mapId, regenerated: false, success: true });
  } catch (error: any) {
    console.error('[API] 生成学习地图失败:', error);
    res.status(500).json({
      error: 'Failed to generate learning map',
      message: error.message,
      details: error.toString()
    });
  }
});

// 生成学习地图的核心算法
async function generateLearningMap(userId: number): Promise<number> {
  const db = getDB();

  try {
    console.log(`[学习地图] 开始为用户 ${userId} 生成学习地图...`);

    // Step 1: 获取用户能力和兴趣
    const userAbility = await getUserAbilities(userId);
    console.log(`[学习地图] 用户能力等级: ${userAbility.level}`);

    const userInterests = await getUserTopInterests(userId, 15);
    console.log(`[学习地图] 用户兴趣标签数量: ${userInterests.length}`);

    // Step 2: 能力缺口分析
    const abilityGaps = analyzeAbilityGaps(userAbility);
    console.log(`[学习地图] 最大能力缺口: ${abilityGaps[0]?.dimension} (${abilityGaps[0]?.gap})`);

    // Step 3: 基于兴趣和能力筛选项目
    const candidateProjects = await getTagMatchedProjects(
      userId,
      userInterests,
      userAbility.level
    );

    if (candidateProjects.length === 0) {
      console.error('[学习地图] 错误: 没有找到任何候选项目！');
      throw new Error('没有找到可用的项目，请先创建一些项目');
    }

    console.log(`[学习地图] 候选项目数量: ${candidateProjects.length}`);

    // Step 4: 多维度评分排序
    const rankedProjects = rankProjectsByMultipleDimensions(
      candidateProjects,
      abilityGaps,
      userInterests
    );

    console.log(`[学习地图] 项目评分完成，最高分: ${rankedProjects[0]?.finalScore?.toFixed(2)}`);

    // Step 5: 生成平衡路径
    const pathLength = Math.min(15 + Math.floor(userAbility.level / 2), candidateProjects.length);
    console.log(`[学习地图] 计划生成路径长度: ${pathLength}`);

    const selectedProjects = selectBalancedPath(rankedProjects, pathLength);
    console.log(`[学习地图] 实际选择项目数: ${selectedProjects.length}`);

    // Step 6: 创建学习地图
    const [mapResult] = await db.execute(
      'INSERT INTO learning_maps (user_id) VALUES (?)',
      [userId]
    ) as any;

    const mapId = mapResult.insertId;
    console.log(`[学习地图] 创建地图成功，地图ID: ${mapId}`);

    // Step 7: 创建地图节点
    for (let i = 0; i < selectedProjects.length; i++) {
      const project = selectedProjects[i];
      const status = i === 0 ? 'current' : 'locked';

      await db.execute(`
        INSERT INTO learning_map_nodes
          (map_id, project_id, sequence_order, status, tag_match_score, primary_tags, interest_alignment)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [
        mapId,
        project.id,
        i + 1,
        status,
        project.tagMatchScore || 0,
        JSON.stringify(project.primaryTags || []),
        project.interestAlignment || 0
      ]);
    }

    console.log(`[学习地图] 成功创建 ${selectedProjects.length} 个地图节点`);

    // Step 8: 更新引导记录
    await db.execute(`
      UPDATE learning_map_onboarding
      SET initial_map_id = ?
      WHERE user_id = ?
    `, [mapId, userId]);

    console.log(`[学习地图] 学习地图生成完成！地图ID: ${mapId}`);
    return mapId;
  } catch (error) {
    console.error('[学习地图] 生成失败:', error);
    throw error;
  }
}

// 获取用户能力
async function getUserAbilities(userId: number) {
  const db = getDB();

  const [abilities] = await db.query(
    'SELECT * FROM user_abilities WHERE user_id = ?',
    [userId]
  );

  if ((abilities as any[]).length === 0) {
    // 新用户，返回默认值
    return {
      level: 1,
      technical_proficiency: 0,
      learning_velocity: 0,
      problem_solving: 0,
      project_complexity: 0,
      consistency: 0
    };
  }

  return (abilities as any[])[0];
}

// 获取用户Top兴趣
async function getUserTopInterests(userId: number, limit: number) {
  const db = getDB();

  const [interests] = await db.query(`
    SELECT
      ui.tag_id,
      ui.interest_score,
      ui.trend,
      t.name,
      t.category
    FROM user_interests ui
    JOIN tags t ON ui.tag_id = t.id
    WHERE ui.user_id = ?
    ORDER BY ui.interest_score DESC
    LIMIT ?
  `, [userId, limit]);

  return interests as any[];
}

// 能力缺口分析
function analyzeAbilityGaps(userAbility: any) {
  const dimensions = [
    'technical_proficiency',
    'learning_velocity',
    'problem_solving',
    'project_complexity',
    'consistency'
  ];

  const targetScore = userAbility.level * 100;

  const gaps = dimensions.map(dim => ({
    dimension: dim,
    current: userAbility[dim] || 0,
    target: targetScore,
    gap: targetScore - (userAbility[dim] || 0),
    priority: calculatePriority(targetScore - (userAbility[dim] || 0))
  }));

  return gaps.sort((a, b) => b.gap - a.gap);
}

function calculatePriority(gap: number): number {
  if (gap > 200) return 5;
  if (gap > 150) return 4;
  if (gap > 100) return 3;
  if (gap > 50) return 2;
  return 1;
}

// 基于标签匹配项目
async function getTagMatchedProjects(
  userId: number,
  userInterests: any[],
  userLevel: number
) {
  const db = getDB();

  console.log(`[学习地图] 开始匹配项目 - 用户ID: ${userId}, 兴趣标签数: ${userInterests.length}, 用户等级: ${userLevel}`);

  if (userInterests.length === 0) {
    // 没有兴趣标签，返回通用新手项目
    console.log('[学习地图] 用户没有兴趣标签，查询通用项目...');

    const [projects] = await db.query(`
      SELECT DISTINCT p.*
      FROM projects p
      WHERE p.status = 'published'
        AND (p.required_level IS NULL OR p.required_level <= ?)
        AND p.id NOT IN (
          SELECT project_id FROM project_completions WHERE user_id = ?
        )
      ORDER BY p.created_at DESC
      LIMIT 30
    `, [Math.max(userLevel, 10), userId]);

    console.log(`[学习地图] 找到 ${(projects as any[]).length} 个通用项目`);

    // 如果还是没有项目，查询所有项目
    if ((projects as any[]).length === 0) {
      console.log('[学习地图] 没有published项目，查询所有项目...');
      const [allProjects] = await db.query(`
        SELECT DISTINCT p.*
        FROM projects p
        WHERE p.id NOT IN (
          SELECT project_id FROM project_completions WHERE user_id = ?
        )
        ORDER BY p.created_at DESC
        LIMIT 30
      `, [userId]);

      console.log(`[学习地图] 找到 ${(allProjects as any[]).length} 个项目（包括非published）`);
      return allProjects;
    }

    return projects;
  }

  const interestTagIds = userInterests.map(i => i.tag_id);
  console.log(`[学习地图] 用户兴趣标签IDs: ${interestTagIds.join(', ')}`);

  const [projects] = await db.query(`
    SELECT DISTINCT
      p.*,
      GROUP_CONCAT(DISTINCT pt.tag_id) as tag_ids,
      GROUP_CONCAT(DISTINCT IF(pt.is_primary, pt.tag_id, NULL)) as primary_tag_ids,
      COUNT(DISTINCT pt.tag_id) as total_tags,
      SUM(CASE WHEN pt.tag_id IN (?) THEN 1 ELSE 0 END) as matched_tags
    FROM projects p
    LEFT JOIN project_tags pt ON p.id = pt.project_id
    WHERE (p.status = 'published' OR p.status IS NULL OR p.status = 'draft')
      AND (p.required_level IS NULL OR p.required_level <= ?)
      AND p.id NOT IN (
        SELECT project_id FROM project_completions WHERE user_id = ?
      )
    GROUP BY p.id
    HAVING matched_tags > 0 OR total_tags = 0
    ORDER BY matched_tags DESC, p.created_at DESC
    LIMIT 50
  `, [
    interestTagIds,
    Math.max(userLevel, 10),
    userId
  ]);

  console.log(`[学习地图] 找到 ${(projects as any[]).length} 个匹配项目`);
  return projects;
}

// 多维度评分排序
function rankProjectsByMultipleDimensions(
  projects: any[],
  abilityGaps: any[],
  userInterests: any[]
) {
  const interestMap = new Map(
    userInterests.map(i => [i.tag_id, i.interest_score])
  );

  return projects.map(project => {
    const projectTagIds = project.tag_ids ? project.tag_ids.split(',').map(Number) : [];
    const primaryTagIds = project.primary_tag_ids
      ? project.primary_tag_ids.split(',').filter((id: string) => id).map(Number)
      : [];

    // 1. 标签匹配分数
    let tagMatchScore = 0;
    let totalWeight = 0;

    projectTagIds.forEach((tagId: number) => {
      const interestScore = interestMap.get(tagId) || 0;
      const isPrimary = primaryTagIds.includes(tagId);
      const weight = isPrimary ? 2.0 : 1.0;

      tagMatchScore += interestScore * weight;
      totalWeight += weight * 100;
    });

    const normalizedTagScore = totalWeight > 0
      ? (tagMatchScore / totalWeight) * 100
      : 0;

    // 2. 难度适配分数
    const difficultyScore = calculateDifficultyFit(
      project.difficulty_level || 1.0,
      abilityGaps[0]?.current || 50
    );

    // 3. 综合评分
    const finalScore =
      normalizedTagScore * 0.6 +      // 兴趣匹配 60%
      difficultyScore * 0.4;           // 难度适配 40%

    return {
      ...project,
      tagMatchScore: normalizedTagScore,
      difficultyScore,
      finalScore,
      primaryTags: primaryTagIds,
      interestAlignment: normalizedTagScore / 100
    };
  }).sort((a, b) => b.finalScore - a.finalScore);
}

function calculateDifficultyFit(projectDifficulty: number, userAbility: number): number {
  const idealDifficulty = (userAbility / 100) * 3; // 将能力转换为难度等级
  const diff = Math.abs(projectDifficulty - idealDifficulty);

  if (diff < 0.3) return 100;
  if (diff < 0.6) return 80;
  if (diff < 1.0) return 60;
  if (diff < 1.5) return 40;
  return 20;
}

// 选择平衡路径
function selectBalancedPath(rankedProjects: any[], pathLength: number) {
  const selected: any[] = [];
  const usedTagCombos = new Set<string>();

  for (const project of rankedProjects) {
    if (selected.length >= pathLength) break;

    const tagCombo = (project.primaryTags || []).sort().join('-');

    // 避免连续重复
    const recentCombos = selected
      .slice(-3)
      .map(p => (p.primaryTags || []).sort().join('-'));

    if (recentCombos.includes(tagCombo) && tagCombo !== '') continue;

    selected.push(project);
    usedTagCombos.add(tagCombo);
  }

  // 如果不够，放宽条件再选
  if (selected.length < pathLength) {
    for (const project of rankedProjects) {
      if (selected.length >= pathLength) break;
      if (!selected.find(p => p.id === project.id)) {
        selected.push(project);
      }
    }
  }

  return selected;
}

// 重新生成学习地图
async function regenerateLearningMap(userId: number, mapId: number) {
  const db = getDB();

  // 删除现有未完成的节点
  await db.execute(`
    DELETE FROM learning_map_nodes
    WHERE map_id = ? AND status IN ('locked', 'current')
  `, [mapId]);

  // 重新生成节点（逻辑同generateLearningMap）
  const userAbility = await getUserAbilities(userId);
  const userInterests = await getUserTopInterests(userId, 15);
  const abilityGaps = analyzeAbilityGaps(userAbility);
  const candidateProjects = await getTagMatchedProjects(userId, userInterests, userAbility.level);
  const rankedProjects = rankProjectsByMultipleDimensions(candidateProjects, abilityGaps, userInterests);
  const pathLength = 10; // 重新生成时添加10个新项目
  const selectedProjects = selectBalancedPath(rankedProjects, pathLength);

  // 获取当前最大序号
  const [maxSeq] = await db.query(
    'SELECT MAX(sequence_order) as max_seq FROM learning_map_nodes WHERE map_id = ?',
    [mapId]
  );
  const startSeq = ((maxSeq as any[])[0]?.max_seq || 0) + 1;

  // 添加新节点
  for (let i = 0; i < selectedProjects.length; i++) {
    const project = selectedProjects[i];
    const status = i === 0 ? 'current' : 'locked';

    await db.execute(`
      INSERT INTO learning_map_nodes
        (map_id, project_id, sequence_order, status, tag_match_score, primary_tags, interest_alignment)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      mapId,
      project.id,
      startSeq + i,
      status,
      project.tagMatchScore || 0,
      JSON.stringify(project.primaryTags || []),
      project.interestAlignment || 0
    ]);
  }
}

// ============================================
// 推荐学习地图 API (找地图)
// ============================================

// 获取推荐的学习地图列表
router.get('/learning-maps/recommended', async (req, res) => {
  try {
    // 模拟推荐地图数据 (9个卡片)
    const mockMaps = Array.from({ length: 9 }).map((_, i) => ({
      id: i + 1,
      title: `Web全栈开发进阶路径 ${i + 1}`,
      description: '系统掌握前端与后端核心技术，实战项目驱动学习',
      coverImage: '', 
      projectCount: 8,
      estimatedHours: 40 + i * 5,
      level: i % 3 === 0 ? 'L1' : (i % 3 === 1 ? 'L2' : 'L3')
    }));

    res.json({
      success: true,
      data: mockMaps
    });
  } catch (error) {
    console.error('Error fetching recommended maps:', error);
    res.status(500).json({ error: 'Failed to fetch recommended maps' });
  }
});

// 获取用户的学习地图
router.get('/users/:userId/learning-map', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();

    // 获取地图
    const [maps] = await db.query(
      'SELECT * FROM learning_maps WHERE user_id = ?',
      [userId]
    );

    if ((maps as any[]).length === 0) {
      return res.status(404).json({ error: 'Learning map not found' });
    }

    const map = (maps as any[])[0];

    // 获取地图节点
    const [nodes] = await db.query(`
      SELECT
        lmn.*,
        p.title,
        p.description,
        p.cover_image,
        p.difficulty_level,
        p.estimated_hours,
        p.level
      FROM learning_map_nodes lmn
      JOIN projects p ON lmn.project_id = p.id
      WHERE lmn.map_id = ?
      ORDER BY lmn.sequence_order ASC
    `, [map.id]);

    // 计算进度
    const totalNodes = (nodes as any[]).length;
    const completedNodes = (nodes as any[]).filter(n => n.status === 'completed').length;
    const progress = totalNodes > 0 ? (completedNodes / totalNodes) * 100 : 0;

    res.json({
      ...map,
      nodes,
      progress,
      totalNodes,
      completedNodes
    });
  } catch (error) {
    console.error('Error fetching learning map:', error);
    res.status(500).json({ error: 'Failed to fetch learning map' });
  }
});

// 获取当前项目
router.get('/users/:userId/learning-map/current-project', async (req, res) => {
  try {
    const { userId } = req.params;
    const db = getDB();

    const [nodes] = await db.query(`
      SELECT
        lmn.*,
        p.*
      FROM learning_map_nodes lmn
      JOIN projects p ON lmn.project_id = p.id
      JOIN learning_maps lm ON lmn.map_id = lm.id
      WHERE lm.user_id = ? AND lmn.status = 'current'
      ORDER BY lmn.sequence_order ASC
      LIMIT 1
    `, [userId]);

    if ((nodes as any[]).length === 0) {
      return res.status(404).json({ error: 'No current project' });
    }

    res.json((nodes as any[])[0]);
  } catch (error) {
    console.error('Error fetching current project:', error);
    res.status(500).json({ error: 'Failed to fetch current project' });
  }
});

// 完成当前项目并解锁下一个
router.post('/users/:userId/learning-map/complete-current', async (req, res) => {
  try {
    const { userId } = req.params;
    const { performanceScore = 0.8 } = req.body;
    const db = getDB();

    // 获取当前节点
    const [currentNodes] = await db.query(`
      SELECT lmn.*
      FROM learning_map_nodes lmn
      JOIN learning_maps lm ON lmn.map_id = lm.id
      WHERE lm.user_id = ? AND lmn.status = 'current'
      ORDER BY lmn.sequence_order ASC
      LIMIT 1
    `, [userId]);

    if ((currentNodes as any[]).length === 0) {
      return res.status(404).json({ error: 'No current project to complete' });
    }

    const currentNode = (currentNodes as any[])[0];

    // 标记当前为完成
    await db.execute(`
      UPDATE learning_map_nodes
      SET status = 'completed', completed_at = NOW(), performance_score = ?
      WHERE id = ?
    `, [performanceScore, currentNode.id]);

    // 解锁下一个
    const [nextNodes] = await db.query(`
      SELECT * FROM learning_map_nodes
      WHERE map_id = ? AND sequence_order > ? AND status = 'locked'
      ORDER BY sequence_order ASC
      LIMIT 1
    `, [currentNode.map_id, currentNode.sequence_order]);

    if ((nextNodes as any[]).length > 0) {
      const nextNode = (nextNodes as any[])[0];
      await db.execute(
        'UPDATE learning_map_nodes SET status = \'current\', started_at = NOW() WHERE id = ?',
        [nextNode.id]
      );

      res.json({ success: true, nextProjectId: nextNode.project_id });
    } else {
      // 没有下一个了，地图完成
      res.json({ success: true, mapCompleted: true });
    }
  } catch (error) {
    console.error('Error completing current project:', error);
    res.status(500).json({ error: 'Failed to complete current project' });
  }
});

export default router;
