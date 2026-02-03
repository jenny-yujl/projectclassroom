// 用户等级升级系统 - 核心算法实现
// 基于 ProjectClassroom 现有架构

interface ProjectCompletion {
  projectId: number;
  userId: number;
  completionQuality: number;    // AI评估的完成质量 (0-1)
  timeEfficiency: number;       // 时间效率 (0-2)
  independenceScore: number;    // 独立完成度 (0-1.5)
  projectDifficulty: number;    // 项目难度系数 (1-5)
  totalMessages: number;        // 与AI助教的总消息数
  hintRequests: number;         // 提示请求次数
  directAnswers: number;        // 直接要答案次数
  actualDuration: number;       // 实际用时(分钟)
  expectedDuration: number;     // 预期用时(分钟)
}

interface UserAbilities {
  technicalProficiency: number;  // 技术熟练度 (0-1000)
  learningVelocity: number;      // 学习速度 (0-1000)
  problemSolving: number;        // 问题解决力 (0-1000)
  projectComplexity: number;     // 项目复杂度 (0-1000)
  consistency: number;           // 持续投入度 (0-1000)
}

class LevelUpgradeSystem {

  /**
   * 计算项目完成经验值
   * 核心公式: EXP = BaseScore × DifficultyMultiplier × QualityScore × TimeEfficiency × IndependenceScore × ConsistencyBonus
   */
  calculateProjectExp(completion: ProjectCompletion, userStats: any): number {
    const baseScore = 100;

    // 1. 难度系数 (1.0 ~ 5.0)
    const difficultyMultiplier = Math.max(1.0, Math.min(5.0, completion.projectDifficulty));

    // 2. 质量系数 (0.5 ~ 1.5) - 基于AI评估
    const qualityScore = Math.max(0.5, Math.min(1.5, 0.5 + completion.completionQuality));

    // 3. 时间效率系数 (0.7 ~ 1.3)
    let timeEfficiency = 1.0;
    if (completion.expectedDuration > 0) {
      const timeRatio = completion.actualDuration / completion.expectedDuration;
      if (timeRatio < 0.5) {
        // 完成太快，可能敷衍或作弊
        timeEfficiency = 0.7;
      } else if (timeRatio <= 1.2) {
        // 正常完成时间，给予奖励
        timeEfficiency = 1.0 + (1.2 - timeRatio) * 0.5; // 最高1.3
      } else if (timeRatio <= 3.0) {
        // 超时但合理
        timeEfficiency = 1.0;
      } else {
        // 严重超时
        timeEfficiency = 0.8;
      }
    }

    // 4. 独立性系数 (0.6 ~ 1.4) - 基于AI助教交互
    let independenceScore = 1.0;
    if (completion.totalMessages > 0) {
      const hintRatio = completion.hintRequests / completion.totalMessages;
      const directRatio = completion.directAnswers / completion.totalMessages;

      // 过度依赖提示降低分数
      if (hintRatio > 0.5) {
        independenceScore *= 0.8;
      }

      // 直接要答案严重降低分数
      if (directRatio > 0.2) {
        independenceScore *= 0.6;
      }

      // 适度提问给予奖励
      if (hintRatio > 0.1 && hintRatio <= 0.3 && directRatio <= 0.1) {
        independenceScore *= 1.2;
      }

      // 完全独立完成给予最高奖励
      if (completion.hintRequests === 0 && completion.directAnswers === 0) {
        independenceScore *= 1.4;
      }
    }

    // 5. 持续性加成 (1.0 ~ 1.2) - 基于用户学习习惯
    let consistencyBonus = 1.0;
    if (userStats.streakDays >= 7) {
      consistencyBonus = 1.1;
    }
    if (userStats.streakDays >= 30) {
      consistencyBonus = 1.2;
    }

    // 计算最终经验值
    const finalExp = Math.round(
      baseScore * difficultyMultiplier * qualityScore * timeEfficiency * independenceScore * consistencyBonus
    );

    return Math.max(10, finalExp); // 最低保证10经验
  }

