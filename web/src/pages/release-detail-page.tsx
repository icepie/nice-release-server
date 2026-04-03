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
  InputNumber,
  Result,
  Row,
  Select,
  Space,
  Statistic,
  Typography,
} from 'antd';
import { EditOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import type { Release, UpdateReleaseInput } from '../api/client';
import { fetchReleaseDetail } from '../api/client';
import { ReleaseStatusTag } from '../components/release-status-tag';
import { useReleaseAdmin } from '../context/release-admin-context';
import { formatDate, formatSize } from '../utils/format';

const { Title, Paragraph, Text } = Typography;
const { TextArea } = Input;

const channelOptions = [
  { value: 'stable', label: 'stable' },
  { value: 'beta', label: 'beta' },
  { value: 'alpha', label: 'alpha' },
];

export default function ReleaseDetailPage() {
  const { message } = AntApp.useApp();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const { handleUpdateRelease, handleUpdateStatus } = useReleaseAdmin();
  const [release, setRelease] = useState<Release | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm<UpdateReleaseInput>();

  useEffect(() => {
    async function load() {
      if (!id) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const detail = await fetchReleaseDetail(id);
        setRelease(detail);
      } catch (error) {
        message.error(error instanceof Error ? error.message : '加载版本详情失败');
      } finally {
        setLoading(false);
      }
    }

    void load()
  }, [id, message]);

  if (!id) {
    return <Empty description="缺少版本 ID" />;
  }

  if (!loading && !release) {
    return <Result status="404" title="版本不存在" subTitle="没有找到对应的版本记录。" />;
  }

  async function refreshRelease(releaseID: string) {
    const refreshed = await fetchReleaseDetail(releaseID);
    setRelease(refreshed);
  }

  async function onSubmit(values: UpdateReleaseInput) {
    if (!release) {
      return;
    }

    setSubmitting(true);
    try {
      await handleUpdateRelease(release.id, {
        ...values,
        buildNumber: Number(values.buildNumber),
        fileSize: Number(values.fileSize || 0),
      });
      await refreshRelease(release.id);
      setEditOpen(false);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '更新版本失败');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Card className="page-card">
          {release ? (
            <Row gutter={[16, 16]} align="middle">
              <Col xs={24} xl={16}>
                <Space direction="vertical" size={8}>
                  <Text type="secondary">Release Detail</Text>
                  <Space wrap size={[8, 8]}>
                    <Title level={2} className="tight-title">
                      {release.applicationName} · {release.version}
                    </Title>
                    <ReleaseStatusTag status={release.status} />
                  </Space>
                  <Paragraph className="no-bottom">{release.notes || '暂无发布说明。'}</Paragraph>
                </Space>
              </Col>
              <Col xs={24} xl={8}>
                <Space wrap>
                  <Button onClick={() => navigate('/releases')}>返回版本列表</Button>
                  <Button onClick={() => navigate(`/applications/${release.applicationId}`)}>查看所属应用</Button>
                  <Button
                    type="primary"
                    icon={<EditOutlined />}
                    onClick={() => {
                      form.setFieldsValue({
                        version: release.version,
                        channel: release.channel,
                        buildNumber: release.buildNumber,
                        notes: release.notes,
                        fileName: release.fileName,
                        fileSize: release.fileSize,
                        checksum: release.checksum,
                      });
                      setEditOpen(true);
                    }}
                  >
                    编辑版本
                  </Button>
                </Space>
              </Col>
            </Row>
          ) : (
            <Empty description={loading ? '正在加载版本详情' : '版本不存在'} />
          )}
        </Card>

        {release ? (
          <Row gutter={[16, 16]}>
            <Col xs={24} xl={14}>
              <Card title="版本信息">
                <Descriptions
                  bordered
                  size="small"
                  column={1}
                  items={[
                    { key: 'application', label: '所属应用', children: release.applicationName },
                    { key: 'version', label: '版本号', children: release.version },
                    { key: 'channel', label: '渠道', children: release.channel },
                    { key: 'build', label: 'Build Number', children: release.buildNumber },
                    { key: 'fileName', label: '文件名', children: release.fileName },
                    { key: 'fileSize', label: '文件大小', children: formatSize(release.fileSize) },
                    { key: 'checksum', label: '校验值', children: release.checksum || '-' },
                    { key: 'createdAt', label: '创建时间', children: formatDate(release.createdAt) },
                    { key: 'publishedAt', label: '发布时间', children: formatDate(release.publishedAt) },
                  ]}
                />
              </Card>
            </Col>
            <Col xs={24} xl={10}>
              <Card title="发布状态">
                <Space direction="vertical" size={16} style={{ width: '100%' }}>
                  <div>
                    <Text type="secondary">当前状态</Text>
                    <div style={{ marginTop: 8 }}>
                      <ReleaseStatusTag status={release.status} />
                    </div>
                  </div>
                  <Row gutter={[12, 12]}>
                    <Col span={12}>
                      <Statistic title="Build" value={release.buildNumber} />
                    </Col>
                    <Col span={12}>
                      <Statistic title="渠道" value={release.channel} />
                    </Col>
                  </Row>
                  <Card size="small">
                    <Space direction="vertical" size={8} style={{ width: '100%' }}>
                      <Text strong>状态流转</Text>
                      <Text type="secondary">
                        草稿、发布、归档之间的切换会即时回写列表和所属应用概览。
                      </Text>
                      <Space wrap>
                        <Button
                          type={release.status === 'draft' ? 'primary' : 'default'}
                          onClick={async () => {
                            try {
                              const next =
                                release.status === 'draft'
                                  ? 'published'
                                  : release.status === 'published'
                                    ? 'archived'
                                    : 'draft';
                              await handleUpdateStatus(release.id, next);
                              await refreshRelease(release.id);
                            } catch (error) {
                              message.error(error instanceof Error ? error.message : '更新版本状态失败');
                            }
                          }}
                        >
                          {release.status === 'draft'
                            ? '发布版本'
                            : release.status === 'published'
                              ? '归档版本'
                              : '恢复草稿'}
                        </Button>
                        <Button
                          icon={<EditOutlined />}
                          onClick={() => {
                            form.setFieldsValue({
                              version: release.version,
                              channel: release.channel,
                              buildNumber: release.buildNumber,
                              notes: release.notes,
                              fileName: release.fileName,
                              fileSize: release.fileSize,
                              checksum: release.checksum,
                            });
                            setEditOpen(true);
                          }}
                        >
                          编辑元数据
                        </Button>
                      </Space>
                    </Space>
                  </Card>
                </Space>
              </Card>
            </Col>
          </Row>
        ) : null}
      </Space>

      <Drawer
        title="编辑版本"
        width={520}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={(values) => void onSubmit(values)}>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="版本号" name="version" rules={[{ required: true, message: '请输入版本号' }]}>
                <Input placeholder="1.5.0" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="渠道" name="channel" rules={[{ required: true, message: '请选择渠道' }]}>
                <Select options={channelOptions} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                label="Build Number"
                name="buildNumber"
                rules={[{ required: true, message: '请输入 Build Number' }]}
              >
                <InputNumber min={1} style={{ width: '100%' }} placeholder="1500" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="文件大小" name="fileSize">
                <InputNumber min={0} style={{ width: '100%' }} placeholder="128734003" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="文件名" name="fileName" rules={[{ required: true, message: '请输入文件名' }]}>
            <Input placeholder="nice-desktop-1.5.0.exe" />
          </Form.Item>
          <Form.Item label="校验值" name="checksum">
            <Input placeholder="sha256 或 md5 摘要" />
          </Form.Item>
          <Form.Item label="发布说明" name="notes">
            <TextArea rows={4} placeholder="记录本次版本的更新内容" />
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
