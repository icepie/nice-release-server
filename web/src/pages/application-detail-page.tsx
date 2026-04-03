import { Button, Card, Col, Descriptions, Empty, Row, Space, Statistic, Typography } from 'antd';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { ApplicationInsightCard } from '../components/application-insight-card';
import { useReleaseAdmin } from '../context/release-admin-context';

const { Title, Paragraph, Text } = Typography;

export default function ApplicationDetailPage() {
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const { applicationDetail, detailLoading, loadApplicationDetail, handleUpdateStatus } = useReleaseAdmin();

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

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card className="page-card">
        {application ? (
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} xl={16}>
              <Space direction="vertical" size={8}>
                <Text type="secondary">Application Detail</Text>
                <Title level={2} className="tight-title">
                  {application.name}
                </Title>
                <Paragraph className="no-bottom">{application.description || '暂无应用说明。'}</Paragraph>
              </Space>
            </Col>
            <Col xs={24} xl={8}>
              <Space wrap>
                <Button onClick={() => navigate('/applications')}>返回应用列表</Button>
                <Button type="primary" onClick={() => navigate('/releases')}>
                  去版本发布页
                </Button>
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
            <Col xs={24} xl={12}>
              <Card title="应用信息">
                <Descriptions
                  bordered
                  size="small"
                  column={1}
                  items={[
                    { key: 'name', label: '应用名称', children: application.name },
                    { key: 'slug', label: 'Slug', children: application.slug },
                    { key: 'platform', label: '平台', children: application.platform },
                    { key: 'createdAt', label: '创建时间', children: application.createdAt },
                  ]}
                />
              </Card>
            </Col>
            <Col xs={24} xl={12}>
              <Card title="版本概览">
                <Row gutter={[12, 12]}>
                  <Col xs={12} md={6}>
                    <Statistic title="版本数" value={summary.releaseCount} />
                  </Col>
                  <Col xs={12} md={6}>
                    <Statistic title="草稿" value={summary.draftCount} />
                  </Col>
                  <Col xs={12} md={6}>
                    <Statistic title="已发布" value={summary.publishedCount} />
                  </Col>
                  <Col xs={12} md={6}>
                    <Statistic title="已归档" value={summary.archivedCount} />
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
  );
}

