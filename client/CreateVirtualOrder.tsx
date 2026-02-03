import React, { useState, useEffect } from 'react';
import { Layout, Form, Input, Select, Button, Upload, Radio, message, Breadcrumb, Typography } from 'antd';
import { PlusOutlined, UploadOutlined } from '@ant-design/icons';
import RichTextEditor from './components/RichTextEditor';

const { Header, Content, Sider } = Layout;
const { Title } = Typography;
const { Option } = Select;

const CreateVirtualOrder: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);

  // Load user
  const [user, setUser] = useState<any>(null);
  React.useEffect(() => {
    const storedUser = localStorage.getItem('project_classroom_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    
    // Check for ID in URL
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (id) {
      setOrderId(id);
    }
  }, []);

  // Fetch order details if editing
  React.useEffect(() => {
    if (orderId && user) {
       fetchOrderDetails(orderId);
    }
  }, [orderId, user]);

  const fetchOrderDetails = async (id: string) => {
    try {
      const res = await fetch(`/api/virtual-orders/${id}`, {
        headers: { 'x-user-id': user?.id?.toString() || '' }
      });
      if (res.ok) {
        const data = await res.json();
        form.setFieldsValue(data);
      } else {
        message.error('加载工单详情失败');
      }
    } catch (error) {
      console.error(error);
    }
  };

  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    'x-user-id': user?.id?.toString() || ''
  });

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      // Map form values to API payload
      const payload = {
        title: values.title,
        template: values.template,
        cover_image: values.cover_image, // In real app, this would be upload result URL
        requirement: values.requirement,
        industry: values.industry,
        product_category: values.product_category,
        unit: values.unit
      };

      const url = orderId ? `/api/virtual-orders/${orderId}` : '/api/virtual-orders';
      const method = orderId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method: method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        message.success(orderId ? '更新成功！' : '创建成功！');
        // Redirect or clear form
        setTimeout(() => window.close(), 1000); // Close tab or redirect
      } else {
        const data = await res.json();
        message.error(data.error || (orderId ? '更新失败' : '创建失败'));
      }
    } catch (error) {
      console.error(error);
      message.error('网络错误');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout style={{ minHeight: '100vh', background: '#f5f5f5' }}>
      <Sider width={200} theme="light" style={{ borderRight: '1px solid #f0f0f0' }}>
        <div style={{ padding: '20px', fontSize: '18px', fontWeight: 'bold' }}>AI智能创作平台</div>
        <div style={{ padding: '0 16px' }}>
          <div style={{ color: '#999', marginBottom: '8px' }}>内容</div>
          <div style={{ background: '#e6f7ff', color: '#1890ff', padding: '10px 16px', borderRadius: '4px', cursor: 'pointer' }}>活动</div>
        </div>
      </Sider>
      
      <Layout style={{ padding: '0 24px 24px' }}>
        <div style={{ margin: '16px 0' }}>
          <Breadcrumb items={[
            { title: '活动列表' },
            { title: '创建内容' }
          ]} />
        </div>
        
        <Content style={{ background: '#fff', padding: 24, margin: 0, minHeight: 280, borderRadius: '8px' }}>
          <Title level={3} style={{ marginBottom: '32px' }}>创建虚拟工单</Title>
          
          <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
            initialValues={{ unit: '1' }}
            style={{ maxWidth: '1000px' }}
          >
            <Form.Item name="template" label="虚拟工单模板">
              <Select placeholder="请选择">
                <Option value="template1">通用模板</Option>
                <Option value="template2">电商模板</Option>
              </Select>
            </Form.Item>

            <Form.Item name="cover_image" label="虚拟工单封面图">
              <Upload listType="picture-card" maxCount={1} action="/api/upload" showUploadList={{ showPreviewIcon: false }}>
                <div>
                  <PlusOutlined />
                  <div style={{ marginTop: 8 }}>上传图片</div>
                </div>
              </Upload>
              <div style={{ color: '#999', fontSize: '12px' }}>文件仅支持JPG/PNG/GIF格式，建议比例16:9，单张不超过2M</div>
            </Form.Item>

            <Form.Item label="虚拟工单需求" required>
              <Form.Item name="requirement" noStyle rules={[{ required: true, message: '请输入内容要求' }]}>
                <RichTextEditor />
              </Form.Item>
            </Form.Item>

            <Form.Item name="industry" label="行业分类" rules={[{ required: true, message: '请选择行业分类' }]}>
              <Select placeholder="请选择">
                <Option value="ecommerce">电子商务</Option>
                <Option value="education">教育培训</Option>
                <Option value="finance">金融服务</Option>
              </Select>
            </Form.Item>

            <Form.Item name="product_category" label="岗位分类" rules={[{ required: true, message: '请选择岗位分类' }]}>
               <Select placeholder="请选择">
                <Option value="operation">运营</Option>
                <Option value="design">设计</Option>
                <Option value="develop">开发</Option>
              </Select>
            </Form.Item>

            <Form.Item name="title" label="虚拟工单名称" rules={[{ required: true, message: '请输入虚拟工单名称' }]}>
              <Input placeholder="请输入虚拟工单名称" />
            </Form.Item>
            
            <Form.Item name="level" label="虚拟工单等级" rules={[{ required: true }]}>
               <Select placeholder="不限等级">
                 <Option value="L1">L1</Option>
                 <Option value="L2">L2</Option>
               </Select>
            </Form.Item>

            <Form.Item name="unit" label="单价/稿件" rules={[{ required: true }]}>
              <Radio.Group>
                <Radio value="1">1技能币</Radio>
                <Radio value="2">2技能币</Radio>
                <Radio value="3">3技能币</Radio>
                <Radio value="other">其他</Radio>
              </Radio.Group>
            </Form.Item>

            <Form.Item style={{ marginTop: '40px' }}>
              <Button type="primary" htmlType="submit" size="large" loading={loading} style={{ background: '#722ed1', borderColor: '#722ed1', padding: '0 40px' }}>
                保存
              </Button>
              <Button size="large" style={{ marginLeft: '16px', padding: '0 40px' }} onClick={() => window.close()}>
                取消
              </Button>
            </Form.Item>
          </Form>
        </Content>
      </Layout>
    </Layout>
  );
};

export default CreateVirtualOrder;
