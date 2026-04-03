import { Button, Col, Drawer, Form, Input, InputNumber, Row, Select, Switch } from 'antd';

import type { CreateApplicationInput, CreateReleaseInput } from '../api/client';
import { useReleaseAdmin } from '../context/release-admin-context';

const { TextArea } = Input;

type ReleaseFormValues = CreateReleaseInput & { publishNow?: boolean };

export function AppDrawers() {
  const {
    applications,
    appDrawerOpen,
    releaseDrawerOpen,
    setAppDrawerOpen,
    setReleaseDrawerOpen,
    handleCreateApplication,
    handleCreateRelease,
  } = useReleaseAdmin();
  const [appForm] = Form.useForm<CreateApplicationInput>();
  const [releaseForm] = Form.useForm<ReleaseFormValues>();

  async function onCreateApplication(values: CreateApplicationInput) {
    await handleCreateApplication(values);
    appForm.resetFields();
  }

  async function onCreateRelease(values: ReleaseFormValues) {
    await handleCreateRelease({
      ...values,
      buildNumber: Number(values.buildNumber),
      fileSize: Number(values.fileSize || 0),
      publishNow: Boolean(values.publishNow),
    });
    releaseForm.resetFields();
  }

  return (
    <>
      <Drawer
        title="新建应用"
        width={480}
        open={appDrawerOpen}
        onClose={() => setAppDrawerOpen(false)}
        destroyOnClose
      >
        <Form form={appForm} layout="vertical" onFinish={(values) => void onCreateApplication(values)}>
          <Form.Item label="应用名称" name="name" rules={[{ required: true, message: '请输入应用名称' }]}>
            <Input placeholder="Nice Desktop" />
          </Form.Item>
          <Form.Item label="Slug" name="slug" rules={[{ required: true, message: '请输入 slug' }]}>
            <Input placeholder="nice-desktop" />
          </Form.Item>
          <Form.Item label="平台" name="platform" initialValue="windows" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'windows', label: 'Windows' },
                { value: 'macos', label: 'macOS' },
                { value: 'linux', label: 'Linux' },
                { value: 'android', label: 'Android' },
                { value: 'ios', label: 'iOS' },
              ]}
            />
          </Form.Item>
          <Form.Item label="说明" name="description">
            <TextArea rows={4} placeholder="描述该应用的发布用途" />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            创建应用
          </Button>
        </Form>
      </Drawer>

      <Drawer
        title="新建版本"
        width={520}
        open={releaseDrawerOpen}
        onClose={() => setReleaseDrawerOpen(false)}
        destroyOnClose
      >
        <Form
          form={releaseForm}
          layout="vertical"
          initialValues={{ channel: 'stable', publishNow: false }}
          onFinish={(values) => void onCreateRelease(values)}
        >
          <Form.Item label="应用" name="applicationId" rules={[{ required: true, message: '请选择应用' }]}>
            <Select
              placeholder="请选择应用"
              options={applications.map((item) => ({ value: item.id, label: item.name }))}
            />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="版本号" name="version" rules={[{ required: true, message: '请输入版本号' }]}>
                <Input placeholder="1.5.0" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="渠道" name="channel" rules={[{ required: true }]}>
                <Select
                  options={[
                    { value: 'stable', label: 'stable' },
                    { value: 'beta', label: 'beta' },
                    { value: 'alpha', label: 'alpha' },
                  ]}
                />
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
          <Form.Item label="立即发布" name="publishNow" valuePropName="checked">
            <Switch checkedChildren="发布" unCheckedChildren="草稿" />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            创建版本
          </Button>
        </Form>
      </Drawer>
    </>
  );
}

