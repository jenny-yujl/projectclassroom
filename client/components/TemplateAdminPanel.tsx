import React, { useState, useEffect } from 'react';
import {
  Form,
  Input,
  Select,
  InputNumber,
  Button,
  Table,
  Modal,
  message,
  Tag,
  Space,
  Popconfirm,
  Card,
  Switch,
  Divider,
  Transfer
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  SaveOutlined,
  StarOutlined
} from '@ant-design/icons';

const { TextArea } = Input;
const { Option } = Select;

interface Template {
  id: number;
  title: string;
  description: string;
  goal_type: string;
  primary_domain: string;
  secondary_domains?: string | string[];
  difficulty_level: string;
  project_count: number;
  estimated_hours: number;
  status: string;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

interface Project {
  id: number;
  title: string;
}

interface Tag {
  id: number;
  name: string;
  category: string;
}

const TemplateAdminPanel: React.FC = () => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [projectModalVisible, setProjectModalVisible] = useState(false);
  const [tagModalVisible, setTagModalVisible] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [form] = Form.useForm();
  const [projectForm] = Form.useForm();

  const adminKey = 'admin-secret-key'; // 实际使用中应该从配置或登录状态获取

  useEffect(() => {
    fetchTemplates();
    fetchProjects();
    fetchTags();
  }, []);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      console.log('[管理员面板] 开始获取模板列表...');
      console.log('[管理员面板] 使用管理员密钥:', adminKey);
      const response = await fetch('/api/admin/learning-maps/templates', {
        headers: { 'X-Admin-Key': adminKey }
      });
      console.log('[管理员面板] 模板API响应状态:', response.status);

