import { type Workspace, sampleWorkspace } from './workspace.ts';

/** The demo dashboard keeps its workspace in this browser, so it runs on any static or serverless host. */
export const STORAGE_KEY = 'crown-demo-v3';
export const demoEnabled = process.env.NEXT_PUBLIC_DEMO_DASHBOARD !== 'false';

export function loadWorkspace(): Workspace {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const data = JSON.parse(saved) as Workspace;
      if (data?.version === 3 && Array.isArray(data.members) && Array.isArray(data.staff)) return data;
    }
  } catch {
    /* storage blocked or corrupted: start from the sample */
  }
  return sampleWorkspace();
}

export function saveWorkspace(data: Workspace) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
