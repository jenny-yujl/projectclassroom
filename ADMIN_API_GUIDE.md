# 学习地图模板管理员接口文档

## 概述

本文档介绍如何使用管理员API来创建和管理学习地图模板。

## 权限验证

所有管理员接口都需要在请求头中包含管理员密钥：

```http
X-Admin-Key: your-admin-key
```

配置方式：
1. 在 `.env` 文件中设置：`ADMIN_KEY=your-secret-key`
2. 或在请求中使用默认值：`admin-secret-key`

## API接口列表

### 1. 创建地图模板

**POST** `/api/admin/learning-maps/templates`

创建一个新的学习地图模板。

**请求体：**
```json
{
  "title": "前端工程师求职路线",
  "description": "从HTML/CSS基础到React高级应用...",
  "cover_image": "/images/templates/frontend-career.jpg",
  "goal_type": "career",
  "primary_domain": "frontend",
  "secondary_domains": ["javascript", "react", "css"],
  "difficulty_level": "L2-L4",
  "learning_objectives": "• 掌握HTML/CSS/JavaScript核心语法\n• 熟练使用React框架...",
  "prerequisites": "• 基本的编程概念理解\n• 能够使用文本编辑器...",
  "target_audience": "• 计算机相关专业学生\n• 转行进入前端开发领域的学习者...",
  "estimated_hours": 120,
  "status": "draft",
  "is_featured": false,
  "publish_order": 1
}
```

**字段说明：**
- `title` (必填): 地图标题
- `description`: 详细描述
- `cover_image`: 封面图片URL
- `goal_type` (必填): 学习目标类型
  - `career`: 求职导向
  - `skill`: 技能提升
  - `interest`: 兴趣探索
  - `certification`: 认证考试
  - `portfolio`: 作品集建设
- `primary_domain` (必填): 主要技术领域 (frontend, backend, fullstack, ai, data, mobile, game等)
- `secondary_domains`: 次要技术领域（数组）
- `difficulty_level`: 难度等级范围 (如 "L1", "L2-L4", "L3-L5")
- `learning_objectives`: 学习目标描述（支持换行）
- `prerequisites`: 前置要求
- `target_audience`: 适合人群
- `estimated_hours`: 预估总学时
- `status`: 状态 (draft/published/archived)，默认draft
- `is_featured`: 是否精选，默认false
- `publish_order`: 展示顺序，数字越小越靠前

**响应：**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "title": "前端工程师求职路线",
    ...
  }
}
```

### 2. 更新地图模板

**PUT** `/api/admin/learning-maps/templates/:templateId`

更新现有的地图模板。

**请求体：** 可以只包含需要更新的字段
```json
{
  "status": "published",
  "is_featured": true,
  "estimated_hours": 150
}
```

### 3. 删除地图模板

**DELETE** `/api/admin/learning-maps/templates/:templateId`

删除指定的地图模板（级联删除关联的项目和标签）。

**响应：**
```json
{
  "success": true,
  "message": "Template \"前端工程师求职路线\" deleted successfully"
}
```

### 4. 为模板添加项目

**POST** `/api/admin/learning-maps/templates/:templateId/projects`

为地图模板添加单个项目。

**请求体：**
```json
{
  "project_id": 1,
  "sequence_order": 1,
  "is_optional": false,
  "learning_objectives": "掌握HTML5语义化标签和CSS3基础样式",
  "estimated_hours": 8
}
```

**字段说明：**
- `project_id` (必填): 项目ID
- `sequence_order` (必填): 在路径中的顺序（从1开始）
- `is_optional`: 是否为可选项目，默认false
- `learning_objectives`: 该项目的具体学习目标
- `estimated_hours`: 预估完成时间（小时）

### 5. 批量添加项目

**POST** `/api/admin/learning-maps/templates/:templateId/projects/batch`

批量为模板添加多个项目。

**请求体：**
```json
{
  "projects": [
    {
      "project_id": 1,
      "sequence_order": 1,
      "is_optional": false,
      "learning_objectives": "掌握HTML5语义化标签",
      "estimated_hours": 8
    },
    {
      "project_id": 2,
      "sequence_order": 2,
      "is_optional": false,
      "learning_objectives": "理解响应式设计原理",
      "estimated_hours": 10
    }
  ]
}
```

### 6. 从模板删除项目

**DELETE** `/api/admin/learning-maps/templates/:templateId/projects/:projectId`

从模板中移除指定项目。

### 7. 为模板添加标签

**POST** `/api/admin/learning-maps/templates/:templateId/tags`

为地图模板添加单个标签。

**请求体：**
```json
{
  "tag_id": 1,
  "relevance": 1.0,
  "is_primary": true
}
```

**字段说明：**
- `tag_id` (必填): 标签ID
- `relevance`: 相关度 (0-1)，默认1.0
- `is_primary`: 是否为主要标签，默认false

### 8. 批量添加标签

**POST** `/api/admin/learning-maps/templates/:templateId/tags/batch`

批量为模板添加多个标签。

**请求体：**
```json
{
  "tags": [
    { "tag_id": 1, "relevance": 1.0, "is_primary": true },
    { "tag_id": 2, "relevance": 0.8, "is_primary": false },
    { "tag_id": 3, "relevance": 0.8, "is_primary": false }
  ]
}
```

### 9. 从模板删除标签

**DELETE** `/api/admin/learning-maps/templates/:templateId/tags/:tagId`

从模板中移除指定标签。

### 10. 获取所有模板（包括草稿）

**GET** `/api/admin/learning-maps/templates?status=draft`

获取所有模板，包括草稿状态的模板。

**查询参数：**
- `status`: 可选，筛选特定状态的模板 (draft/published/archived)

## 完整示例：创建一个学习地图

### 步骤1：创建模板

```bash
curl -X POST http://localhost:3000/api/admin/learning-maps/templates \
  -H "Content-Type: application/json" \
  -H "X-Admin-Key: admin-secret-key" \
  -d '{
    "title": "Python全栈开发",
    "description": "从Python基础到Web全栈开发",
    "goal_type": "career",
    "primary_domain": "backend",
    "difficulty_level": "L1-L4",
    "estimated_hours": 200,
    "status": "draft"
  }'
