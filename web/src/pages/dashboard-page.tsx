import { Badge, Button, Card, Col, Empty, Flex, List, Progress, Row, Space, Statistic, Table, Tag, Typography } from 'antd';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ColumnsType } from 'antd/es/table';

import type { Release } from '../api/client';
import { useReleaseAdmin } from '../context/release-admin-context';
import { formatDate, formatSize } from '../utils/format';
import { ReleaseStatusTag } from '../components/release-status-tag';

const { Title, Paragraph, Text } = Typography;

export default function DashboardPage() {
  const navigate = useNavigate();
  const { summary, releases, selectedApplication, applications, loading, setAppDrawerOpen, setReleaseDrawerOpen } =
    useReleaseAdmin();

  const recentReleases = useMemo(() => releases.slice(0, 6), [releases]);
  const publishedRate = useMemo(() => {
    if (!summary?.releaseCount) {
      return 0;
    }

    return Math.round((summary.publishedCount / summary.releaseCount) * 100);
  }, [summary]);

  const channelSummary = useMemo(() => {
    return releases.reduce(
      (accumulator, release) => {
        accumulator[release.channel] = (accumulator[release.channel] ?? 0) + 1;
        return accumulator;
      },
      {} as Record<string, number>,
    );
  }, [releases]);

  const releaseColumns: ColumnsType<Release> = [
    {
      title: '应用 / 制品',
      key: 'application',
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <Text strong>{record.applicationName}</Text>
          <Text type="secondary">
            {record.fileName} · {formatSize(record.fileSize)}
          </Text>
        </Space>
      ),
    },
    {
      title: '版本',
      key: 'version',
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <Text strong>{record.version}</Text>
          <Text type="secondary">
            {record.channel} · build {record.buildNumber}
          </Text>
        </Space>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (value: string) => <Text type="secondary">{formatDate(value)}</Text>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (value: string) => <ReleaseStatusTag status={value} />,
    },
  ];

  return (
    <>
      <Card className="hero-card" bordered={false}>
        <Flex justify="space-between" align="flex-start" gap={24} wrap="wrap">
          <div className="hero-copy">
            <Text className="hero-kicker">Operating Console</Text>
            <Title level={2}>用真正的路由后台结构承载发布工作台。</Title>
            <Paragraph>
              菜单现在和 URL 对齐，首页只负责聚合信息。进入应用管理或版本发布页面时，状态会保持一致，不再是单文件内的伪页面切换。
            </Paragraph>
            <Space wrap>
              <Button type="primary" onClick={() => setAppDrawerOpen(true)}>
                新建应用
              </Button>
              <Button onClick={() => setReleaseDrawerOpen(true)}>新建版本</Button>
            </Space>
          </div>
          <Card className="hero-side-card" bordered={false}>
            <Statistic title="已发布占比" value={publishedRate} suffix="%" />
            <Progress percent={publishedRate} showInfo={false} strokeColor="#f59e0b" />
            <Space wrap className="hero-tags">
              <Tag color="processing">React Router</Tag>
              <Tag color="blue">Gin API</Tag>
              <Tag color="gold">Ant Design Admin</Tag>
            </Space>
          </Card>
        </Flex>
      </Card>

      <Row gutter={[16, 16]} className="section-gap">
        <Col xs={24} sm={12} xl={6}>
          <Card className="metric-card">
            <Statistic title="应用数" value={summary?.applicationCount ?? 0} loading={loading} />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="metric-card">
            <Statistic title="发布数" value={summary?.releaseCount ?? 0} loading={loading} />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="metric-card">
            <Statistic title="草稿" value={summary?.draftCount ?? 0} loading={loading} />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="metric-card">
            <Statistic title="已归档" value={summary?.archivedCount ?? 0} loading={loading} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={15}>
          <Card title="最近版本" extra={<Badge status="processing" text={`${recentReleases.length} 条最新记录`} />}>
            <Table
              rowKey="id"
              loading={loading}
              columns={releaseColumns}
              dataSource={recentReleases}
              pagination={false}
              locale={{ emptyText: <Empty description="暂无版本记录" /> }}
            />
          </Card>
        </Col>
        <Col xs={24} xl={9}>
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Card title="当前焦点应用">
              {selectedApplication ? (
                <Space direction="vertical" size={10}>
                  <Title level={4} className="tight-title">
                    {selectedApplication.name}
                  </Title>
                  <Text type="secondary">
                    {selectedApplication.slug} · {selectedApplication.platform}
                  </Text>
                  <Paragraph className="no-bottom">{selectedApplication.description || '暂无说明'}</Paragraph>
                  <Button type="link" className="inline-link-button" onClick={() => navigate('/applications')}>
                    进入应用管理
                  </Button>
                </Space>
              ) : (
                <Empty description="暂无应用" />
              )}
            </Card>
            <Card title="渠道分布">
              <List
                dataSource={Object.entries(channelSummary)}
                locale={{ emptyText: <Empty description="暂无渠道数据" /> }}
                renderItem={([channel, count]) => (
                  <List.Item>
                    <Flex justify="space-between" style={{ width: '100%' }}>
                      <Text>{channel}</Text>
                      <Tag color="blue">{count}</Tag>
                    </Flex>
                  </List.Item>
                )}
              />
            </Card>
            <Card title="应用清单">
              <Statistic title="当前应用总数" value={applications.length} />
            </Card>
          </Space>
        </Col>
      </Row>
    </>
  );
}

