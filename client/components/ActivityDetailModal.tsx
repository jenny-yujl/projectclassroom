import React, { useState, useEffect } from 'react';
import { Modal, Button, Steps, Input, Tag, Spin, message } from 'antd';
import { CheckCircleOutlined, ClockCircleOutlined, FileTextOutlined } from '@ant-design/icons';
import './ActivityDetailModal.css';

const { TextArea } = Input;
const { Step } = Steps;

interface ActivityDetailModalProps {
  visible: boolean;
  activityId: string;
  userId: number;
  projectId: number;
  onClose: () => void;
  onSubmitSuccess: (feedback: string) => void;
}

const ActivityDetailModal: React.FC<ActivityDetailModalProps> = ({
  visible,
  activityId,
  userId,
  projectId,
  onClose,
  onSubmitSuccess
}) => {
  const [activity, setActivity] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [currentStep, setCurrentStep] = useState(0);
  const [submissionContent, setSubmissionContent] = useState('');
  const [previousSubmission, setPreviousSubmission] = useState<any>(null);

  useEffect(() => {
    if (visible && activityId) {
      loadActivityDetail();
      loadPreviousSubmission();
    }
  }, [visible, activityId]);

  const loadActivityDetail = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/activities/${activityId}`);
      if (response.ok) {
        const data = await response.json();
        setActivity(data);
      }
    } catch (error) {
      console.error('加载活动详情失败:', error);
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  };

  const loadPreviousSubmission = async () => {
    try {
      const response = await fetch(
        `/api/projects/${projectId}/activities/${activityId}/submission`,
        {
          headers: {
            'x-user-id': userId.toString()
          }
        }
      );
      if (response.ok) {
        const data = await response.json();
        if (data.submission) {
          setPreviousSubmission(data.submission);
          setSubmissionContent(data.submission.submission_content || '');
        }
      }
    } catch (error) {
      console.error('加载提交记录失败:', error);
    }
  };

  const handleSubmit = async () => {
    if (!submissionContent.trim()) {
      message.warning('请填写你的答案');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(
        `/api/projects/${projectId}/activities/${activityId}/submit`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-id': userId.toString()
          },
          body: JSON.stringify({
            submissionContent,
            activityTitle: activity.title
          })
        }
      );

      if (response.ok) {
        const result = await response.json();
        message.success('提交成功！AI助手正在评估...');

        // Pass feedback back to chat interface
        if (result.feedback) {
          onSubmitSuccess(result.feedback);
        }

        onClose();
      } else {
        message.error('提交失败');
      }
    } catch (error) {
      console.error('提交活动失败:', error);
      message.error('提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Modal visible={visible} footer={null} onCancel={onClose} width={800}>
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <Spin size="large" />
        </div>
      </Modal>
    );
  }

  if (!activity) return null;

  const content = activity.content || {};
  const steps = content.steps || [];

  return (
    <Modal
      visible={visible}
      title={activity.title}
      width={800}
      onCancel={onClose}
      footer={null}
      className="activity-detail-modal"
    >
      <div className="activity-header">
        <div className="activity-meta">
          <Tag color="blue">{getActivityTypeLabel(activity.activity_type)}</Tag>
          <Tag icon={<ClockCircleOutlined />}>
            约 {activity.estimated_minutes || calculateTotalMinutes(steps)} 分钟
          </Tag>
          {activity.difficulty_level && (
            <Tag color="orange">难度 {activity.difficulty_level}/5</Tag>
          )}
        </div>
        {content.overview && <p className="activity-overview">{content.overview}</p>}
      </div>

      {/* Learning objectives */}
      {content.objectives && content.objectives.length > 0 && (
        <div className="activity-section">
          <h4>学习目标</h4>
          <ul>
            {content.objectives.map((obj: string, idx: number) => (
              <li key={idx}>{obj}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Steps */}
      {steps.length > 0 && (
        <div className="activity-section">
          <h4>活动步骤</h4>
          <Steps current={currentStep} direction="vertical" size="small">
            {steps.map((step: any, idx: number) => (
              <Step
                key={idx}
                title={step.title}
                description={
                  <div>
                    <p>{step.description}</p>
                    {step.code_template && (
                      <pre className="code-template">{step.code_template}</pre>
                    )}
                    {step.resources && step.resources.length > 0 && (
                      <div className="step-resources">
                        <strong>参考资料：</strong>
                        {step.resources.map((res: any, ridx: number) => (
                          <a key={ridx} href={res.url} target="_blank" rel="noopener noreferrer" style={{ marginLeft: 8 }}>
                            {res.title}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                }
              />
            ))}
          </Steps>
          <div className="step-navigation" style={{ marginTop: 16 }}>
            <Button
              disabled={currentStep === 0}
              onClick={() => setCurrentStep(currentStep - 1)}
            >
              上一步
            </Button>
            <Button
              type="primary"
              disabled={currentStep === steps.length - 1}
              onClick={() => setCurrentStep(currentStep + 1)}
              style={{ marginLeft: 8 }}
            >
              下一步
            </Button>
          </div>
        </div>
      )}

      {/* Deliverables */}
      {content.deliverables && content.deliverables.length > 0 && (
        <div className="activity-section">
          <h4>提交要求</h4>
          <ul>
            {content.deliverables.map((item: string, idx: number) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Previous submission feedback */}
      {previousSubmission && previousSubmission.status === 'evaluated' && (
        <div className="activity-section previous-submission">
          <h4>上次提交的反馈</h4>
          <div className="feedback-box" style={{ padding: 16, background: '#f5f5f5', borderRadius: 8 }}>
            <Tag color={previousSubmission.evaluation_score >= 70 ? 'success' : 'warning'}>
              得分: {previousSubmission.evaluation_score}/100
            </Tag>
            <p style={{ marginTop: 8, whiteSpace: 'pre-wrap' }}>{previousSubmission.feedback}</p>
          </div>
        </div>
      )}

      {/* Submission area */}
      <div className="activity-section submission-area">
        <h4>
          <FileTextOutlined /> 你的答案
        </h4>
        <TextArea
          rows={8}
          placeholder="请在这里提交你的代码、思考过程或答案..."
          value={submissionContent}
          onChange={(e) => setSubmissionContent(e.target.value)}
          style={{ marginTop: 8 }}
        />

        <div className="submission-actions" style={{ marginTop: 16, textAlign: 'right' }}>
          <Button onClick={onClose}>取消</Button>
          <Button
            type="primary"
            loading={submitting}
            onClick={handleSubmit}
            icon={<CheckCircleOutlined />}
            style={{ marginLeft: 8 }}
          >
            提交答案
          </Button>
        </div>
      </div>
    </Modal>
  );
};

function getActivityTypeLabel(type: string): string {
  const labels: { [key: string]: string } = {
    'technical_research': '技术调研',
    'coding_practice': '编码练习',
    'prototype_design': '原型设计',
    'problem_solving': '问题解决',
    'case_study': '案例分析'
  };
  return labels[type] || type;
}

function calculateTotalMinutes(steps: any[]): number {
  return steps.reduce((sum, step) => sum + (step.estimated_minutes || 0), 0);
}

export default ActivityDetailModal;