```

假设返回的模板ID为 `7`。

### 步骤2：批量添加项目

```bash
curl -X POST http://localhost:3000/api/admin/learning-maps/templates/7/projects/batch \
  -H "Content-Type: application/json" \
  -H "X-Admin-Key: admin-secret-key" \
  -d '{
    "projects": [
      {
        "project_id": 10,
        "sequence_order": 1,
        "learning_objectives": "掌握Python基础语法",
        "estimated_hours": 20
      },
      {
        "project_id": 11,
        "sequence_order": 2,
        "learning_objectives": "学习Django框架",
        "estimated_hours": 40
      }
    ]
  }'
```

### 步骤3：批量添加标签

首先查询可用的标签ID（假设已知）：

```bash
curl -X POST http://localhost:3000/api/admin/learning-maps/templates/7/tags/batch \
  -H "Content-Type: application/json" \
  -H "X-Admin-Key: admin-secret-key" \
  -d '{
    "tags": [
      { "tag_id": 5, "relevance": 1.0, "is_primary": true },
      { "tag_id": 6, "relevance": 0.9, "is_primary": false }
    ]
  }'
```

### 步骤4：发布模板

```bash
curl -X PUT http://localhost:3000/api/admin/learning-maps/templates/7 \
  -H "Content-Type: application/json" \
  -H "X-Admin-Key: admin-secret-key" \
  -d '{
    "status": "published",
    "is_featured": true
  }'
```

## 使用Postman测试

1. 创建一个新的Collection
2. 在Collection级别添加Header：
   - Key: `X-Admin-Key`
   - Value: `admin-secret-key`
3. 导入上述API端点
4. 按照示例发送请求

## 注意事项

1. **权限管理**：当前的权限检查比较简单，生产环境应该实现完整的用户角色和权限系统
2. **数据验证**：在添加项目和标签前，确保它们在数据库中存在
3. **级联删除**：删除模板会自动删除关联的项目和标签关系
4. **状态管理**：
   - `draft`: 草稿状态，仅管理员可见
   - `published`: 已发布，用户可见
   - `archived`: 已归档，不显示
5. **触发器**：添加/删除项目会自动更新模板的 `project_count` 字段

## 常见问题

**Q: 如何找到项目ID和标签ID？**

A: 可以通过以下API查询：
- 项目列表：`GET /api/projects`
- 标签列表：`GET /api/tags`

**Q: 如何查看所有草稿模板？**

A: 使用管理员接口：`GET /api/admin/learning-maps/templates?status=draft`

**Q: 可以修改已发布模板的项目顺序吗？**

A: 可以，删除后重新添加，或者直接更新 `sequence_order` 字段。

**Q: 如何设置精选地图？**

A: 更新模板时设置 `is_featured: true` 和较小的 `publish_order` 值。
