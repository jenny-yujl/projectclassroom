# 创建学习地图模板故障排查指南

## 问题：点击"保存"后显示"创建失败"

我已经更新了代码以显示详细的错误信息。请按以下步骤排查问题：

## 步骤1：重启服务

修改了后端代码后，需要重启服务：

```bash
# 停止当前服务（Ctrl+C）
# 然后重新启动
npm run dev
```

## 步骤2：检查数据库表

确认数据库表已经创建：

```bash
mysql -u root -p your_database < database_learning_map_templates.sql
```

验证表是否存在：

```sql
USE your_database;
SHOW TABLES LIKE 'learning_map_templates';
DESC learning_map_templates;
```

## 步骤3：测试创建功能

1. 打开浏览器开发者工具（F12）
2. 切换到 **Console** 标签
3. 进入管理员面板
4. 点击"创建模板"
5. 填写表单：
   - **标题**：测试地图（必填）
   - **学习目标类型**：选择一个（必填）
   - **主要技术领域**：选择一个（必填）
   - 其他字段可选

6. 点击"保存"
7. 查看控制台输出

## 步骤4：检查控制台日志

### 浏览器控制台应该显示：

```
提交数据: {title: '测试地图', goal_type: 'skill', ...}
请求URL: /api/admin/learning-maps/templates
响应状态: 200
```

如果显示错误，会看到：
```
错误详情: {error: '具体错误信息'}
```

### 服务器控制台应该显示：

```
[管理员] 收到创建模板请求
[管理员] 请求体: {...}
[权限检查] X-Admin-Key: admin-secret-key
[权限检查] 验证结果: true
[管理员] 开始执行数据库插入...
[管理员] 数据库插入成功，模板ID: 1
[管理员] 创建地图模板成功: 1 - 测试地图
```

## 常见错误及解决方法

### 错误1：权限验证失败

**错误信息**：`Forbidden: Admin access required`

**解决方法**：
检查管理员密钥是否正确。默认是 `admin-secret-key`。

### 错误2：数据库表不存在

**错误信息**：`Table 'database.learning_map_templates' doesn't exist`

**解决方法**：
```bash
mysql -u root -p your_database < database_learning_map_templates.sql
```

### 错误3：缺少必填字段

**错误信息**：`Missing required fields: title, goal_type, primary_domain`

**解决方法**：
确保填写了：
- 标题
- 学习目标类型
- 主要技术领域

### 错误4：数据库连接失败

**错误信息**：`connect ECONNREFUSED` 或 `ER_ACCESS_DENIED_ERROR`

**解决方法**：
1. 检查数据库是否运行：
   ```bash
   # Windows
   net start mysql

   # macOS/Linux
   sudo systemctl start mysql
   ```

2. 检查 `.env` 文件中的数据库配置：
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=your_database
   ```

### 错误5：字段长度超限

**错误信息**：`Data too long for column 'xxx'`

**解决方法**：
检查输入的内容长度是否合理。

## 步骤5：使用API直接测试

如果前端仍有问题，可以直接用curl测试后端API：

```bash
curl -X POST http://localhost:3000/api/admin/learning-maps/templates \
  -H "Content-Type: application/json" \
  -H "X-Admin-Key: admin-secret-key" \
  -d '{
    "title": "测试模板",
    "goal_type": "skill",
    "primary_domain": "frontend",
    "status": "draft"
  }'
```

成功的响应：
```json
{
  "success": true,
  "data": {
    "id": 1,
    "title": "测试模板",
    ...
  }
}
```

## 步骤6：检查网络请求

在浏览器开发者工具中：

1. 切换到 **Network** 标签
2. 点击"保存"按钮
3. 找到对 `/api/admin/learning-maps/templates` 的请求
4. 查看：
   - **Request Headers**：是否包含 `X-Admin-Key: admin-secret-key`
   - **Request Payload**：数据是否正确
   - **Response**：服务器返回的错误信息

## 仍然无法解决？

请提供以下信息：

1. **浏览器控制台的完整错误日志**
2. **服务器控制台的完整输出**
3. **Network 标签中的请求详情截图**
4. **你填写的表单数据**

这样我可以更准确地帮你定位问题。

## 快速检查清单

- [ ] 服务已重启
- [ ] 数据库表已创建
- [ ] 数据库连接正常
- [ ] 浏览器控制台已打开
- [ ] 必填字段已填写（标题、学习目标、技术领域）
- [ ] 检查了服务器和浏览器的控制台日志
- [ ] 管理员密钥正确（默认 `admin-secret-key`）
