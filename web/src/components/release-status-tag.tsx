import { Tag } from 'antd';

export function ReleaseStatusTag({ status }: { status: string }) {
  if (status === 'published') {
    return <Tag color="processing">published</Tag>;
  }

  if (status === 'archived') {
    return <Tag>archived</Tag>;
  }

  return <Tag color="warning">draft</Tag>;
}

