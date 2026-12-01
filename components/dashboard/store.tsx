'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { STORAGE_KEY, loadWorkspace, saveWorkspace } from '@/lib/demo-store';
import { today } from '@/lib/rules';
import { type Action, ActionError, type Workspace, apply, sampleWorkspace } from '@/lib/workspace';

type Toast = { id: number; text: string; error: boolean };
type Store = {
  data: Workspace;
  day: string;
  run: (action: Action) => boolean;
  reset: () => void;
  toast: Toast | null;
};

const Context = createContext<Store | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Workspace | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const day = useMemo(() => today(), []);

  useEffect(() => {
    setData(loadWorkspace());
    // A request sent from the website in another tab shows up here without a reload.
    const sync = (event: StorageEvent) => { if (event.key === STORAGE_KEY) setData(loadWorkspace()); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const run = useCallback((action: Action) => {
    if (!data) return false;
    const draft: Workspace = structuredClone(data);
    try {
      const text = apply(draft, action, day);
      saveWorkspace(draft);
      setData(draft);
      setToast({ id: Date.now(), text, error: false });
      return true;
    } catch (error) {
      const text = error instanceof ActionError ? error.message : 'That did not work. Try again.';
      setToast({ id: Date.now(), text, error: true });
      return false;
    }
  }, [data, day]);

  const reset = useCallback(() => {
    const fresh = sampleWorkspace(day);
    saveWorkspace(fresh);
    setData(fresh);
    setToast({ id: Date.now(), text: 'Sample data restored.', error: false });
  }, [day]);

  if (!data) {
    return <div className="dash-loading" role="status">Opening the Crown Fitness workspace…</div>;
  }
  return <Context.Provider value={{ data, day, run, reset, toast }}>{children}</Context.Provider>;
}

export function useWorkspace() {
  const store = useContext(Context);
  if (!store) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return store;
}
