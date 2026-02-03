# 学习地图模板功能 - 快速开始指南

## 🚀 功能概览

学习地图模板功能允许：
1. **用户**：浏览和选择官方精选的学习路径，一键创建个性化学习地图
2. **管理员**：创建和管理学习地图模板，为用户提供高质量的学习路径

## 📦 安装步骤

### 1. 初始化数据库

```bash
# 进入项目目录
cd F:\trae\projectclassroom

# 创建表结构
mysql -u root -p your_database < database_learning_map_templates.sql

# 插入示例数据
mysql -u root -p your_database < database_template_sample_data.sql
```

### 2. 配置环境变量（可选）

在 `.env` 文件中添加管理员密钥：

```env
ADMIN_KEY=your-custom-admin-key
```

如果不配置，默认使用 `admin-secret-key`。

### 3. 启动服务

```bash
npm run dev
```

## 👥 用户使用指南

### 浏览学习地图

1. 登录系统后，进入**学习地图**页面
2. 点击**"找地图"** Tab
3. 浏览为你推荐的学习地图

### 筛选地图

使用页面右上角的筛选器：
- **学习目标**：求职导向、技能提升、兴趣探索等
- **技术领域**：前端、后端、全栈、AI等
- **难度等级**：L1-L5

### 查看地图详情

1. 点击地图卡片上的**"查看详情"**按钮
2. 在弹窗中可以看到：
   - 📝 地图简介
   - 🎯 学习目标
   - 📋 前置要求
   - 👥 适合人群
   - 📚 完整的学习路径（项目列表）
   - 🏷️ 相关技术标签
   - 📊 使用统计（多少人在学、完成率）

### 使用学习地图

1. 在详情弹窗中，点击**"使用这个地图"**按钮
2. 系统会：
   - 删除你当前的学习地图（如果有）
   - 根据模板创建新的个人学习地图
   - 自动切换到"推荐项目"Tab
3. 开始学习第一个项目

## 🔧 管理员使用指南

### 方式1：使用API（推荐用于批量操作）

详细文档请查看 `ADMIN_API_GUIDE.md`

#### 快速示例：创建一个完整的学习地图

```bash
# 1. 创建模板
curl -X POST http://localhost:3000/api/admin/learning-maps/templates \
  -H "Content-Type: application/json" \
  -H "X-Admin-Key: admin-secret-key" \
  -d '{
    "title": "Node.js后端开发",
    "description": "从零到一掌握Node.js后端开发",
    "goal_type": "skill",
    "primary_domain": "backend",
    "difficulty_level": "L2-L4",
    "estimated_hours": 80,
    "status": "published",
    "is_featured": true
  }'

# 假设返回的template_id为8

# 2. 批量添加项目
curl -X POST http://localhost:3000/api/admin/learning-maps/templates/8/projects/batch \
  -H "Content-Type: application/json" \
  -H "X-Admin-Key: admin-secret-key" \
  -d '{
    "projects": [
      {"project_id": 15, "sequence_order": 1, "learning_objectives": "掌握Node.js基础", "estimated_hours": 10},
      {"project_id": 16, "sequence_order": 2, "learning_objectives": "学习Express框架", "estimated_hours": 15},
      {"project_id": 17, "sequence_order": 3, "learning_objectives": "数据库集成", "estimated_hours": 20}
    ]
  }'

# 3. 批量添加标签
curl -X POST http://localhost:3000/api/admin/learning-maps/templates/8/tags/batch \
  -H "Content-Type: application/json" \
  -H "X-Admin-Key: admin-secret-key" \
  -d '{
    "tags": [
      {"tag_id": 10, "relevance": 1.0, "is_primary": true},
      {"tag_id": 11, "relevance": 0.9, "is_primary": false}
    ]
  }'
```

### 方式2：使用管理界面

1. 访问管理员面板（需要添加到路由）
2. 点击**"创建模板"**
3. 填写模板信息
4. 保存后，点击**"项目"**按钮添加项目
5. 点击**"标签"**按钮添加标签
6. 将状态改为 `published` 发布

