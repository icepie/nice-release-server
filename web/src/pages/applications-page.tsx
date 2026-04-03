import { Button, Card, Col, Input, Row, Space, Statistic, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, SyncOutlined } from '@ant-design/icons';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import type { Application } from '../api/client';
import { ApplicationInsightCard } from '../components/application-insight-card';
import { useReleaseAdmin } from '../context/release-admin-context';
import { formatDate } from '../utils/format';

const { Text } = Typography;

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const { applications, loading, loadAll, selectedApplicationId, loadApplicationDetail, setAppDrawerOpen, handleUpdateStatus } =
    useReleaseAdmin();

  const filteredApplications = useMemo(() => {
    const normalized = keyword.trim().toLowerCase();
    if (!normalized) {
      return applications;
    }

    return applications.filter((item) => {
      return [item.name, item.slug, item.platform, item.description]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(normalized));
    });
  }, [applications, keyword]);

  const platformSummary = useMemo(() => {
    return filteredApplications.reduce(
      (accumulator, application) => {
        accumulator[application.platform] = (accumulator[application.platform] ?? 0) + 1;
        return accumulator;
      },
      {} as Record<string, number>,
    );
  }, [filteredApplications]);

  const applicationColumns: ColumnsType<Application> = [
    {
      title: '应用名称',
      key: 'name',
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <Button
            type="link"
            className="inline-link-button"
            onClick={() => {
              void loadApplicationDetail(record.id);
              navigate(`/applications/${record.id}`);
            }}
          >
            {record.name}
          </Button>
          <Text type="secondary">
            {record.slug} · {record.platform}
          </Text>
        </Space>
      ),
    },
    {
      title: '说明',
      dataIndex: 'description',
      key: 'description',
      render: (value: string) => <Text type="secondary">{value || '暂无说明'}</Text>,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (value: string) => <Text type="secondary">{formatDate(value)}</Text>,
    },
  ];

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} xl={14}>
        <Card
          title="应用管理"
          extra={
            <Space wrap>
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setAppDrawerOpen(true)}>
                新建应用
              </Button>
              <Button icon={<SyncOutlined />} onClick={() => void loadAll(selectedApplicationId)}>
                同步
              </Button>
            </Space>
          }
        >
          <Typography.Paragraph className="page-intro">
            这个页面专门处理应用维度的工作。点击应用名会在右侧刷新对应的应用详情和版本历史。
          </Typography.Paragraph>
          <Input.Search
            allowClear
            className="section-gap"
            placeholder="搜索应用名称、slug、平台或说明"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
          <Row gutter={[12, 12]} className="section-gap">
            <Col xs={12} md={8}>
              <Card size="small">
                <Statistic title="筛选后应用数" value={filteredApplications.length} />
              </Card>
            </Col>
            <Col xs={12} md={8}>
              <Card size="small">
                <Statistic title="当前选中" value={selectedApplicationId ? 1 : 0} />
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card size="small">
                <Space wrap>
                  {Object.entries(platformSummary).map(([platform, count]) => (
                    <Tag key={platform} color="blue">
                      {platform} {count}
                    </Tag>
                  ))}
                </Space>
              </Card>
            </Col>
          </Row>
          <Table
            rowKey="id"
            loading={loading}
            columns={applicationColumns}
            dataSource={filteredApplications}
            pagination={{ pageSize: 8 }}
          />
        </Card>
      </Col>
      <Col xs={24} xl={10}>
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
        <Card className="section-gap">
          <Typography.Paragraph className="page-intro">
            右侧卡片适合做快速预览，完整的应用编辑、删除和版本核查已经放到应用详情页中处理。
          </Typography.Paragraph>
          <Button
            type="link"
            className="inline-link-button"
            disabled={!selectedApplicationId}
            onClick={() => navigate(`/applications/${selectedApplicationId}`)}
          >
            打开当前应用详情页
          </Button>
          <br />
          <Button type="link" className="inline-link-button" onClick={() => navigate('/releases')}>
            跳转到版本发布页
          </Button>
        </Card>
      </Col>
    </Row>
  );
}
