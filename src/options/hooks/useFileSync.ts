import { useState, useEffect, useCallback, useRef } from 'react';
import type { Task, FileSyncState } from '../../types';

const FILE_DB_NAME = 'DailyReportFileDB';
const FILE_DB_STORE = 'fileHandles';

function openFileDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(FILE_DB_NAME, 1);
    req.onupgradeneeded = e => {
      (e.target as IDBOpenDBRequest).result.createObjectStore(FILE_DB_STORE);
    };
    req.onsuccess = e => resolve((e.target as IDBOpenDBRequest).result);
    req.onerror = e => reject((e.target as IDBOpenDBRequest).error);
  });
}

async function saveFileHandleToDB(handle: FileSystemFileHandle): Promise<void> {
  const db = await openFileDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(FILE_DB_STORE, 'readwrite');
    tx.objectStore(FILE_DB_STORE).put(handle, 'mainFile');
    tx.oncomplete = () => resolve();
    tx.onerror = e => reject((e.target as IDBTransaction).error);
  });
}

async function loadFileHandleFromDB(): Promise<FileSystemFileHandle | null> {
  try {
    const db = await openFileDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FILE_DB_STORE, 'readonly');
      const req = tx.objectStore(FILE_DB_STORE).get('mainFile');
      req.onsuccess = e => resolve((e.target as IDBRequest).result || null);
      req.onerror = e => reject((e.target as IDBRequest).error);
    });
  } catch (e) {
    return null;
  }
}

function parseDateStr(dateStr: string): Date {
  if (!dateStr) return new Date(0);
  const months: Record<string, number> = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  const parts = dateStr.split('-');
  if (parts.length !== 3) return new Date(0);
  const day = parseInt(parts[0]);
  const mon = months[parts[1]];
  const year = 2000 + parseInt(parts[2]);
  return new Date(year, mon ?? 0, day);
}

