import { useState, useEffect, useCallback, useRef } from 'react';
import type { Task } from '../types';
import PreviewSection from './components/PreviewSection';
import OutlookComposer from './components/OutlookComposer';
import DataManagement from './components/DataManagement';
import { useFileSync } from './hooks/useFileSync';
import { SAMPLE_TASKS } from './helpers/sampleData';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeTab, setActiveTab] = useState<'editor' | 'data'>('editor');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);

  const toastTimerRef = useRef<any>(null);

  const showToast = useCallback((msg: string, type: 'success' | 'error' | 'info' = 'success', ms = 3000) => {
    setToast({ msg, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), ms);
  }, []);

  const fileSync = useFileSync(tasks, setTasks, showToast);

  // Initialize: load tasks and theme
  useEffect(() => {
    const stored = localStorage.getItem('daily_report_tasks');
    if (stored) {
      try {
        setTasks(JSON.parse(stored));
      } catch (e) {
        setTasks([...SAMPLE_TASKS]);
      }
    } else {
      setTasks([...SAMPLE_TASKS]);
    }

    const savedTheme = (localStorage.getItem('theme') || 'light') as 'light' | 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Save to LocalStorage whenever tasks change
  useEffect(() => {
    if (tasks.length > 0) {
      localStorage.setItem('daily_report_tasks', JSON.stringify(tasks));
    }
  }, [tasks]);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('theme', nextTheme);
    showToast(`Đã chuyển sang giao diện ${nextTheme === 'dark' ? 'tối' : 'sáng'}!`, 'success');
  };

  const loadSampleData = () => {
    if (tasks.length > 0 && !confirm('Dữ liệu hiện tại sẽ bị ghi đè bởi dữ liệu mẫu. Bạn đồng ý chứ?')) {
      return;
    }
    setTasks([...SAMPLE_TASKS]);
    localStorage.setItem('daily_report_tasks', JSON.stringify(SAMPLE_TASKS));
    showToast('Đã tải dữ liệu mẫu thành công', 'success');
  };

  const clearAllTasks = () => {
    if (confirm('CẢNH BÁO: Hành động này sẽ xóa toàn bộ danh sách công việc hiện tại. Bạn có muốn tiếp tục?')) {
      setTasks([]);
      localStorage.removeItem('daily_report_tasks');
      showToast('Đã xóa toàn bộ công việc', 'success');
    }
  };

  const duplicateTask = (index: number) => {
    setTasks(prev => {
      const updated = [...prev];
      if (updated[index]) {
        const dup = { ...updated[index] };
        updated.splice(index + 1, 0, dup);
        showToast('Đã nhân bản công việc', 'success');
      }
      localStorage.setItem('daily_report_tasks', JSON.stringify(updated));
      return updated;
    });
  };

  const deleteTask = (index: number) => {
    if (confirm('Bạn có chắc chắn muốn xóa công việc này?')) {
      setTasks(prev => {
        const updated = prev.filter((_, idx) => idx !== index);
        showToast('Đã xóa công việc', 'success');
        localStorage.setItem('daily_report_tasks', JSON.stringify(updated));
        return updated;
      });
    }
  };

  const insertTaskAtIndex = (index: number) => {
    setTasks(prev => {
      const adjacent = prev[index] || prev[index - 1] || {};
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const today = `${new Date().getDate()}-${months[new Date().getMonth()]}-${String(new Date().getFullYear()).substring(2)}`;
      
      const newTask: Task = {
        team: adjacent.team || 'ZVIDEO',
        domain: adjacent.domain || 'ThamVM',
        date: adjacent.date || today,
        type: adjacent.type || 'Testing',
        test_request_team: adjacent.test_request_team || 'ZVIDEO',
        platform: adjacent.platform || 'Android',
        test_phase: adjacent.test_phase || 'Alpha',
        task_summary: 'Công việc mới\n- Chi tiết công việc',
        jira_id: '',
        est_hours: 0,
        act_hours: 0,
        today_hours: 0,
        progress: '100%',
        status: 'Done',
        tc_creation: 0,
        tc_execution: 0,
        tc_reviewed: 0,
        tc_error: 0,
        bug_logged: 0,
        bug_verified: 0
      };
      const updated = [...prev];
      updated.splice(index, 0, newTask);
      showToast(`Đã thêm dòng mới tại vị trí #${index + 1}`, 'success');
      localStorage.setItem('daily_report_tasks', JSON.stringify(updated));
      return updated;
    });
  };

  const moveTask = (index: number, direction: number) => {
    setTasks(prev => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[targetIndex];
      updated[targetIndex] = temp;
      showToast('Đã đổi vị trí công việc', 'success');
      localStorage.setItem('daily_report_tasks', JSON.stringify(updated));
      return updated;
    });
  };

  const syncToExtension = useCallback(async (details: any) => {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
    try {
      const stored = await chrome.storage.local.get('emailData') as { emailData?: any };
      const current = stored.emailData || {};
      await chrome.storage.local.set({
        emailData: {
          ...current,
          ok: true,
          tasks,
          ...details,
          updatedAt: new Date().toISOString(),
        }
      });
    } catch (e) {
      // Ignore storage errors outside extension scope
    }
  }, [tasks]);

  const syncStateDetails = fileSync.getSyncStateDetails();

  return (
    <div className="app-container">
      {/* Header */}
      <header>
        <div className="logo-section">
          <h1>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <path d="m9 14 2 2 4-4" />
            </svg>
            Daily Report Manager
          </h1>
          <p>Quản lý & tạo báo cáo ngày cho Outlook / Excel nhanh chóng</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <nav className="tabs-nav">
            <button className={`tab-btn ${activeTab === 'editor' ? 'active' : ''}`} onClick={() => setActiveTab('editor')}>
              Trình soạn thảo
            </button>
            <button className={`tab-btn ${activeTab === 'data' ? 'active' : ''}`} onClick={() => setActiveTab('data')}>
              Nhập/Xuất Dữ liệu
            </button>
          </nav>

          {activeTab === 'editor' && (
            <>
              <button type="button" onClick={loadSampleData} className="btn btn-secondary" style={{ padding: '8px 14px', borderRadius: '12px', fontSize: '13px' }} title="Tải dữ liệu mẫu">
                Dữ liệu mẫu
              </button>
              <button type="button" onClick={clearAllTasks} className="btn btn-danger" style={{ padding: '8px 14px', borderRadius: '12px', fontSize: '13px', backgroundColor: '#e81123', color: '#fff', border: 'none' }} title="Xóa toàn bộ danh sách">
                Xóa hết
              </button>
            </>
          )}
          
          <button type="button" onClick={toggleTheme} className="btn btn-secondary" style={{ padding: '10px', borderRadius: '12px', width: '40px', height: '40px' }} title="Đổi giao diện">
            {theme === 'light' ? '🌙' : '☀️'}
          </button>

          <button type="button" onClick={fileSync.connectFile} className="btn btn-secondary" title={syncStateDetails.title} style={{ padding: '8px 14px', borderRadius: '12px', display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: syncStateDetails.color }}></span>
            <span>{syncStateDetails.text}</span>
          </button>
        </div>
      </header>

      {/* Tabs Contents */}
      {activeTab === 'editor' ? (
        <main className="tab-content active">
          <div className="editor-layout">
            <PreviewSection tasks={tasks} theme={theme} setTasks={setTasks} showToast={showToast} onDuplicateTask={duplicateTask} onDeleteTask={deleteTask} onInsertTaskAtIndex={insertTaskAtIndex} onMoveTask={moveTask} />
            <OutlookComposer tasks={tasks} showToast={showToast} syncToExtension={syncToExtension} />
          </div>
        </main>
      ) : (
        <main className="tab-content active">
          <DataManagement tasks={tasks} setTasks={setTasks} showToast={showToast} onSwitchTab={setActiveTab} />
        </main>
      )}

      {/* Toast notifications */}
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.msg}</div>
        </div>
      )}
    </div>
  );
}
