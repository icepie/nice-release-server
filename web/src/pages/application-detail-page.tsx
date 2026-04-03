import {
  App as AntApp,
  Button,
  Card,
  Col,
  Descriptions,
  Drawer,
  Empty,
  Form,
  Input,
  Popconfirm,
  Row,
  Select,
  Space,
  Statistic,
  Tag,
  Typography,
} from 'antd';
import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import type { UpdateApplicationInput } from '../api/client';
import { ApplicationInsightCard } from '../components/application-insight-card';
import { useReleaseAdmin } from '../context/release-admin-context';
import { formatDate } from '../utils/format';

const { Title, Paragraph, Text } = Typography;
const { TextArea } = Input;

const platformOptions = [
  { value: 'windows', label: 'Windows' },
  { value: 'macos', label: 'macOS' },
  { value: 'linux', label: 'Linux' },
  { value: 'android', label: 'Android' },
  { value: 'ios', label: 'iOS' },
];

export default function ApplicationDetailPage() {
  const { message } = AntApp.useApp();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const {
    applicationDetail,
    detailLoading,
    loadApplicationDetail,
    handleDeleteApplication,
    handleUpdateApplication,
    handleUpdateStatus,
  } = useReleaseAdmin();
  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm<UpdateApplicationInput>();

  useEffect(() => {
    if (id) {
      void loadApplicationDetail(id);
    }
  }, [id, loadApplicationDetail]);

  if (!id) {
    return <Empty description="缺少应用 ID" />;
  }

  const application = applicationDetail?.application;
  const summary = applicationDetail?.summary;

  async function onSubmit(values: UpdateApplicationInput) {
    if (!application) {
      return;
    }

    setSubmitting(true);
    try {
      await handleUpdateApplication(application.id, values);
      setEditOpen(false);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '更新应用失败');
    } finally {
      setSubmitting(false);
    }
  }

  async function onDelete() {
    if (!application) {
      return;
    }

    try {
      await handleDeleteApplication(application.id);
      navigate('/applications');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除应用失败');
    }
  }

  return (
    <>
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Card className="page-card">
          {application ? (
            <Row gutter={[16, 16]} align="middle">
              <Col xs={24} xl={16}>
                <Space direction="vertical" size={8}>
                  <Text type="secondary">Application Detail</Text>
                  <Space wrap size={[8, 8]}>
                    <Title level={2} className="tight-title">
                      {application.name}
                    </Title>
                    <Tag color="blue">{application.platform}</Tag>
                    <Tag>{summary?.latestVersion ? `最新 ${summary.latestVersion}` : '暂无版本'}</Tag>
                  </Space>
                  <Paragraph className="no-bottom">{application.description || '暂无应用说明。'}</Paragraph>
                </Space>
              </Col>
              <Col xs={24} xl={8}>
                <Space wrap>
                  <Button onClick={() => navigate('/applications')}>返回应用列表</Button>
                  <Button onClick={() => navigate('/releases')}>去版本发布页</Button>
                  <Button
                    type="primary"
                    icon={<EditOutlined />}
                    onClick={() => {
                      form.setFieldsValue({
                        name: application.name,
                        slug: application.slug,
                        platform: application.platform,
                        description: application.description,
                      });
                      setEditOpen(true);
                    }}
                  >
                    编辑应用
                  </Button>
                  <Popconfirm
                    title="确认删除这个应用？"
                    description="如果已经存在版本记录，服务端会拒绝删除。"
                    okText="删除"
                    cancelText="取消"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => void onDelete()}
                  >
                    <Button danger icon={<DeleteOutlined />}>
                      删除
                    </Button>
                  </Popconfirm>
                </Space>
              </Col>
            </Row>
          ) : (
            <Empty description={detailLoading ? '正在加载应用详情' : '应用不存在'} />
          )}
        </Card>

        {application && summary ? (
          <>
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={14}>
                <Card title="应用信息">
                  <Descriptions
                    bordered
                    size="small"
                    column={1}
                    items={[
                      { key: 'name', label: '应用名称', children: application.name },
                      { key: 'slug', label: 'Slug', children: application.slug },
                      { key: 'platform', label: '平台', children: application.platform },
                      { key: 'createdAt', label: '创建时间', children: formatDate(application.createdAt) },
                    ]}
                  />
                </Card>
              </Col>
              <Col xs={24} xl={10}>
                <Card title="版本概览">
                  <Row gutter={[12, 12]}>
                    <Col xs={12} md={12}>
                      <Statistic title="版本数" value={summary.releaseCount} />
                    </Col>
                    <Col xs={12} md={12}>
                      <Statistic title="最新版本" value={summary.latestVersion || '-'} />
                    </Col>
                    <Col xs={12} md={12}>
                      <Statistic title="草稿" value={summary.draftCount} />
                    </Col>
                    <Col xs={12} md={12}>
                      <Statistic title="已发布" value={summary.publishedCount} />
                    </Col>
                    <Col xs={24}>
                      <Card size="small">
                        <Text type="secondary">
                          删除限制：存在版本记录的应用不能直接删除，需要先清理对应版本。
                        </Text>
                      </Card>
                    </Col>
                  </Row>
                </Card>
              </Col>
            </Row>

            <ApplicationInsightCard
              onReleaseAction={(release) => (
                <Button
                  size="small"
                  type={release.status === 'draft' ? 'primary' : 'default'}
                  onClick={() =>
                    void handleUpdateStatus(
                      release.id,
                      release.status === 'draft'
                        ? 'published'
                        : release.status === 'published'
                          ? 'archived'
                          : 'draft',
                    )
                  }
                >
                  {release.status === 'draft' ? '发布' : release.status === 'published' ? '归档' : '恢复草稿'}
                </Button>
              )}
            />
          </>
        ) : null}
      </Space>

      <Drawer
        title="编辑应用"
        width={480}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={(values) => void onSubmit(values)}>
          <Form.Item label="应用名称" name="name" rules={[{ required: true, message: '请输入应用名称' }]}>
            <Input placeholder="Nice Desktop" />
          </Form.Item>
          <Form.Item label="Slug" name="slug" rules={[{ required: true, message: '请输入 slug' }]}>
            <Input placeholder="nice-desktop" />
          </Form.Item>
          <Form.Item label="平台" name="platform" rules={[{ required: true, message: '请选择平台' }]}>
            <Select options={platformOptions} />
          </Form.Item>
          <Form.Item label="说明" name="description">
            <TextArea rows={4} placeholder="描述该应用的发布用途" />
          </Form.Item>
          <Space>
            <Button onClick={() => setEditOpen(false)}>取消</Button>
            <Button type="primary" htmlType="submit" loading={submitting}>
              保存更新
            </Button>
          </Space>
        </Form>
      </Drawer>
    </>
  );
}