export function useFileSync(
  tasks: Task[],
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>,
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void
) {
  const [syncState, setSyncState] = useState<FileSyncState>('disconnected');
  const fileHandleRef = useRef<FileSystemFileHandle | null>(null);
  const isInitialLoad = useRef<boolean>(true);

  const updateFileSyncUI = useCallback((state: FileSyncState) => {
    setSyncState(state);
    if (state === 'saved') {
      setTimeout(() => setSyncState('connected'), 2000);
    }
  }, []);

  const loadTasksFromFile = useCallback(async (handle: FileSystemFileHandle) => {
    try {
      const file = await handle.getFile();
      const text = await file.text();
      if (!text.trim()) return;

      const data = JSON.parse(text);
      if (data && Array.isArray(data.tasks) && data.tasks.length > 0) {
        setTasks(prev => {
          const fileDates = new Set(data.tasks.map((t: Task) => t.date));
          const localOnly = prev.filter(t => !fileDates.has(t.date));
          const merged = [...data.tasks, ...localOnly];
          localStorage.setItem('daily_report_tasks', JSON.stringify(merged));
          return merged;
        });
        const saved = new Date(data.lastSaved).toLocaleString('vi-VN');
        showToast(`✅ Đã tải ${data.tasks.length} task từ file (${saved})`, 'success');
      }
    } catch (e) {
      console.error('Error loading from file:', e);
    }
  }, [setTasks, showToast]);

  const saveTasksToFile = useCallback(async (currentTasks: Task[]) => {
    const handle = fileHandleRef.current;
    if (!handle) return;

    try {
      const cutoff = new Date();
      cutoff.setHours(0, 0, 0, 0);
      cutoff.setDate(cutoff.getDate() - 15);

      const filteredTasks = currentTasks.filter(t => parseDateStr(t.date) >= cutoff);

      const data = {
        version: 1,
        lastSaved: new Date().toISOString(),
        retentionDays: 15,
        tasks: filteredTasks
      };

      const writable = await handle.createWritable();
      await writable.write(JSON.stringify(data, null, 2));
      await writable.close();

      updateFileSyncUI('saved');
    } catch (e: any) {
      console.error('Error saving to file:', e);
      if (e.name === 'NotAllowedError') {
        updateFileSyncUI('needs-reconnect');
      } else {
        updateFileSyncUI('error');
      }
    }
  }, [updateFileSyncUI]);

  // Handle tasks updates to auto-save to file
  useEffect(() => {
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      return;
    }
    if (fileHandleRef.current && syncState === 'connected') {
      saveTasksToFile(tasks);
    }
  }, [tasks, syncState, saveTasksToFile]);

  // Initialize: Reconnect to file storage
  useEffect(() => {
    if (!('showSaveFilePicker' in window)) {
      return;
    }

    const initStorage = async () => {
      const handle = await loadFileHandleFromDB();
      if (!handle) return;

      fileHandleRef.current = handle;
      const perm = await (handle as any).queryPermission({ mode: 'readwrite' });
      if (perm === 'granted') {
        await loadTasksFromFile(handle);
        setSyncState('connected');
      } else {
        setSyncState('needs-reconnect');
      }
    };

    initStorage();
  }, [loadTasksFromFile]);

  const connectFile = async () => {
    if (!('showSaveFilePicker' in window)) {
      showToast('Trình duyệt không hỗ trợ File System Access API', 'error');
      return;
    }

    if (fileHandleRef.current) {
      const perm = await (fileHandleRef.current as any).queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted') {
        const newPerm = await (fileHandleRef.current as any).requestPermission({ mode: 'readwrite' });
        if (newPerm === 'granted') {
          await loadTasksFromFile(fileHandleRef.current);
          setSyncState('connected');
          showToast('✅ Đã kết nối lại file lưu trữ!', 'success');
        }
      } else {
        showToast('📁 File đang được kết nối và tự động lưu.', 'success');
      }
      return;
    }

    try {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: 'daily_report_data.json',
        types: [{
          description: 'Daily Report Data (JSON)',
          accept: { 'application/json': ['.json'] }
        }]
      });

      fileHandleRef.current = handle;
      await saveFileHandleToDB(handle);

      try {
        const file = await handle.getFile();
        const text = await file.text();
        if (text.trim()) {
          const data = JSON.parse(text);
          if (data && Array.isArray(data.tasks) && data.tasks.length > 0) {
            if (confirm(`File đã có ${data.tasks.length} task (lưu lúc ${new Date(data.lastSaved).toLocaleString('vi-VN')}). Bạn muốn tải dữ liệu từ file không?`)) {
              setTasks(data.tasks);
              localStorage.setItem('daily_report_tasks', JSON.stringify(data.tasks));
              setSyncState('connected');
              showToast(`✅ Đã tải ${data.tasks.length} task từ file!`, 'success');
              return;
            }
          }
        }
      } catch (e) { /* new file */ }

      await saveTasksToFile(tasks);
      setSyncState('connected');
      showToast('✅ Đã kết nối file! Data sẽ tự động lưu mỗi khi bạn sửa đổi.', 'success');
    } catch (e: any) {
      if (e.name !== 'AbortError') {
        showToast('Lỗi chọn file: ' + e.message, 'error');
      }
    }
  };

  const getSyncStateDetails = () => {
    const states = {
      disconnected: { color: '#6b7280', text: 'Lưu vào file', title: 'Chưa kết nối — Click để chọn file lưu trữ' },
      connected: { color: '#22c55e', text: '📁 File kết nối', title: 'Đang kết nối file — tự động lưu khi có thay đổi' },
      saved: { color: '#00ffd2', text: '✓ Đã lưu file', title: 'Vừa lưu file thành công!' },
      'needs-reconnect': { color: '#f59e0b', text: 'Kết nối lại file', title: 'Cần xác nhận lại quyền — Click để kết nối lại' },
      error: { color: '#ef4444', text: 'Lỗi ghi file', title: 'Không thể ghi file — Click để thử lại' },
    };
    return states[syncState] || states.disconnected;
  };

  return { syncState, connectFile, getSyncStateDetails, forceSave: () => saveTasksToFile(tasks) };
}
