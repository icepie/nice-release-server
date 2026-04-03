import {
  AppstoreOutlined,
  CloudUploadOutlined,
  DeploymentUnitOutlined,
  RocketOutlined,
} from '@ant-design/icons';

export type MenuKey = 'dashboard' | 'applications' | 'releases' | 'artifacts';

export const menuItems = [
  { key: 'dashboard', path: '/dashboard', icon: <AppstoreOutlined />, label: '总览面板' },
  { key: 'applications', path: '/applications', icon: <DeploymentUnitOutlined />, label: '应用管理' },
  { key: 'releases', path: '/releases', icon: <RocketOutlined />, label: '版本发布' },
  { key: 'artifacts', path: '/artifacts', icon: <CloudUploadOutlined />, label: '制品接入' },
];

export const pageMeta: Record<MenuKey, { title: string; description: string }> = {
  dashboard: {
    title: '总览面板',
    description: '从全局视角观察应用、版本和发布状态，适合作为日常运营首页。',
  },
  applications: {
    title: '应用管理',
    description: '集中维护应用信息、查看应用详情，并按应用维度浏览版本历史。',
  },
  releases: {
    title: '版本发布',
    description: '面向发布流程的工作台，负责创建版本、筛选版本和做状态流转。',
  },
  artifacts: {
    title: '制品接入',
    description: '预留给安装包上传、对象存储、签名校验和下载分发能力。',
  },
};

export function menuKeyFromPath(pathname: string): MenuKey {
  if (pathname.startsWith('/applications')) {
    return 'applications';
  }

  if (pathname.startsWith('/releases')) {
    return 'releases';
  }

  if (pathname.startsWith('/artifacts')) {
    return 'artifacts';
  }

  return 'dashboard';
}