  /**
   * 更新五维能力值
   * 采用加权平均 + 衰减机制
   */
  updateAbilities(
    currentAbilities: UserAbilities,
    completion: ProjectCompletion,
    daysSinceLastActive: number
  ): UserAbilities {

    // 计算本次项目的能力表现分数 (0-100)
    const projectScores = {
      technicalProficiency: this.calculateTechnicalScore(completion),
      learningVelocity: this.calculateLearningScore(completion),
      problemSolving: this.calculateProblemSolvingScore(completion),
      projectComplexity: completion.projectDifficulty * 20, // 难度直接转换
      consistency: this.calculateConsistencyScore(daysSinceLastActive)
    };

    // 衰减系数 - 长期不活跃会降低能力值
    const decayFactor = Math.max(0.95, 1 - daysSinceLastActive * 0.002);

    // 更新权重 - 新项目占5%，历史占95%
    const updateWeight = 0.05;
    const historyWeight = 0.95;

    return {
      technicalProficiency: Math.min(1000, Math.round(
        (currentAbilities.technicalProficiency * historyWeight + projectScores.technicalProficiency * updateWeight) * decayFactor
      )),
      learningVelocity: Math.min(1000, Math.round(
        (currentAbilities.learningVelocity * historyWeight + projectScores.learningVelocity * updateWeight) * decayFactor
      )),
      problemSolving: Math.min(1000, Math.round(
        (currentAbilities.problemSolving * historyWeight + projectScores.problemSolving * updateWeight) * decayFactor
      )),
      projectComplexity: Math.min(1000, Math.round(
        (currentAbilities.projectComplexity * historyWeight + projectScores.projectComplexity * updateWeight) * decayFactor
      )),
      consistency: Math.min(1000, Math.round(
        (currentAbilities.consistency * historyWeight + projectScores.consistency * updateWeight) * decayFactor
      ))
    };
  }

  /**
   * 防作弊检测
   */
  detectCheating(completion: ProjectCompletion, userHistory: any[]): {
    isSuspicious: boolean;
    cheatType: string | null;
    severity: 'low' | 'medium' | 'high';
    details: any;
  } {

    // 1. 时间异常检测
    if (completion.actualDuration < completion.expectedDuration * 0.3) {
      return {
        isSuspicious: true,
        cheatType: 'time_suspicious',
        severity: 'high',
        details: { actualTime: completion.actualDuration, expectedTime: completion.expectedDuration }
      };
    }

    // 2. 经验值刷取检测
    const todayCompletions = userHistory.filter(h =>
      this.isSameDay(new Date(h.completionTime), new Date())
    );

    if (todayCompletions.length > 5) {
      return {
        isSuspicious: true,
        cheatType: 'exp_farming',
        severity: 'medium',
        details: { todayCompletions: todayCompletions.length }
      };
    }

    // 3. AI滥用检测
    if (completion.directAnswers > completion.totalMessages * 0.5) {
      return {
        isSuspicious: true,
        cheatType: 'ai_abuse',
        severity: 'medium',
        details: {
          directAnswerRatio: completion.directAnswers / completion.totalMessages,
          totalMessages: completion.totalMessages
        }
      };
    }

    return {
      isSuspicious: false,
      cheatType: null,
      severity: 'low',
      details: {}
    };
  }