### 获取项目ID和标签ID

```bash
# 查看所有项目
curl http://localhost:3000/api/projects

# 查看所有标签
curl http://localhost:3000/api/tags
```

## 📊 示例数据说明

示例数据包含6个精选学习地图：

1. **前端工程师求职路线** (L2-L4, 120h)
   - 目标：求职导向
   - 领域：前端开发

2. **React进阶之路** (L3-L5, 80h)
   - 目标：技能提升
   - 领域：前端开发

3. **全栈开发完整路径** (L2-L5, 200h)
   - 目标：求职导向
   - 领域：全栈开发

4. **Python数据分析入门** (L1-L3, 60h)
   - 目标：技能提升
   - 领域：数据科学

5. **游戏开发入门之旅** (L1-L3, 90h)
   - 目标：兴趣探索
   - 领域：游戏开发

6. **AI应用开发实战** (L2-L4, 70h)
   - 目标：技能提升
   - 领域：AI

## 🎯 最佳实践

### 创建学习地图模板的建议

1. **标题要清晰**：明确说明学习目标和技术方向
2. **描述要详细**：让用户快速了解能学到什么
3. **难度要合理**：根据实际项目难度设置，不要虚高
4. **项目要循序渐进**：从简单到复杂，层层递进
5. **时长要准确**：基于实际完成时间估算
6. **标签要精准**：选择最相关的技术标签
7. **设置主标签**：将最核心的1-2个标签标记为主标签

### 推荐算法说明

系统会根据以下因素为用户推荐学习地图：

1. **兴趣匹配** (50%)：用户兴趣标签与地图标签的匹配度
2. **难度适配** (30%)：地图难度与用户当前等级的适配度
3. **热度** (10%)：地图的使用量和完成率
4. **精选加权** (10%)：官方精选的地图会得到额外加分

## 🔍 常见问题

### Q1: 用户使用模板后，原来的学习地图会怎样？

A: 会被删除。系统会删除旧的学习地图节点，基于新模板创建新的学习路径。

### Q2: 可以同时使用多个学习地图吗？

A: 当前版本每个用户同时只能有一个活跃的学习地图。

### Q3: 如何更新已发布的模板？

A: 使用PUT接口更新模板信息。已使用该模板的用户不会自动更新，除非他们重新选择使用该模板。

### Q4: 删除模板会影响已使用的用户吗？

A: 不会。删除模板只是删除模板本身，已创建的个人学习地图（`learning_maps`）不受影响。

### Q5: 如何让某个地图排在推荐列表前面？

A: 设置 `is_featured: true` 和较小的 `publish_order` 值（如1、2、3）。

### Q6: 标签的相关度（relevance）有什么作用？

A: 在推荐算法中，relevance 会影响标签匹配分数的计算，相关度高的标签权重更大。

## 📝 待办事项检查表

安装完成后，建议按以下步骤验证：

- [ ] 数据库表已创建
- [ ] 示例数据已插入
- [ ] 服务已启动
- [ ] 访问学习地图页面，能看到"找地图"Tab
- [ ] 能看到推荐的学习地图卡片
- [ ] 筛选器工作正常
- [ ] 能打开地图详情弹窗
- [ ] 能成功使用一个学习地图
- [ ] 管理员API可以创建/更新/删除模板
- [ ] 管理员可以为模板添加项目和标签

## 🆘 获取帮助

如遇到问题：

1. 检查控制台日志
2. 检查数据库连接
3. 确认API请求头包含正确的管理员密钥
4. 查看 `ADMIN_API_GUIDE.md` 获取详细的API文档

## 🎉 下一步

功能运行正常后，你可以：

1. 创建更多符合你业务需求的学习地图模板
2. 根据用户反馈优化推荐算法
3. 添加更多筛选维度（如学习时长、主题等）
4. 开发管理员前端界面，方便非技术人员管理模板
5. 添加用户评价和反馈功能
