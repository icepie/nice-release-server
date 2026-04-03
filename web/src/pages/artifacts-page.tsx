import { Button, Card, Result, Space, Timeline } from 'antd';
import { CloudUploadOutlined } from '@ant-design/icons';

export default function ArtifactsPage() {
  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Result
        status="info"
        title="制品接入页面已预留"
        subTitle="下一步可以把安装包上传、对象存储和签名校验集中接入到这里。"
        extra={
          <Button type="primary" icon={<CloudUploadOutlined />}>
            规划上传流程
          </Button>
        }
      />
      <Card title="接入路线">
        <Timeline
          items={[
            {
              color: 'blue',
              children: '接入安装包上传，支持 exe / dmg / apk / zip 等常见制品。',
            },
            {
              color: 'blue',
              children: '把制品元数据和对象存储地址关联到版本记录。',
            },
            {
              color: 'blue',
              children: '增加签名校验、哈希摘要和下载鉴权。',
            },
          ]}
        />
      </Card>
    </Space>
  );
}