  /**
   * 检查升级条件
   */
  checkLevelUp(userId: number, currentLevel: number, abilities: UserAbilities, stats: any): {
    canLevelUp: boolean;
    nextLevel: number;
    missingRequirements: string[];
  } {

    const nextLevel = currentLevel + 1;
    if (nextLevel > 10) {
      return { canLevelUp: false, nextLevel: 10, missingRequirements: ['已达到最高等级'] };
    }

    // 从数据库获取升级要求 (这里用硬编码示例)
    const requirements = this.getLevelRequirements(nextLevel);
    const missingRequirements: string[] = [];

    // 检查经验值
    if (stats.totalExp < requirements.minExp) {
      missingRequirements.push(`需要 ${requirements.minExp - stats.totalExp} 经验值`);
    }

    // 检查项目完成数
    if (stats.projectsCompleted < requirements.minProjects) {
      missingRequirements.push(`需要完成 ${requirements.minProjects - stats.projectsCompleted} 个项目`);
    }

    // 检查五维能力
    Object.entries(requirements.minAbilities).forEach(([ability, minValue]) => {
      if (abilities[ability as keyof UserAbilities] < (minValue as number)) {
        missingRequirements.push(`${ability} 需要达到 ${minValue}`);
      }
    });

    // 特殊要求检查 (如验证项目、作品集等)
    if (requirements.specialRequirements) {
      // 这里可以添加特殊验证逻辑
    }

    return {
      canLevelUp: missingRequirements.length === 0,
      nextLevel,
      missingRequirements
    };
  }

  /**
   * 项目推荐算法
   * 基于用户等级和能力值推荐合适的项目
   */
  recommendProjects(userLevel: number, abilities: UserAbilities, completedProjects: number[]): {
    recommendedProjects: any[];
    reasoning: string;
  } {

    // 计算用户综合能力分数
    const avgAbility = Object.values(abilities).reduce((sum, val) => sum + val, 0) / 5;

    // 推荐难度范围
    let minDifficulty = Math.max(1.0, userLevel * 0.3);
    let maxDifficulty = Math.min(5.0, userLevel * 0.6 + avgAbility / 200);

    // 根据能力值微调
    if (avgAbility > 600) {
      maxDifficulty += 0.5; // 高能力用户可以挑战更难项目
    }

    if (avgAbility < 200) {
      maxDifficulty -= 0.3; // 低能力用户降低难度
    }

    // 这里应该查询数据库获取符合条件的项目
    // const projects = await this.getProjectsByDifficulty(minDifficulty, maxDifficulty, completedProjects);

    return {
      recommendedProjects: [], // 实际项目列表
      reasoning: `基于您的等级 ${userLevel} 和综合能力 ${Math.round(avgAbility)}，推荐难度 ${minDifficulty.toFixed(1)}-${maxDifficulty.toFixed(1)} 的项目`
    };
  }

  // 辅助方法
  private calculateTechnicalScore(completion: ProjectCompletion): number {
    return Math.min(100, completion.completionQuality * 80 + completion.projectDifficulty * 15);
  }

  private calculateLearningScore(completion: ProjectCompletion): number {
    const timeScore = completion.expectedDuration > 0 ?
      Math.max(20, 100 - (completion.actualDuration / completion.expectedDuration - 1) * 50) : 50;
    return Math.min(100, timeScore);
  }

  private calculateProblemSolvingScore(completion: ProjectCompletion): number {
    if (completion.totalMessages === 0) return 100; // 完全独立

    const helpRatio = (completion.hintRequests + completion.directAnswers) / completion.totalMessages;
    return Math.max(20, 100 - helpRatio * 60);
  }

  private calculateConsistencyScore(daysSinceLastActive: number): number {
    if (daysSinceLastActive === 0) return 100;
    if (daysSinceLastActive <= 1) return 90;
    if (daysSinceLastActive <= 3) return 70;
    if (daysSinceLastActive <= 7) return 50;
    return 30;
  }

  private isSameDay(date1: Date, date2: Date): boolean {
    return date1.toDateString() === date2.toDateString();
  }

  private getLevelRequirements(level: number): any {
    // 这里应该从数据库的 level_configs 表获取
    // 暂时返回硬编码数据
    const requirements = {
      1: { minExp: 0, minProjects: 0, minAbilities: {} },
      2: { minExp: 200, minProjects: 2, minAbilities: { technicalProficiency: 50, learningVelocity: 50 } },
      3: { minExp: 500, minProjects: 5, minAbilities: { technicalProficiency: 120, learningVelocity: 100 } },
      // ... 其他等级
    };

    return requirements[level as keyof typeof requirements] || requirements[1];
  }
}

export default LevelUpgradeSystem;