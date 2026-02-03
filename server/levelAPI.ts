
import { Express } from 'express';
import LevelUpgradeSystem from './LevelUpgradeSystem';
import { getDB } from './db';

const levelSystem = new LevelUpgradeSystem();

export function initLevelRoutes(app: Express) {
  // ==================== 用户等级相关 API ====================

  // 获取用户等级信息
  app.get('/api/users/:userId/level', async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const db = getDB();

      // 获取用户能力档案
      const [abilities] = await db.query(`
        SELECT * FROM user_abilities WHERE user_id = ?
      `, [userId]);

      let userAbilities;

      if ((abilities as any[]).length === 0) {
        // 初始化新用户
        await db.execute(`
          INSERT INTO user_abilities (user_id) VALUES (?)
        `, [userId]);

        const [newAbilities] = await db.query(`
          SELECT * FROM user_abilities WHERE user_id = ?
        `, [userId]);
        
        userAbilities = (newAbilities as any[])[0];
      } else {
        userAbilities = (abilities as any[])[0];
      }

      // 获取等级配置
      const [levelConfig] = await db.query(`
        SELECT * FROM level_configs WHERE level = ?
      `, [userAbilities.level]);

      // 转换 snake_case 为 camelCase
      const formattedAbilities = {
        id: userId, // Assuming user_id is the key or we use userId from params
        level: userAbilities.level,
        totalExp: userAbilities.total_exp,
        projectsCompleted: userAbilities.projects_completed,
        streakDays: userAbilities.streak_days,
        technicalProficiency: userAbilities.technical_proficiency,
        learningVelocity: userAbilities.learning_velocity,
        problemSolving: userAbilities.problem_solving,
        projectComplexity: userAbilities.project_complexity,
        consistency: userAbilities.consistency,
        lastActiveDate: userAbilities.last_active_date,
        dailyExpEarned: userAbilities.daily_exp_earned
      };

      const rawLevelConfig = (levelConfig as any[])[0] || {};
      const formattedLevelConfig = {
        levelName: rawLevelConfig.level_name || 'Unknown',
        minExp: rawLevelConfig.min_exp || 0,
        dailyExpLimit: rawLevelConfig.daily_exp_limit || 1000
      };

      // 检查升级条件
      const levelUpCheck = levelSystem.checkLevelUp(
        userId,
        userAbilities.level,
        {
          technicalProficiency: userAbilities.technical_proficiency,
          learningVelocity: userAbilities.learning_velocity,
          problemSolving: userAbilities.problem_solving,
          projectComplexity: userAbilities.project_complexity,
          consistency: userAbilities.consistency
        },
        {
          totalExp: userAbilities.total_exp,
          projectsCompleted: userAbilities.projects_completed
        }
      );

      res.json({
        success: true,
        data: {
          ...formattedAbilities,
          levelConfig: formattedLevelConfig,
          levelUpCheck
        }
      });

    } catch (error) {
      console.error('获取用户等级信息失败:', error);
      res.status(500).json({ success: false, error: '服务器错误' });
    }
  });

  // 获取用户经验记录
  app.get('/api/users/:userId/exp-history', async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;

      const db = getDB();

      const [records] = await db.query(`
        SELECT
          et.*,
          p.title as project_title
        FROM exp_transactions et
        LEFT JOIN projects p ON et.project_id = p.id
        WHERE et.user_id = ?
        ORDER BY et.created_at DESC
        LIMIT ? OFFSET ?
      `, [userId, limit, offset]);

      const [total] = await db.query(`
        SELECT COUNT(*) as count FROM exp_transactions WHERE user_id = ?
      `, [userId]);

      res.json({
        success: true,
        data: {
          records,
          pagination: {
            page,
            limit,
            total: (total as any[])[0].count,
            totalPages: Math.ceil((total as any[])[0].count / limit)
          }
        }
      });

    } catch (error) {
      console.error('获取经验记录失败:', error);
      res.status(500).json({ success: false, error: '服务器错误' });
    }
  });

  // 获取用户成就
  app.get('/api/users/:userId/achievements', async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const db = getDB();

      const [achievements] = await db.query(`
        SELECT * FROM user_achievements
        WHERE user_id = ?
        ORDER BY earned_at DESC
      `, [userId]);

      const formattedAchievements = (achievements as any[]).map(a => ({
        ...a,
        achievementType: a.achievement_type,
        achievementName: a.achievement_name,
        expReward: a.exp_reward,
        earnedAt: a.earned_at
      }));

      res.json({
        success: true,
        data: formattedAchievements
      });

    } catch (error) {
      console.error('获取用户成就失败:', error);
      res.status(500).json({ success: false, error: '服务器错误' });
    }
  });

  // ==================== 项目完成相关 API ====================

  // 记录项目完成
  app.post('/api/projects/:projectId/complete', async (req, res) => {
    const db = getDB();
    try {
      const projectId = parseInt(req.params.projectId);
      const userIdStr = req.headers['x-user-id'] as string;
      
      if (!userIdStr || userIdStr === 'undefined' || userIdStr === 'null') {
        return res.status(401).json({ success: false, error: '用户未登录' });
      }

      const userId = parseInt(userIdStr);
      if (isNaN(userId)) {
         return res.status(400).json({ success: false, error: '无效的用户ID' });
      }

      const {
        completionQuality,
        actualDuration,
        totalMessages,
        hintRequests,
        directAnswers
      } = req.body;

      // 获取项目信息
      const [projects] = await db.query(`
        SELECT * FROM projects WHERE id = ?
      `, [projectId]);

      if ((projects as any[]).length === 0) {
        return res.status(404).json({ success: false, error: '项目不存在' });
      }

      const project = (projects as any[])[0];

      // 检查是否已完成过
      const [existingCompletion] = await db.query(`
        SELECT * FROM project_completions WHERE user_id = ? AND project_id = ?
      `, [userId, projectId]);

      let isRepeat = (existingCompletion as any[]).length > 0;

      // 获取用户当前状态
      const [userAbilities] = await db.query(`
        SELECT * FROM user_abilities WHERE user_id = ?
      `, [userId]);

      if ((userAbilities as any[]).length === 0) {
        // 如果用户不存在，尝试初始化
        await db.execute('INSERT INTO user_abilities (user_id) VALUES (?)', [userId]);
        // 重新获取
        // return res.status(400).json({ success: false, error: '用户等级信息不存在' });
      }
      
      // Re-fetch user abilities (handling the case where we just inserted)
      const [userAbilitiesRetry] = await db.query('SELECT * FROM user_abilities WHERE user_id = ?', [userId]);
      const currentAbilities = (userAbilitiesRetry as any[])[0];

      // 构建完成记录
      const completion = {
        projectId,
        userId,
        completionQuality: completionQuality || 0.8,
        timeEfficiency: 1.0,
        independenceScore: 1.0,
        projectDifficulty: project.difficulty_level || 1.0,
        totalMessages: totalMessages || 0,
        hintRequests: hintRequests || 0,
        directAnswers: directAnswers || 0,
        actualDuration: actualDuration || (project.estimated_hours || 2) * 60,
        expectedDuration: (project.estimated_hours || 2) * 60 || 120
      };

      // 防作弊检测
      const [recentCompletions] = await db.query(`
        SELECT * FROM project_completions
        WHERE user_id = ? AND completion_time >= DATE_SUB(NOW(), INTERVAL 1 DAY)
      `, [userId]);

      const cheatCheck = levelSystem.detectCheating(completion, recentCompletions as any[]);

      if (cheatCheck.isSuspicious) {
        // 记录作弊日志
        await db.execute(`
          INSERT INTO anti_cheat_logs (user_id, project_id, cheat_type, severity, details)
          VALUES (?, ?, ?, ?, ?)
        `, [userId, projectId, cheatCheck.cheatType, cheatCheck.severity, JSON.stringify(cheatCheck.details)]);

        // 根据严重程度决定是否允许完成
        if (cheatCheck.severity === 'high') {
          return res.status(400).json({
            success: false,
            error: '检测到异常行为，请联系管理员',
            cheatType: cheatCheck.cheatType
          });
        }
      }

      // 计算经验值
      let expEarned = levelSystem.calculateProjectExp(completion, {
        streakDays: currentAbilities.streak_days || 0
      });

      // 重复完成递减
      if (isRepeat) {
        const repeatCount = (existingCompletion as any[]).length;
        if (repeatCount === 1) expEarned = Math.round(expEarned * 0.3);
        else if (repeatCount === 2) expEarned = Math.round(expEarned * 0.1);
        else expEarned = 0;
      }

      // 每日经验上限检查
      const [levelConfig] = await db.query(`
        SELECT daily_exp_limit FROM level_configs WHERE level = ?
      `, [currentAbilities.level]);

      const dailyLimit = (levelConfig as any[])[0]?.daily_exp_limit || 1000;

      if ((currentAbilities.daily_exp_earned || 0) + expEarned > dailyLimit) {
        expEarned = Math.max(0, dailyLimit - (currentAbilities.daily_exp_earned || 0));
      }

      // 更新五维能力
      const daysSinceLastActive = currentAbilities.last_active_date ?
        Math.floor((Date.now() - new Date(currentAbilities.last_active_date).getTime()) / (1000 * 60 * 60 * 24)) : 0;

      const newAbilities = levelSystem.updateAbilities(
        {
          technicalProficiency: currentAbilities.technical_proficiency || 0,
          learningVelocity: currentAbilities.learning_velocity || 0,
          problemSolving: currentAbilities.problem_solving || 0,
          projectComplexity: currentAbilities.project_complexity || 0,
          consistency: currentAbilities.consistency || 0
        },
        completion,
        daysSinceLastActive
      );

      // 开始事务
      await db.query('START TRANSACTION');

      try {
        // 插入完成记录
        await db.query(`
          INSERT INTO project_completions (
            user_id, project_id, completion_quality, time_efficiency, independence_score,
            project_difficulty, exp_earned, total_messages, hint_requests, direct_answers,
            actual_duration, expected_duration, similarity_score, is_suspicious,
            start_time, completion_time
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW() - INTERVAL ? MINUTE, NOW())
          ON DUPLICATE KEY UPDATE
            completion_quality = VALUES(completion_quality),
            exp_earned = VALUES(exp_earned),
            completion_time = NOW()
        `, [
          userId, projectId, completion.completionQuality, completion.timeEfficiency,
          completion.independenceScore, completion.projectDifficulty, expEarned,
          completion.totalMessages, completion.hintRequests, completion.directAnswers,
          completion.actualDuration, completion.expectedDuration, 0, cheatCheck.isSuspicious,
          completion.actualDuration
        ]);

        // 更新用户能力档案
        const newTotalExp = (currentAbilities.total_exp || 0) + expEarned;
        const newProjectsCompleted = isRepeat ? currentAbilities.projects_completed : (currentAbilities.projects_completed || 0) + 1;
        const todayStr = new Date().toISOString().split('T')[0];
        // Handle date comparison carefully
        let lastExpDateStr = '';
        if (currentAbilities.last_exp_date) {
             lastExpDateStr = new Date(currentAbilities.last_exp_date).toISOString().split('T')[0];
        }
        
        const newDailyExp = lastExpDateStr === todayStr ?
          (currentAbilities.daily_exp_earned || 0) + expEarned : expEarned;

        await db.query(`
          UPDATE user_abilities SET
            total_exp = ?,
            technical_proficiency = ?,
            learning_velocity = ?,
            problem_solving = ?,
            project_complexity = ?,
            consistency = ?,
            projects_completed = ?,
            daily_exp_earned = ?,
            last_exp_date = CURDATE(),
            last_active_date = CURDATE(),
            updated_at = NOW()
          WHERE user_id = ?
        `, [
          newTotalExp,
          newAbilities.technicalProficiency,
          newAbilities.learningVelocity,
          newAbilities.problemSolving,
          newAbilities.projectComplexity,
          newAbilities.consistency,
          newProjectsCompleted,
          newDailyExp,
          userId
        ]);

        // 记录经验获得
        if (expEarned > 0) {
            await db.query(`
            INSERT INTO exp_transactions (
                user_id, project_id, exp_amount, exp_type, calculation_details, ability_changes, description
            ) VALUES (?, ?, ?, 'project_completion', ?, ?, ?)
            `, [
            userId, projectId, expEarned,
            JSON.stringify({
                baseScore: 100,
                difficultyMultiplier: completion.projectDifficulty,
                qualityScore: completion.completionQuality,
                timeEfficiency: completion.timeEfficiency,
                independenceScore: completion.independenceScore,
                isRepeat,
                cheatCheck
            }),
            JSON.stringify({
                before: {
                technicalProficiency: currentAbilities.technical_proficiency,
                learningVelocity: currentAbilities.learning_velocity,
                problemSolving: currentAbilities.problem_solving,
                projectComplexity: currentAbilities.project_complexity,
                consistency: currentAbilities.consistency
                },
                after: newAbilities
            }),
            `完成项目: ${project.title}`
            ]);
        }

        // 检查升级
        const levelUpCheck = levelSystem.checkLevelUp(
          userId,
          currentAbilities.level,
          newAbilities,
          { totalExp: newTotalExp, projectsCompleted: newProjectsCompleted }
        );

        let leveledUp = false;
        if (levelUpCheck.canLevelUp) {
          await db.query(`
            UPDATE user_abilities SET level = ? WHERE user_id = ?
          `, [levelUpCheck.nextLevel, userId]);

          // 升级奖励经验
          const levelUpBonus = levelUpCheck.nextLevel * 50;
          await db.query(`
            UPDATE user_abilities SET total_exp = total_exp + ? WHERE user_id = ?
          `, [levelUpBonus, userId]);

          await db.query(`
            INSERT INTO exp_transactions (
              user_id, exp_amount, exp_type, description
            ) VALUES (?, ?, 'achievement', ?)
          `, [userId, levelUpBonus, `升级到 Lv.${levelUpCheck.nextLevel}`]);

          leveledUp = true;
        }

        await db.query('COMMIT');

        res.json({
          success: true,
          data: {
            expEarned,
            newAbilities,
            leveledUp,
            newLevel: leveledUp ? levelUpCheck.nextLevel : currentAbilities.level,
            cheatWarning: cheatCheck.isSuspicious ? cheatCheck.cheatType : null
          }
        });

      } catch (error) {
        await db.query('ROLLBACK');
        throw error;
      }

    } catch (error) {
      console.error('记录项目完成失败:', error);
      res.status(500).json({ success: false, error: '服务器错误' });
    }
  });

  // ==================== 项目推荐 API ====================

  // 获取推荐项目
  app.get('/api/users/:userId/recommended-projects', async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const db = getDB();

      // 获取用户能力档案
      const [abilities] = await db.query(`
        SELECT * FROM user_abilities WHERE user_id = ?
      `, [userId]);

      if ((abilities as any[]).length === 0) {
        return res.status(400).json({ success: false, error: '用户等级信息不存在' });
      }

      const userAbilities = (abilities as any[])[0];

      // 获取已完成项目
      const [completedProjects] = await db.query(`
        SELECT project_id FROM project_completions WHERE user_id = ?
      `, [userId]);

      const completedIds = (completedProjects as any[]).map(p => p.project_id);

      // 计算推荐难度范围
      const avgAbility = (
        userAbilities.technical_proficiency +
        userAbilities.learning_velocity +
        userAbilities.problem_solving +
        userAbilities.project_complexity +
        userAbilities.consistency
      ) / 5;

      let minDifficulty = Math.max(1.0, userAbilities.level * 0.3);
      let maxDifficulty = Math.min(5.0, userAbilities.level * 0.6 + avgAbility / 200);

      // 根据能力值微调
      if (avgAbility > 600) {
        maxDifficulty += 0.5;
      }
      if (avgAbility < 200) {
        maxDifficulty -= 0.3;
      }

      // 查询推荐项目
      const excludeIds = completedIds.length > 0 ? completedIds.join(',') : '0';
      const [recommendedProjects] = await db.query(`
        SELECT
          p.*,
          COALESCE(p.difficulty_level, 1.0) as difficulty,
          COALESCE(p.estimated_hours, 2) as estimated_hours
        FROM projects p
        WHERE p.required_level <= ?
          AND COALESCE(p.difficulty_level, 1.0) BETWEEN ? AND ?
          AND p.id NOT IN (${excludeIds})
          AND p.status = 'published'
        ORDER BY
          ABS(COALESCE(p.difficulty_level, 1.0) - ?) ASC,
          p.views DESC
        LIMIT 10
      `, [userAbilities.level, minDifficulty, maxDifficulty, (minDifficulty + maxDifficulty) / 2]);

      res.json({
        success: true,
        data: {
          projects: recommendedProjects,
          reasoning: `基于您的等级 ${userAbilities.level} 和综合能力 ${Math.round(avgAbility)}，推荐难度 ${minDifficulty.toFixed(1)}-${maxDifficulty.toFixed(1)} 的项目`,
          userStats: {
            level: userAbilities.level,
            avgAbility: Math.round(avgAbility),
            completedCount: completedIds.length
          }
        }
      });

    } catch (error) {
      console.error('获取推荐项目失败:', error);
      res.status(500).json({ success: false, error: '服务器错误' });
    }
  });

  // ==================== 排行榜 API ====================

  // 获取等级排行榜
  app.get('/api/leaderboard', async (req, res) => {
    try {
      const type = req.query.type as string || 'level'; // level, exp, projects
      const limit = parseInt(req.query.limit as string) || 50;

      const db = getDB();

      let orderBy = 'ua.level DESC, ua.total_exp DESC';
      if (type === 'exp') {
        orderBy = 'ua.total_exp DESC';
      } else if (type === 'projects') {
        orderBy = 'ua.projects_completed DESC';
      }

      const [leaderboard] = await db.query(`
        SELECT
          u.id,
          u.username,
          u.avatar,
          ua.level,
          ua.total_exp,
          ua.projects_completed,
          ua.technical_proficiency,
          ua.learning_velocity,
          ua.problem_solving,
          ua.project_complexity,
          ua.consistency,
          lc.level_name
        FROM user_abilities ua
        JOIN users u ON ua.user_id = u.id
        LEFT JOIN level_configs lc ON ua.level = lc.level
        ORDER BY ${orderBy}
        LIMIT ?
      `, [limit]);

      res.json({
        success: true,
        data: leaderboard
      });

    } catch (error) {
      console.error('获取排行榜失败:', error);
      res.status(500).json({ success: false, error: '服务器错误' });
    }
  });

  // ==================== 管理员 API ====================

  // 获取防作弊日志
  app.get('/api/admin/anti-cheat-logs', async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;

      const db = getDB();

      const [logs] = await db.query(`
        SELECT
          acl.*,
          u.username,
          p.title as project_title
        FROM anti_cheat_logs acl
        JOIN users u ON acl.user_id = u.id
        LEFT JOIN projects p ON acl.project_id = p.id
        ORDER BY acl.created_at DESC
        LIMIT ? OFFSET ?
      `, [limit, offset]);

      const [total] = await db.query(`
        SELECT COUNT(*) as count FROM anti_cheat_logs
      `);

      res.json({
        success: true,
        data: {
          logs,
          pagination: {
            page,
            limit,
            total: (total as any[])[0].count,
            totalPages: Math.ceil((total as any[])[0].count / limit)
          }
        }
      });

    } catch (error) {
      console.error('获取防作弊日志失败:', error);
      res.status(500).json({ success: false, error: '服务器错误' });
    }
  });
}
