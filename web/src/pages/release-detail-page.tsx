import { Button, Card, Col, Descriptions, Empty, Result, Row, Space, Statistic, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import type { Release } from '../api/client';
import { fetchReleaseDetail } from '../api/client';
import { ReleaseStatusTag } from '../components/release-status-tag';
import { useReleaseAdmin } from '../context/release-admin-context';
import { formatDate, formatSize } from '../utils/format';

const { Title, Paragraph, Text } = Typography;

export default function ReleaseDetailPage() {
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const { handleUpdateStatus } = useReleaseAdmin();
  const [release, setRelease] = useState<Release | null>(null);
  const [loading, setLoading] = useState(true);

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
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [id]);

  if (!id) {
    return <Empty description="缺少版本 ID" />;
  }

  if (!loading && !release) {
    return <Result status="404" title="版本不存在" subTitle="没有找到对应的版本记录。" />;
  }

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card className="page-card">
        {release ? (
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} xl={16}>
              <Space direction="vertical" size={8}>
                <Text type="secondary">Release Detail</Text>
                <Title level={2} className="tight-title">
                  {release.applicationName} · {release.version}
                </Title>
                <Paragraph className="no-bottom">{release.notes || '暂无发布说明。'}</Paragraph>
              </Space>
            </Col>
            <Col xs={24} xl={8}>
              <Space wrap>
                <Button onClick={() => navigate('/releases')}>返回版本列表</Button>
                <Button onClick={() => navigate(`/applications/${release.applicationId}`)}>查看所属应用</Button>
              </Space>
            </Col>
          </Row>
        ) : (
          <Empty description={loading ? '正在加载版本详情' : '版本不存在'} />
        )}
      </Card>

      {release ? (
        <>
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
                  <Space wrap>
                    <Button
                      type={release.status === 'draft' ? 'primary' : 'default'}
                      onClick={async () => {
                        const next =
                          release.status === 'draft'
                            ? 'published'
                            : release.status === 'published'
                              ? 'archived'
                              : 'draft';
                        await handleUpdateStatus(release.id, next);
                        const refreshed = await fetchReleaseDetail(release.id);
                        setRelease(refreshed);
                      }}
                    >
                      {release.status === 'draft' ? '发布版本' : release.status === 'published' ? '归档版本' : '恢复草稿'}
                    </Button>
                  </Space>
                </Space>
              </Card>
            </Col>
          </Row>
        </>
      ) : null}
    </Space>
  );
}

