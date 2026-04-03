import { Breadcrumb, Button, Flex, Layout, Menu, Space, Typography } from 'antd';
import { MenuFoldOutlined, MenuUnfoldOutlined, PlusOutlined, RocketOutlined, SyncOutlined } from '@ant-design/icons';
import { useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

import { AppDrawers } from '../components/app-drawers';
import { menuItems, menuKeyFromPath, pageMeta } from '../config/navigation';
import { useReleaseAdmin } from '../context/release-admin-context';

const { Header, Content, Sider } = Layout;
const { Title, Paragraph, Text } = Typography;

export function AdminShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const activeMenuKey = useMemo(() => menuKeyFromPath(location.pathname), [location.pathname]);
  const [siderCollapsed, setSiderCollapsed] = useState(false);
  const { setAppDrawerOpen, setReleaseDrawerOpen, loadAll, selectedApplicationId } = useReleaseAdmin();

  return (
    <>
      <Layout className="admin-layout">
        <Sider
          width={280}
          collapsible
          collapsed={siderCollapsed}
          trigger={null}
          theme="light"
          collapsedWidth={88}
          className="admin-sider"
        >
          <div className="brand-panel">
            <div className="brand-kicker">{siderCollapsed ? 'Ant' : 'Ant Design Admin'}</div>
            {siderCollapsed ? (
              <Title level={3} className="brand-title brand-title-collapsed">
                发布
              </Title>
            ) : (
              <>
                <Title level={2} className="brand-title">
                  软件发布后台
                </Title>
                <Paragraph className="brand-copy">
                  围绕应用、版本、渠道和状态流转组织发布工作流。
                </Paragraph>
              </>
            )}
          </div>
          <Menu
            mode="inline"
            selectedKeys={[activeMenuKey]}
            onClick={({ key }) => {
              const target = menuItems.find((item) => item.key === key);
              if (target) {
                navigate(target.path);
              }
            }}
            items={menuItems}
          />
        </Sider>

        <Layout>
          <Header className="admin-header">
            <Flex align="center" justify="space-between" gap={16} wrap="wrap">
              <Flex align="center" gap={12}>
                <Button
                  type="text"
                  className="collapse-trigger"
                  icon={siderCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                  onClick={() => setSiderCollapsed((value) => !value)}
                />
                <div>
                  <Breadcrumb
                    items={[
                      { title: '后台' },
                      { title: pageMeta[activeMenuKey].title },
                    ]}
                    className="page-breadcrumb"
                  />
                  <Title level={3} className="header-title">
                    {pageMeta[activeMenuKey].title}
                  </Title>
                  <Text type="secondary">{pageMeta[activeMenuKey].description}</Text>
                </div>
              </Flex>
              <Space wrap>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => setAppDrawerOpen(true)}>
                  新建应用
                </Button>
                <Button icon={<RocketOutlined />} onClick={() => setReleaseDrawerOpen(true)}>
                  新建版本
                </Button>
                <Button icon={<SyncOutlined />} onClick={() => void loadAll(selectedApplicationId)}>
                  刷新数据
                </Button>
              </Space>
            </Flex>
          </Header>

          <Content className="admin-content">
            <Outlet />
          </Content>
        </Layout>
      </Layout>

      <AppDrawers />
    </>
  );
}