      if (response.ok) {
        const result = await response.json();
        console.log('[管理员面板] 获取到模板数量:', result.data?.length || 0);
        setTemplates(result.data || []);
      } else {
        const errorText = await response.text();
        console.error('[管理员面板] 获取模板失败:', response.status, errorText);
        message.error(`获取模板列表失败: ${response.status} ${errorText.substring(0, 100)}`);
      }
    } catch (error) {
      console.error('[管理员面板] 获取模板异常:', error);
      message.error('获取模板列表失败，请检查网络连接和后端服务');
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      console.log('[管理员面板] 开始获取项目列表...');
      const response = await fetch('/api/projects');
      console.log('[管理员面板] 项目API响应状态:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('[管理员面板] 获取到项目数量:', data.length);
        setProjects(data);
      } else {
        const errorText = await response.text();
        console.error('[管理员面板] 获取项目失败:', response.status, errorText);
        message.error(`获取项目列表失败: ${response.status}`);
      }
    } catch (error) {
      console.error('[管理员面板] 获取项目异常:', error);
      message.error('获取项目列表失败，请检查网络连接');
    }
  };

  const fetchTags = async () => {
    try {
      console.log('[管理员面板] 开始获取标签列表...');
      const response = await fetch('/api/tags');
      console.log('[管理员面板] 标签API响应状态:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('[管理员面板] 获取到标签数量:', data.length);
        setTags(data);
      } else {
        const errorText = await response.text();
        console.error('[管理员面板] 获取标签失败:', response.status, errorText);
        message.error(`获取标签列表失败: ${response.status}`);
      }
    } catch (error) {
      console.error('[管理员面板] 获取标签异常:', error);
      message.error('获取标签列表失败，请检查网络连接');
    }
  };

  const handleCreate = () => {
    setEditingTemplate(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (template: Template) => {
    setEditingTemplate(template);
    let secondaryDomains = [];
    try {
      if (template.secondary_domains) {
        secondaryDomains = typeof template.secondary_domains === 'string'
          ? JSON.parse(template.secondary_domains)
          : template.secondary_domains;
      }
    } catch (e) {
      console.error('Failed to parse secondary_domains:', e);
    }
    form.setFieldsValue({
      ...template,
      secondary_domains: secondaryDomains
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      const response = await fetch(`/api/admin/learning-maps/templates/${id}`, {
        method: 'DELETE',
        headers: { 'X-Admin-Key': adminKey }
      });

      if (response.ok) {
        message.success('删除成功');
        fetchTemplates();
      } else {
        message.error('删除失败');
      }
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const url = editingTemplate
        ? `/api/admin/learning-maps/templates/${editingTemplate.id}`
        : '/api/admin/learning-maps/templates';

      const method = editingTemplate ? 'PUT' : 'POST';

      console.log('提交数据:', values);
      console.log('请求URL:', url);

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Key': adminKey
        },
        body: JSON.stringify(values)
      });

      console.log('响应状态:', response.status);

      if (response.ok) {
        const result = await response.json();
        console.log('创建/更新成功:', result);
        message.success(editingTemplate ? '更新成功' : '创建成功');
        setModalVisible(false);
        form.resetFields();
        fetchTemplates();
      } else {
        const errorText = await response.text();
        console.error('错误响应原始内容:', errorText);

        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch (e) {
          errorData = { error: errorText };
        }

        console.error('错误详情:', errorData);

        const errorMsg = errorData.details || errorData.message || errorData.error || '未知错误';
        const errorCode = errorData.code ? ` (错误码: ${errorData.code})` : '';

        message.error(`${editingTemplate ? '更新' : '创建'}失败: ${errorMsg}${errorCode}`, 5);
      }
    } catch (error) {
      console.error('提交错误:', error);
      message.error(`提交失败: ${error instanceof Error ? error.message : '未知错误'}`, 5);
    }
  };

  const handleManageProjects = (templateId: number) => {
    setSelectedTemplateId(templateId);
    setProjectModalVisible(true);
  };

  const handleManageTags = (templateId: number) => {
    setSelectedTemplateId(templateId);
    setTagModalVisible(true);
  };

  const handleTogglePublish = async (template: Template) => {
    try {
      const newStatus = template.status === 'published' ? 'draft' : 'published';

      const response = await fetch(`/api/admin/learning-maps/templates/${template.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Key': adminKey
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (response.ok) {
        message.success(`${newStatus === 'published' ? '已发布' : '已设为草稿'}`);
        fetchTemplates();
      } else {
        const errorData = await response.json().catch(() => ({ error: '未知错误' }));
        message.error(`状态切换失败: ${errorData.error}`);
      }
    } catch (error) {
      console.error('Toggle publish error:', error);
      message.error('状态切换失败');
    }
  };

  const handleAddProjects = async () => {
    try {
      const values = await projectForm.validateFields();

      const response = await fetch(
        `/api/admin/learning-maps/templates/${selectedTemplateId}/projects`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Key': adminKey
          },
          body: JSON.stringify(values)
        }
      );

      if (response.ok) {
        message.success('添加项目成功');
        projectForm.resetFields();
        fetchTemplates();
      } else {
        message.error('添加项目失败');
      }
    } catch (error) {
      console.error('Add project error:', error);
    }
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 60
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      width: 200
    },
    {
      title: '学习目标',
      dataIndex: 'goal_type',
      key: 'goal_type',
      width: 100,
      render: (type: string) => {
        const labels: Record<string, string> = {
          career: '求职导向',
          skill: '技能提升',
          interest: '兴趣探索',
          certification: '认证考试',
          portfolio: '作品集'
        };
        return <Tag color="blue">{labels[type] || type}</Tag>;
      }
    },
    {
      title: '技术领域',
      dataIndex: 'primary_domain',
      key: 'primary_domain',
      width: 100
    },
    {
      title: '难度',
      dataIndex: 'difficulty_level',
      key: 'difficulty_level',
      width: 80
    },
    {
      title: '项目数',
      dataIndex: 'project_count',
      key: 'project_count',
      width: 80
    },
    {
      title: '预估时长',
      dataIndex: 'estimated_hours',
      key: 'estimated_hours',
      width: 100,
      render: (hours: number) => `${hours}h`
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => {
        const colors: Record<string, string> = {
          draft: 'default',
          published: 'success',
          archived: 'warning'
        };
        return <Tag color={colors[status]}>{status}</Tag>;
      }
    },
    {
      title: '精选',
      dataIndex: 'is_featured',
      key: 'is_featured',
      width: 80,
      render: (featured: boolean) =>
        featured ? <StarOutlined style={{ color: '#faad14' }} /> : null
    },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right' as const,
      width: 350,
      render: (_: any, record: Template) => (
        <Space size="small">
          <Button
            type={record.status === 'published' ? 'default' : 'primary'}
            size="small"
            onClick={() => handleTogglePublish(record)}
            style={{
              background: record.status === 'published' ? undefined : '#52c41a',
              borderColor: record.status === 'published' ? undefined : '#52c41a',
              color: record.status === 'published' ? undefined : '#fff'
            }}
          >
            {record.status === 'published' ? '取消发布' : '发布'}
          </Button>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Button
            type="link"
            size="small"
            onClick={() => handleManageProjects(record.id)}
          >
            项目
          </Button>
          <Button
            type="link"
            size="small"
            onClick={() => handleManageTags(record.id)}
          >
            标签
          </Button>
          <Popconfirm
            title="确定要删除这个模板吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card
        title="学习地图模板管理"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
            创建模板
          </Button>
        }
      >
        <Table
          columns={columns}
          dataSource={templates}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1400 }}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      {/* 创建/编辑模板弹窗 */}
      <Modal
        title={editingTemplate ? '编辑模板' : '创建模板'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={handleSubmit}
        width={800}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label="标题"
            name="title"
            rules={[{ required: true, message: '请输入标题' }]}
          >
            <Input placeholder="例如：前端工程师求职路线" />
          </Form.Item>

          <Form.Item label="描述" name="description">
            <TextArea rows={4} placeholder="详细描述这个学习地图..." />
          </Form.Item>

          <Form.Item label="封面图片URL" name="cover_image">
            <Input placeholder="/images/templates/example.jpg" />
          </Form.Item>

          <Form.Item
            label="学习目标类型"
            name="goal_type"
            rules={[{ required: true, message: '请选择学习目标类型' }]}
          >
            <Select placeholder="选择学习目标">
              <Option value="career">求职导向</Option>
              <Option value="skill">技能提升</Option>
              <Option value="interest">兴趣探索</Option>
              <Option value="certification">认证考试</Option>
              <Option value="portfolio">作品集建设</Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="主要技术领域"
            name="primary_domain"
            rules={[{ required: true, message: '请选择主要技术领域' }]}
          >
            <Select placeholder="选择技术领域">
              <Option value="frontend">前端开发</Option>
              <Option value="backend">后端开发</Option>
              <Option value="fullstack">全栈开发</Option>
              <Option value="ai">AI/机器学习</Option>
              <Option value="data">数据科学</Option>
              <Option value="mobile">移动开发</Option>
              <Option value="game">游戏开发</Option>
            </Select>
          </Form.Item>

          <Form.Item label="次要技术领域" name="secondary_domains">
            <Select mode="tags" placeholder="可输入多个领域" />
          </Form.Item>

          <Form.Item label="难度等级" name="difficulty_level">
            <Input placeholder="例如：L2-L4 或 L3" />
          </Form.Item>

          <Form.Item label="学习目标" name="learning_objectives">
            <TextArea
              rows={4}
              placeholder="• 掌握核心技能&#10;• 完成实战项目&#10;..."
            />
          </Form.Item>

          <Form.Item label="前置要求" name="prerequisites">
            <TextArea
              rows={3}
              placeholder="• 基本的编程概念&#10;• 熟悉命令行操作&#10;..."
            />
          </Form.Item>

          <Form.Item label="适合人群" name="target_audience">
            <TextArea
              rows={3}
              placeholder="• 计算机专业学生&#10;• 转行学习者&#10;..."
            />
          </Form.Item>

          <Form.Item label="预估总时长（小时）" name="estimated_hours">
            <InputNumber min={1} max={1000} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item label="状态" name="status" initialValue="draft">
            <Select>
              <Option value="draft">草稿</Option>
              <Option value="published">已发布</Option>
              <Option value="archived">已归档</Option>
            </Select>
          </Form.Item>

          <Form.Item label="设为精选" name="is_featured" valuePropName="checked">
            <Switch />
          </Form.Item>

          <Form.Item label="展示顺序" name="publish_order" initialValue={0}>
            <InputNumber min={0} max={100} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 管理项目弹窗 */}
      <Modal
        title="管理模板项目"
        open={projectModalVisible}
        onCancel={() => setProjectModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form form={projectForm} layout="vertical" onFinish={handleAddProjects}>
          <Form.Item
            label="选择项目"
            name="project_id"
            rules={[{ required: true, message: '请选择项目' }]}
          >
            <Select placeholder="选择一个项目" showSearch optionFilterProp="children">
              {projects.map(project => (
                <Option key={project.id} value={project.id}>
                  {project.title}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="顺序"
            name="sequence_order"
            rules={[{ required: true, message: '请输入顺序' }]}
          >
            <InputNumber min={1} max={100} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item label="是否可选" name="is_optional" valuePropName="checked">
            <Switch />
          </Form.Item>

          <Form.Item label="学习目标" name="learning_objectives">
            <TextArea rows={3} placeholder="该项目在学习路径中要达成的目标..." />
          </Form.Item>

          <Form.Item label="预估时长（小时）" name="estimated_hours">
            <InputNumber min={1} max={200} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
              添加项目
            </Button>
          </Form.Item>
        </Form>

        <Divider />
        <p style={{ color: '#999', fontSize: 12 }}>
          提示：也可以使用批量添加API一次性添加多个项目
        </p>
      </Modal>

      {/* 管理标签弹窗 */}
      <Modal
        title="管理模板标签"
        open={tagModalVisible}
        onCancel={() => setTagModalVisible(false)}
        footer={null}
        width={600}
      >
        <p style={{ marginBottom: 16, color: '#666' }}>
          选择与该学习地图相关的技术标签
        </p>
        <div style={{ maxHeight: 400, overflowY: 'auto' }}>
          {tags.map(tag => (
            <Tag
              key={tag.id}
              style={{ margin: 4, cursor: 'pointer' }}
              color="blue"
            >
              {tag.name}
            </Tag>
          ))}
        </div>
        <Divider />
        <p style={{ color: '#999', fontSize: 12 }}>
          提示：使用批量添加API可以同时关联多个标签并设置主标签和相关度
        </p>
      </Modal>
    </div>
  );
};

export default TemplateAdminPanel;
