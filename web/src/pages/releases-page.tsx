import { Badge, Button, Card, Col, Empty, Flex, Input, List, Row, Segmented, Space, Statistic, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined } from '@ant-design/icons';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import type { Release } from '../api/client';
import { ReleaseStatusTag } from '../components/release-status-tag';
import { useReleaseAdmin } from '../context/release-admin-context';
import { formatDate, formatSize } from '../utils/format';

const { Text } = Typography;

export default function ReleasesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { applications, releases, loading, handleUpdateStatus, handleBatchUpdateStatus, setReleaseDrawerOpen } =
    useReleaseAdmin();
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  const keyword = searchParams.get('q') ?? '';
  const applicationFilter = searchParams.get('app') ?? 'all';
  const statusFilter = searchParams.get('status') ?? 'all';

  function updateFilters(next: { q?: string; app?: string; status?: string }) {
    const params = new URLSearchParams(searchParams);

    const q = next.q ?? keyword;
    const app = next.app ?? applicationFilter;
    const status = next.status ?? statusFilter;

    if (q.trim()) {
      params.set('q', q.trim());
    } else {
      params.delete('q');
    }

    if (app && app !== 'all') {
      params.set('app', app);
    } else {
      params.delete('app');
    }

    if (status && status !== 'all') {
      params.set('status', status);
    } else {
      params.delete('status');
    }

    setSearchParams(params, { replace: true });
  }

  const applicationItems = useMemo(() => {
    return applications.map((application) => {
      const related = releases.filter((release) => release.applicationId === application.id);
      const publishedCount = related.filter((release) => release.status === 'published').length;

      return {
        ...application,
        releaseCount: related.length,
        publishedCount,
        latestVersion: related[0]?.version || '-',
      };
    });
  }, [applications, releases]);

  const filteredApplicationItems = useMemo(() => {
    const normalized = keyword.trim().toLowerCase();
    if (!normalized) {
      return applicationItems;
    }

    return applicationItems.filter((application) =>
      [application.name, application.slug, application.platform, application.description]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(normalized)),
    );
  }, [applicationItems, keyword]);

  const filteredReleases = useMemo(
    () =>
      releases.filter((release) => {
        const matchApplication =
          applicationFilter === 'all' || release.applicationId === applicationFilter;
        const matchStatus = statusFilter === 'all' || release.status === statusFilter;
        const normalized = keyword.trim().toLowerCase();
        const matchKeyword =
          normalized === '' ||
          [
            release.applicationName,
            release.version,
            release.channel,
            release.fileName,
            release.notes,
            release.checksum,
          ]
            .filter(Boolean)
            .some((field) => field.toLowerCase().includes(normalized));

        return matchApplication && matchStatus && matchKeyword;
      }),
    [applicationFilter, keyword, releases, statusFilter],
  );

  const selectedApplication = useMemo(
    () => applicationItems.find((item) => item.id === applicationFilter) ?? null,
    [applicationFilter, applicationItems],
  );

  const selectedReleases = useMemo(
    () => filteredReleases.filter((release) => selectedRowKeys.includes(release.id)),
    [filteredReleases, selectedRowKeys],
  );

  useEffect(() => {
    setSelectedRowKeys((current) =>
      current.filter((key) => filteredReleases.some((release) => release.id === key)),
    );
  }, [filteredReleases]);

  const releaseColumns: ColumnsType<Release> = [
    {
      title: '应用 / 制品',
      key: 'application',
      fixed: 'left',
      width: 240,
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
      width: 220,
      sorter: (a, b) => a.version.localeCompare(b.version, undefined, { numeric: true }),
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <Button
            type="link"
            className="inline-link-button"
            onClick={() => navigate(`/releases/${record.id}`)}
          >
            {record.version}
          </Button>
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
      width: 180,
      sorter: (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      render: (value: string) => <Text type="secondary">{formatDate(value)}</Text>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 130,
      sorter: (a, b) => a.status.localeCompare(b.status),
      render: (value: string) => <ReleaseStatusTag status={value} />,
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Button
          size="small"
          type={record.status === 'draft' ? 'primary' : 'default'}
          onClick={() =>
            void handleUpdateStatus(
              record.id,
              record.status === 'draft'
                ? 'published'
                : record.status === 'published'
                  ? 'archived'
                  : 'draft',
            )
          }
        >
          {record.status === 'draft' ? '发布' : record.status === 'published' ? '归档' : '恢复草稿'}
        </Button>
      ),
    },
  ];

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} xl={8}>
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Card
            title="快速过滤器"
            extra={
              applicationFilter !== 'all' || statusFilter !== 'all' || keyword
                ? (
                    <Button
                      type="link"
                      className="inline-link-button"
                      onClick={() => {
                        updateFilters({ app: 'all', status: 'all', q: '' });
                      }}
                    >
                      清空
                    </Button>
                  )
                : null
            }
          >
            <Space direction="vertical" size={16} style={{ width: '100%' }}>
              <Input.Search
                allowClear
                placeholder="搜索应用名称、slug 或平台"
                value={keyword}
                onChange={(event) => updateFilters({ q: event.target.value })}
              />
              <div>
                <Typography.Text type="secondary">状态过滤</Typography.Text>
                <Segmented
                  block
                  className="release-filter-segmented"
                  value={statusFilter}
                  onChange={(value) => updateFilters({ status: String(value) })}
                  options={[
                    { value: 'all', label: '全部' },
                    { value: 'draft', label: '草稿' },
                    { value: 'published', label: '已发布' },
                    { value: 'archived', label: '已归档' },
                  ]}
                />
              </div>
              <div>
                <Typography.Text type="secondary">按应用快速查看版本</Typography.Text>
                <List
                  className="release-filter-list"
                  dataSource={[
                    {
                      id: 'all',
                      name: '全部应用',
                      slug: 'all',
                      platform: 'multi',
                      description: '显示所有版本记录',
                      releaseCount: releases.length,
                      publishedCount: releases.filter((release) => release.status === 'published').length,
                      latestVersion: '-',
                    },
                    ...filteredApplicationItems,
                  ]}
                  renderItem={(item) => (
                    <List.Item
                      className={`filter-app-item ${applicationFilter === item.id ? 'active' : ''}`}
                      onClick={() => updateFilters({ app: item.id })}
                    >
                      <Space direction="vertical" size={4} style={{ width: '100%' }}>
                        <Flex justify="space-between" align="center">
                          <Typography.Text strong>{item.name}</Typography.Text>
                          <Badge count={item.releaseCount} color="#1d4ed8" />
                        </Flex>
                        <Typography.Text type="secondary">
                          {item.id === 'all' ? '全局视图' : `${item.slug} · ${item.platform}`}
                        </Typography.Text>
                        <Flex gap={8} wrap="wrap">
                          <Tag color="blue">已发布 {item.publishedCount}</Tag>
                          <Tag>最新 {item.latestVersion}</Tag>
                        </Flex>
                      </Space>
                    </List.Item>
                  )}
                />
              </div>
            </Space>
          </Card>

          <Card title="当前筛选结果">
            <Space direction="vertical" size={14} style={{ width: '100%' }}>
              <Row gutter={[12, 12]}>
                <Col span={12}>
                  <Card size="small">
                    <Statistic title="结果数" value={filteredReleases.length} />
                  </Card>
                </Col>
                <Col span={12}>
                  <Card size="small">
                    <Statistic
                      title="已发布"
                      value={filteredReleases.filter((release) => release.status === 'published').length}
                    />
                  </Card>
                </Col>
              </Row>
              <Flex justify="space-between" align="center">
                <Typography.Text type="secondary">当前应用</Typography.Text>
                <Typography.Text strong>{selectedApplication?.name || '全部应用'}</Typography.Text>
              </Flex>
              <Flex justify="space-between" align="center">
                <Typography.Text type="secondary">状态</Typography.Text>
                <Tag color={statusFilter === 'all' ? 'blue' : statusFilter === 'published' ? 'processing' : statusFilter === 'draft' ? 'warning' : 'default'}>
                  {statusFilter}
                </Tag>
              </Flex>
              <Flex justify="space-between" align="center">
                <Typography.Text type="secondary">关键词</Typography.Text>
                <Typography.Text strong>{keyword || '未设置'}</Typography.Text>
              </Flex>
              <Typography.Paragraph className="page-intro">
                过滤器是即时生效的，并且已经同步到 URL。刷新页面或复制链接给别人时，仍然能回到同样的筛选结果。
              </Typography.Paragraph>
              {selectedReleases.length ? (
                <Card size="small">
                  <Space direction="vertical" size={8} style={{ width: '100%' }}>
                    <Flex justify="space-between" align="center">
                      <Typography.Text strong>已选版本</Typography.Text>
                      <Tag color="blue">{selectedReleases.length}</Tag>
                    </Flex>
                    <Typography.Text type="secondary">
                      你可以直接对已选版本做批量发布、批量归档或恢复草稿。
                    </Typography.Text>
                    <Flex gap={8} wrap="wrap">
                      <Button
                        type="primary"
                        size="small"
                        onClick={() =>
                          void handleBatchUpdateStatus(
                            selectedReleases.map((release) => release.id),
                            'published',
                          )
                        }
                      >
                        批量发布
                      </Button>
                      <Button
                        size="small"
                        onClick={() =>
                          void handleBatchUpdateStatus(
                            selectedReleases.map((release) => release.id),
                            'archived',
                          )
                        }
                      >
                        批量归档
                      </Button>
                      <Button
                        size="small"
                        onClick={() =>
                          void handleBatchUpdateStatus(
                            selectedReleases.map((release) => release.id),
                            'draft',
                          )
                        }
                      >
                        恢复草稿
                      </Button>
                    </Flex>
                  </Space>
                </Card>
              ) : null}
            </Space>
          </Card>
        </Space>
      </Col>

      <Col xs={24} xl={16}>
        <Card
          title="版本结果"
          extra={
            <Flex gap={8} wrap="wrap">
              <Tag color="blue">当前结果 {filteredReleases.length}</Tag>
              {selectedRowKeys.length ? <Tag color="processing">已选 {selectedRowKeys.length}</Tag> : null}
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setReleaseDrawerOpen(true)}>
                新建版本
              </Button>
            </Flex>
          }
        >
          <Typography.Paragraph className="page-intro">
            这里专注于版本层操作。左侧筛选器用于快速定位应用和状态，右侧结果表格用于查看版本并继续做发布、归档和恢复草稿动作。
          </Typography.Paragraph>
          <Table
            rowKey="id"
            loading={loading}
            columns={releaseColumns}
            dataSource={filteredReleases}
            pagination={{ pageSize: 8 }}
            scroll={{ x: 980 }}
            rowSelection={{
              selectedRowKeys,
              onChange: (keys) => setSelectedRowKeys(keys),
            }}
            locale={{ emptyText: <Empty description="当前过滤条件下没有版本记录" /> }}
          />
        </Card>
      </Col>
    </Row>
  );
}
