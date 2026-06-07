import type { Task } from '../../types';

interface TaskListProps {
  tasks: Task[];
  onEdit: (index: number) => void;
  onDuplicate: (index: number) => void;
  onDelete: (index: number) => void;
  onMove: (index: number, direction: number) => void;
}

export default function TaskList({ tasks, onEdit, onDuplicate, onDelete, onMove }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        Chưa có dòng công việc nào. Hãy thêm công việc mới từ panel bên phải hoặc bấm nút "Dữ liệu mẫu" để thử nghiệm!
      </div>
    );
  }

  return (
    <div className="tasks-list" id="tasks-list">
      {tasks.map((t, index) => {
        let progressBadgeClass = 'badge-gray';
        if (t.progress === '100%') progressBadgeClass = 'badge-success';
        else if (t.progress === '50%' || t.progress === '>50%') progressBadgeClass = 'badge-warning';
        else if (t.progress === '<50%') progressBadgeClass = 'badge-danger';

        let statusBadgeClass = 'badge-gray';
        if (t.status === 'Done') statusBadgeClass = 'badge-success';
        else if (t.status === 'In-Progress') statusBadgeClass = 'badge-warning';
        else if (t.status === 'Pending') statusBadgeClass = 'badge-danger';

        const summaryLines = t.task_summary.split('\n');
        const summaryTitle = summaryLines[0] || '';
        const summaryBullets = summaryLines.slice(1).join('\n');

        return (
          <div className="task-card" key={index}>
            <div className="task-reorder-btn">
              <button
                className="reorder-arrow"
                onClick={() => onMove(index, -1)}
                disabled={index === 0}
                style={index === 0 ? { opacity: 0.2, cursor: 'not-allowed' } : {}}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <polyline points="18 15 12 9 6 15" />
                </svg>
              </button>
              <button
                className="reorder-arrow"
                onClick={() => onMove(index, 1)}
                disabled={index === tasks.length - 1}
                style={index === tasks.length - 1 ? { opacity: 0.2, cursor: 'not-allowed' } : {}}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
            </div>
            <div className="task-main-info">
              <div className="task-card-header">
                {t.jira_id && <span className="task-jira-id">[{t.jira_id}]</span>}
                <span className="task-title">{summaryTitle}</span>
              </div>
              <div className="task-card-badges">
                <span className="badge badge-gray">{t.type}</span>
                <span className="badge badge-gray">{t.platform}</span>
                <span className="badge badge-gray">{t.test_phase}</span>
                <span className={`badge ${progressBadgeClass}`}>Tỷ lệ: {t.progress}</span>
                <span className={`badge ${statusBadgeClass}`}>{t.status}</span>
              </div>
              {summaryBullets && <div className="task-subtasks">{summaryBullets}</div>}
              <div className="task-hours-summary">
                <span>Est: <strong>{t.est_hours}h</strong></span> | 
                <span>Actual: <strong>{t.act_hours}h</strong></span> | 
                <span>Today: <strong>{t.today_hours}h</strong></span>
                {(t.tc_execution > 0 || t.bug_logged > 0) && (
                  <>
                    | <span>TC Exec: <strong>{t.tc_execution}</strong></span> 
                    | <span>Bugs: <strong>{t.bug_logged}</strong></span>
                  </>
                )}
              </div>
            </div>
            <div className="task-actions">
              <button className="btn btn-secondary btn-icon-only" onClick={() => onEdit(index)} title="Chỉnh sửa">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </button>
              <button className="btn btn-secondary btn-icon-only" onClick={() => onDuplicate(index)} title="Nhân bản">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
              </button>
              <button className="btn btn-danger btn-icon-only" onClick={() => onDelete(index)} title="Xóa">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18" />
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                </svg>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
