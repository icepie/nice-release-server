import { App as AntApp } from 'antd';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import type {
  Application,
  ApplicationDetail,
  CreateApplicationInput,
  CreateReleaseInput,
  Release,
  Summary,
  UpdateReleaseStatusInput,
} from '../api/client';
import {
  createApplication,
  createRelease,
  fetchApplicationDetail,
  fetchApplications,
  fetchReleases,
  fetchSummary,
  updateReleaseStatus,
} from '../api/client';

type ReleaseStatus = UpdateReleaseStatusInput['status'];

type ReleaseAdminContextValue = {
  summary: Summary | null;
  applications: Application[];
  releases: Release[];
  selectedApplicationId: string;
  selectedApplication: Application | null;
  applicationDetail: ApplicationDetail | null;
  loading: boolean;
  detailLoading: boolean;
  appDrawerOpen: boolean;
  releaseDrawerOpen: boolean;
  setAppDrawerOpen: (open: boolean) => void;
  setReleaseDrawerOpen: (open: boolean) => void;
  loadAll: (preferredApplicationId?: string) => Promise<void>;
  loadApplicationDetail: (id: string) => Promise<void>;
  handleCreateApplication: (values: CreateApplicationInput) => Promise<Application>;
  handleCreateRelease: (values: CreateReleaseInput) => Promise<Release>;
  handleUpdateStatus: (releaseId: string, status: ReleaseStatus) => Promise<void>;
  handleBatchUpdateStatus: (releaseIds: string[], status: ReleaseStatus) => Promise<void>;
};

const ReleaseAdminContext = createContext<ReleaseAdminContextValue | null>(null);

export function ReleaseAdminProvider({ children }: PropsWithChildren) {
  const { message } = AntApp.useApp();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [releases, setReleases] = useState<Release[]>([]);
  const [selectedApplicationId, setSelectedApplicationId] = useState('');
  const [applicationDetail, setApplicationDetail] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [appDrawerOpen, setAppDrawerOpen] = useState(false);
  const [releaseDrawerOpen, setReleaseDrawerOpen] = useState(false);

  const loadApplicationDetail = useCallback(
    async (id: string) => {
      if (!id) {
        setApplicationDetail(null);
        return;
      }

      setDetailLoading(true);
      try {
        const detail = await fetchApplicationDetail(id);
        setApplicationDetail(detail);
        setSelectedApplicationId(id);
      } catch (error) {
        message.error(error instanceof Error ? error.message : '加载应用详情失败');
      } finally {
        setDetailLoading(false);
      }
    },
    [message],
  );

  const loadAll = useCallback(
    async (preferredApplicationId?: string) => {
      setLoading(true);
      try {
        const [summaryData, applicationData, releaseData] = await Promise.all([
          fetchSummary(),
          fetchApplications(),
          fetchReleases(),
        ]);

        setSummary(summaryData);
        setApplications(applicationData);
        setReleases(releaseData);

        const nextSelectedId =
          preferredApplicationId && applicationData.some((item) => item.id === preferredApplicationId)
            ? preferredApplicationId
            : selectedApplicationId && applicationData.some((item) => item.id === selectedApplicationId)
              ? selectedApplicationId
              : applicationData[0]?.id ?? '';

        setSelectedApplicationId(nextSelectedId);
        if (nextSelectedId) {
          await loadApplicationDetail(nextSelectedId);
        } else {
          setApplicationDetail(null);
        }
      } catch (error) {
        message.error(error instanceof Error ? error.message : '加载失败');
      } finally {
        setLoading(false);
      }
    },
    [loadApplicationDetail, message, selectedApplicationId],
  );

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateApplication = useCallback(
    async (values: CreateApplicationInput) => {
      const created = await createApplication(values);
      message.success('应用已创建');
      setAppDrawerOpen(false);
      await loadAll(created.id);
      return created;
    },
    [loadAll, message],
  );

  const handleCreateRelease = useCallback(
    async (values: CreateReleaseInput) => {
      const created = await createRelease(values);
      message.success('版本已创建');
      setReleaseDrawerOpen(false);
      await loadAll(created.applicationId);
      return created;
    },
    [loadAll, message],
  );

  const handleUpdateStatus = useCallback(
    async (releaseId: string, status: ReleaseStatus) => {
      await updateReleaseStatus(releaseId, { status });
      const text =
        status === 'published'
          ? '版本已发布'
          : status === 'archived'
            ? '版本已归档'
            : '版本已恢复为草稿';
      message.success(text);
      await loadAll(selectedApplicationId);
    },
    [loadAll, message, selectedApplicationId],
  );

  const handleBatchUpdateStatus = useCallback(
    async (releaseIds: string[], status: ReleaseStatus) => {
      if (!releaseIds.length) {
        return;
      }

      await Promise.all(releaseIds.map((releaseId) => updateReleaseStatus(releaseId, { status })));
      const text =
        status === 'published'
          ? `已批量发布 ${releaseIds.length} 个版本`
          : status === 'archived'
            ? `已批量归档 ${releaseIds.length} 个版本`
            : `已批量恢复 ${releaseIds.length} 个版本为草稿`;
      message.success(text);
      await loadAll(selectedApplicationId);
    },
    [loadAll, message, selectedApplicationId],
  );

  const selectedApplication = useMemo(
    () => applications.find((item) => item.id === selectedApplicationId) ?? null,
    [applications, selectedApplicationId],
  );

  const value = useMemo<ReleaseAdminContextValue>(
    () => ({
      summary,
      applications,
      releases,
      selectedApplicationId,
      selectedApplication,
      applicationDetail,
      loading,
      detailLoading,
      appDrawerOpen,
      releaseDrawerOpen,
      setAppDrawerOpen,
      setReleaseDrawerOpen,
      loadAll,
      loadApplicationDetail,
      handleCreateApplication,
      handleCreateRelease,
      handleUpdateStatus,
      handleBatchUpdateStatus,
    }),
    [
      summary,
      applications,
      releases,
      selectedApplicationId,
      selectedApplication,
      applicationDetail,
      loading,
      detailLoading,
      appDrawerOpen,
      releaseDrawerOpen,
      loadAll,
      loadApplicationDetail,
      handleCreateApplication,
      handleCreateRelease,
      handleUpdateStatus,
      handleBatchUpdateStatus,
    ],
  );

  return <ReleaseAdminContext.Provider value={value}>{children}</ReleaseAdminContext.Provider>;
}

export function useReleaseAdmin() {
  const context = useContext(ReleaseAdminContext);
  if (!context) {
    throw new Error('useReleaseAdmin must be used within ReleaseAdminProvider');
  }

  return context;
}
