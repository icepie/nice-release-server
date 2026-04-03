import { Avatar, Card, Col, Descriptions, Empty, List, Row, Space, Statistic, Typography } from 'antd';

import type { Release } from '../api/client';
import { useReleaseAdmin } from '../context/release-admin-context';
import { formatDate, formatSize } from '../utils/format';
import { ReleaseStatusTag } from './release-status-tag';

type Props = {
  onReleaseAction: (release: Release) => React.ReactNode;
};

export function ApplicationInsightCard({ onReleaseAction }: Props) {
  const { applicationDetail, detailLoading, loading } = useReleaseAdmin();

  return (
    <Card title="应用详情" className="page-card">
      {applicationDetail ? (
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Descriptions
            bordered
            size="small"
            column={1}
            items={[
              { key: 'name', label: '应用名称', children: applicationDetail.application.name },
              { key: 'slug', label: 'Slug', children: applicationDetail.application.slug },
              { key: 'platform', label: '平台', children: applicationDetail.application.platform },
              {
                key: 'latestVersion',
                label: '最新版本',
                children: applicationDetail.summary.latestVersion || '-',
              },
            ]}
          />
          <Row gutter={[12, 12]}>
            <Col span={12}>
              <Card size="small">
                <Statistic title="版本数" value={applicationDetail.summary.releaseCount} />
              </Card>
            </Col>
            <Col span={12}>
              <Card size="small">
                <Statistic title="已发布" value={applicationDetail.summary.publishedCount} />
              </Card>
            </Col>
            <Col span={12}>
              <Card size="small">
                <Statistic title="草稿" value={applicationDetail.summary.draftCount} />
              </Card>
            </Col>
            <Col span={12}>
              <Card size="small">
                <Statistic title="已归档" value={applicationDetail.summary.archivedCount} />
              </Card>
            </Col>
          </Row>
          <List
            loading={detailLoading}
            dataSource={applicationDetail.releases}
            locale={{ emptyText: <Empty description="当前应用还没有版本记录" /> }}
            renderItem={(item) => (
              <List.Item actions={[onReleaseAction(item)]} extra={<ReleaseStatusTag status={item.status} />}>
                <List.Item.Meta
                  avatar={<Avatar className="release-avatar">{item.version.split('.')[0] || 'R'}</Avatar>}
                  title={`${item.version} · ${item.channel}`}
                  description={
                    <Space direction="vertical" size={2}>
                      <Typography.Text type="secondary">
                        build {item.buildNumber} · {formatDate(item.createdAt)}
                      </Typography.Text>
                      <Typography.Text type="secondary">
                        {item.fileName} · {formatSize(item.fileSize)}
                      </Typography.Text>
                      <Typography.Text>{item.notes || '暂无发布说明。'}</Typography.Text>
                    </Space>
                  }
                />
              </List.Item>
            )}
          />
        </Space>
      ) : (
        <Empty description={loading ? '正在加载应用详情' : '还没有可展示的应用'} />
      )}
    </Card>
  );
}
