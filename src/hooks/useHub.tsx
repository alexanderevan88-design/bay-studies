"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  HUB_EVENT,
  loadHubFirms,
  loadHubProfile,
  loadHubQueue,
  saveHubProfile,
  saveHubQueue,
  setFirmStatus,
  skipStudy,
  unskipStudy,
  upsertApplication,
} from "@/lib/hubStore";
import {
  DEFAULT_HUB_PROFILE,
  EMPTY_HUB_QUEUE,
  type FirmJoinStatus,
  type HubApplication,
  type HubFirmMap,
  type HubProfile,
  type HubQueue,
  type HubTagKey,
} from "@/lib/hubTypes";

type HubContextValue = {
  ready: boolean;
  profile: HubProfile;
  firms: HubFirmMap;
  queue: HubQueue;
  updateProfile: (partial: Partial<HubProfile>) => void;
  setTag: (tag: HubTagKey, value: boolean) => void;
  setFirm: (id: string, status: FirmJoinStatus) => void;
  skip: (studyId: string) => void;
  unskip: (studyId: string) => void;
  saveApplication: (app: HubApplication) => void;
  setQueue: (queue: HubQueue) => void;
};

const HubContext = createContext<HubContextValue | null>(null);

export function HubProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<HubProfile>(DEFAULT_HUB_PROFILE);
  const [firms, setFirms] = useState<HubFirmMap>({});
  const [queue, setQueueState] = useState<HubQueue>(EMPTY_HUB_QUEUE);

  const reload = useCallback(() => {
    setProfile(loadHubProfile());
    setFirms(loadHubFirms());
    setQueueState(loadHubQueue());
    setReady(true);
  }, []);

  useEffect(() => {
    reload();
    window.addEventListener(HUB_EVENT, reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener(HUB_EVENT, reload);
      window.removeEventListener("storage", reload);
    };
  }, [reload]);

  const updateProfile = useCallback((partial: Partial<HubProfile>) => {
    setProfile((prev) => saveHubProfile({ ...prev, ...partial, tags: partial.tags ?? prev.tags }));
  }, []);

  const setTag = useCallback((tag: HubTagKey, value: boolean) => {
    setProfile((prev) =>
      saveHubProfile({
        ...prev,
        tags: { ...prev.tags, [tag]: value },
      })
    );
  }, []);

  const setFirm = useCallback((id: string, status: FirmJoinStatus) => {
    setFirms(setFirmStatus(id, status));
  }, []);

  const skip = useCallback((studyId: string) => {
    setQueueState(skipStudy(studyId));
  }, []);

  const unskip = useCallback((studyId: string) => {
    setQueueState(unskipStudy(studyId));
  }, []);

  const saveApplication = useCallback((app: HubApplication) => {
    setQueueState(upsertApplication(app));
  }, []);

  const setQueue = useCallback((next: HubQueue) => {
    setQueueState(saveHubQueue(next));
  }, []);

  const value = useMemo(
    () => ({
      ready,
      profile,
      firms,
      queue,
      updateProfile,
      setTag,
      setFirm,
      skip,
      unskip,
      saveApplication,
      setQueue,
    }),
    [
      ready,
      profile,
      firms,
      queue,
      updateProfile,
      setTag,
      setFirm,
      skip,
      unskip,
      saveApplication,
      setQueue,
    ]
  );

  return <HubContext.Provider value={value}>{children}</HubContext.Provider>;
}

export function useHub() {
  const ctx = useContext(HubContext);
  if (!ctx) throw new Error("useHub must be used within HubProvider");
  return ctx;
}
