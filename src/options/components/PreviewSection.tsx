import { useState, useEffect, useRef, Fragment } from 'react';
import type { Task } from '../../types';
import { generateTableHTML, copyTableToClipboard } from '../helpers/clipboardHelper';

interface PreviewSectionProps {
  tasks: Task[];
  theme: string;
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onDuplicateTask: (index: number) => void;
  onDeleteTask: (index: number) => void;
  onInsertTaskAtIndex: (index: number) => void;
  onMoveTask: (index: number, direction: number) => void;
}

export default function PreviewSection({
  tasks,
  theme,
  setTasks,
  showToast,
  onDuplicateTask,
  onDeleteTask,
  onInsertTaskAtIndex,
  onMoveTask
}: PreviewSectionProps) {
  const [editingCell, setEditingCell] = useState<{ index: number; field: keyof Task } | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; index: number } | null>(null);
  
  const menuRef = useRef<HTMLDivElement | null>(null);
  const isDark = theme === 'dark';

  // Stats calculation
  const stats = tasks.reduce(
    (acc, t) => {
      acc.hours += parseFloat(String(t.today_hours || 0)) || 0;
      acc.tcCreated += parseInt(String(t.tc_creation || 0)) || 0;
      acc.tcExecuted += parseInt(String(t.tc_execution || 0)) || 0;
      acc.bugsLogged += parseInt(String(t.bug_logged || 0)) || 0;
      return acc;
    },
    { hours: 0, tcCreated: 0, tcExecuted: 0, bugsLogged: 0 }
  );

  // Close context menu on click outside
  useEffect(() => {
    const handleOutsideClick = () => {
      if (contextMenu) setContextMenu(null);
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, [contextMenu]);

  const handleCellDoubleClick = (index: number, field: keyof Task) => {
    setEditingCell({ index, field });
  };

  const handleCellEditFinish = (index: number, field: keyof Task, rawValue: string) => {
    let value: string | number = rawValue;
    if (['est_hours', 'act_hours', 'today_hours'].includes(field)) {
      value = parseFloat(rawValue) || 0;
    } else if (['tc_creation', 'tc_execution', 'tc_reviewed', 'tc_error', 'bug_logged', 'bug_verified'].includes(field)) {
      value = parseInt(rawValue, 10) || 0;
    }

    setTasks(prev => {
      const updated = [...prev];
      if (updated[index]) {
        updated[index] = { ...updated[index], [field]: value };
      }
      localStorage.setItem('daily_report_tasks', JSON.stringify(updated));
      return updated;
    });

    setEditingCell(null);
    showToast('Đã cập nhật ô dữ liệu!', 'success');
  };

  const handleCellEditCancel = () => {
    setEditingCell(null);
  };

  const handleRowContextMenu = (e: React.MouseEvent, index: number) => {
    e.preventDefault();
    setContextMenu({
      x: e.pageX,
      y: e.pageY,
      index
    });
  };

  // Dropdown list configurations
  const dropdownOptions: Record<string, string[]> = {
    type: ['Testing', 'Report & Plan', 'Team Relax', 'Day-off', 'In-Training', 'Meeting', 'Analyze Documents', 'Create Documents', 'Special Task'],
    platform: ['Android', 'iOS', 'Web', 'PC', 'Mobile', 'PC/Web', 'Hybrid', 'Non Test'],
    test_phase: ['Alpha', 'Beta', 'Staging', 'Production', 'None'],
    progress: ['100%', '90%', '80%', '70%', '60%', '50%', '<50%'],
    status: ['Done', 'In-Progress', 'Passed', 'Failed', 'Pending']
  };

  // Rendering individual cell
  const renderCellContent = (t: Task, index: number, field: keyof Task) => {
    const value = t[field];
    const isEditing = editingCell?.index === index && editingCell?.field === field;

    if (isEditing) {
      if (dropdownOptions[field]) {
        return (
          <select
            className="cell-edit-select"
            defaultValue={String(value)}
            autoFocus
            onBlur={(e) => handleCellEditFinish(index, field, e.target.value)}
            onChange={(e) => handleCellEditFinish(index, field, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') handleCellEditCancel();
            }}
          >
            {dropdownOptions[field].map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        );
      } else if (field === 'task_summary') {
        return (
          <textarea
            className="cell-edit-textarea"
            defaultValue={String(value)}
            autoFocus
            onBlur={(e) => handleCellEditFinish(index, field, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.ctrlKey) {
                handleCellEditFinish(index, field, e.currentTarget.value);
              } else if (e.key === 'Escape') {
                handleCellEditCancel();
              }
            }}
          />
        );
      } else {
        const isNumeric = ['est_hours', 'act_hours', 'today_hours', 'tc_creation', 'tc_execution', 'tc_reviewed', 'tc_error', 'bug_logged', 'bug_verified'].includes(field);
        return (
          <input
            type={isNumeric ? 'number' : 'text'}
            className="cell-edit-input"
            defaultValue={String(value)}
            autoFocus
            step={['est_hours', 'act_hours', 'today_hours'].includes(field) ? '0.1' : '1'}
            min="0"
            onBlur={(e) => handleCellEditFinish(index, field, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleCellEditFinish(index, field, e.currentTarget.value);
              } else if (e.key === 'Escape') {
                handleCellEditCancel();
              }
            }}
          />
        );
      }
    }

    // Default view
    if (field === 'task_summary') {
      const lines = String(value || '').split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length === 0) return <span>&nbsp;</span>;
      return (
        <div style={{ fontFamily: 'Calibri, Arial', textAlign: 'left', lineHeight: 1.5 }}>
          <span style={{ fontWeight: 700 }}>{lines[0]}</span>
          {lines.slice(1).map((line, i) => {
            const bullet = line.startsWith('-') || line.startsWith('•') || line.startsWith('*') ? line : '- ' + line;
            return <div key={i}>&nbsp;{bullet}</div>;
          })}
        </div>
      );
    }

    if (field === 'jira_id' && value) {
      return (
        <a href={`https://za-jira.zalo.services/browse/${value}`} style={{ textDecoration: 'underline' }}>
          {String(value)}
        </a>
      );
    }

    return <span>{String(value ?? '')}</span>;
  };

  const getCellStyles = (t: Task, field: keyof Task) => {
    let background = 'var(--bg-card)';
    let color = 'var(--text-primary)';
    let fontWeight = 'normal';

    if (field === 'test_phase') {
      if (t.test_phase === 'Beta' || t.test_phase === 'Production') {
        background = isDark ? '#3A5E43' : '#C6EFCE';
        color = isDark ? '#ABE2A3' : '#06400C';
      } else if (t.test_phase === 'Alpha' || t.test_phase === 'Staging') {
        background = isDark ? '#61570C' : '#FFEB9C';
        color = isDark ? '#FFFFFF' : '#9C6500';
      }
    } else if (field === 'progress') {
      if (t.progress === '100%') {
        background = isDark ? '#3A5E43' : '#C6EFCE';
        color = isDark ? '#ABE2A3' : '#06400C';
      } else if (t.progress === '<50%') {
        background = isDark ? '#784950' : '#FFC7CE';
        color = isDark ? '#FFC6B6' : '#9C0006';
      } else if (t.progress && t.progress !== 'None' && t.progress !== '') {
        background = isDark ? '#61570C' : '#FFEB9C';
        color = isDark ? '#FFFFFF' : '#9C6500';
      }
    } else if (field === 'status') {
      fontWeight = 'bold';
      if (t.status === 'Passed') {
        background = isDark ? '#3A5E43' : '#00B050';
        color = isDark ? '#ABE2A3' : '#FFFFFF';
      } else if (t.status === 'In-Progress' || t.status === 'Pending') {
        background = isDark ? '#61570C' : '#FFEB9C';
        color = isDark ? '#FFFFFF' : '#000000';
      } else if (t.status === 'Failed') {
        background = isDark ? '#784950' : '#FF0000';
        color = isDark ? '#FFC6B6' : '#FFFFFF';
      }
    }

    return { background, color, fontWeight };
  };

  const executeCopy = (includeHeader: boolean, isExcel: boolean) => {
    copyTableToClipboard(tasks, includeHeader, isExcel, showToast);
  };

  const copyRawHTML = () => {
    const tableHtml = generateTableHTML(tasks, 'light', true, false, false);
    navigator.clipboard.writeText(tableHtml)
      .then(() => showToast('Đã sao chép mã nguồn HTML!', 'success'))
      .catch(() => showToast('Lỗi sao chép mã HTML', 'error'));
  };

  const getSpacerRow = (insertIndex: number) => (
    <tr className="add-row-spacer-tr" key={`spacer-${insertIndex}`}>
      <td colSpan={21} className="add-row-spacer-td" onClick={() => onInsertTaskAtIndex(insertIndex)}>
        <div className="add-row-divider-line"></div>
        <button className="add-row-hover-btn" title="Thêm dòng mới tại đây">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
        </button>
      </td>
    </tr>
  );

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Bản xem trước thư điện tử</h2>
          <p className="panel-subtitle">Bảng HTML được cấu hình nền trắng, tối ưu định dạng dán vào email Outlook hoặc Excel</p>
        </div>
        <div className="preview-actions">
          <button className="btn btn-primary" onClick={() => executeCopy(true, false)} title="Sao chép cho Email (Đầy đủ tiêu đề, màu sắc)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </svg>
            Sao chép cho email
          </button>
          <button className="btn btn-secondary" onClick={() => executeCopy(false, true)} title="Sao chép cho Excel Web (Không tiêu đề, không màu)">
            Sao chép cho Excel Web
          </button>
          <button className="btn btn-secondary" onClick={() => executeCopy(true, true)} title="Sao chép cho Excel Local (Có tiêu đề, không màu)">
            Sao chép cho Excel Local
          </button>
          <button className="btn btn-secondary" onClick={copyRawHTML}>
            Sao chép mã HTML
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="stats-summary">
        <div className="stat-box">
          <div className="stat-value">{tasks.length}</div>
          <div className="stat-label">Tasks</div>
        </div>
        <div className="stat-box">
          <div className="stat-value">{stats.hours}h</div>
          <div className="stat-label">Today Hours</div>
        </div>
        <div className="stat-box">
          <div className="stat-value">{stats.tcCreated}</div>
          <div className="stat-label">TC Created</div>
        </div>
        <div className="stat-box">
          <div className="stat-value">{stats.tcExecuted}</div>
          <div className="stat-label">TC Executed</div>
        </div>
        <div className="stat-box">
          <div className="stat-value">{stats.bugsLogged}</div>
          <div className="stat-label">Bugs Logged</div>
        </div>
      </div>

      {/* Preview Table Container */}
      <div
        className="preview-container"
        id="table-preview-container"
        style={{ backgroundColor: isDark ? '#161b22' : '#ffffff' }}
      >
        <table
          cellSpacing="0"
          cellPadding="0"
          border={0}
          style={{
            borderCollapse: 'collapse',
            borderSpacing: '0px',
            boxSizing: 'border-box',
            tableLayout: 'fixed',
            fontFamily: 'Calibri, Helvetica, sans-serif'
          }}
        >
          <thead>
            <tr style={{ height: '43.2pt' }}>
              <th className="badge-gray" style={{ width: '45px', border: '1px solid var(--border-color)', verticalAlign: 'middle', textAlign: 'center' }}>Xóa</th>
              {['Team', 'Domain', 'Date', 'Type', 'Test Request By Team', 'Platform', 'Test Phase', 'Task Summary', 'JiraID', 'Est Hours', 'Actual Hours', 'Today Time', 'Progress', 'Status', 'TC Created', 'TC Executed', 'TC Reviewed', 'TC Error', 'Bug Logged', 'Bug Verified'].map(header => (
                <th
                  key={header}
                  style={{
                    border: '1px solid var(--border-color)',
                    padding: '4px',
                    verticalAlign: 'middle',
                    textAlign: 'center',
                    fontWeight: 'bold',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tasks.length === 0 && getSpacerRow(0)}
            {tasks.map((t, rowIndex) => {
              const border = '1px solid var(--border-color)';
              const tdBaseStyle = { border, verticalAlign: 'middle', padding: '4px', height: '31px' };

              return (
                <Fragment key={rowIndex}>
                  {rowIndex === 0 && getSpacerRow(0)}
                  <tr
                    className="preview-row"
                    onContextMenu={(e) => handleRowContextMenu(e, rowIndex)}
                  >
                    {/* Delete button column */}
                    <td style={{ ...tdBaseStyle, textAlign: 'center' }}>
                      <button className="table-delete-btn" onClick={() => onDeleteTask(rowIndex)} title="Xóa">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                      </button>
                    </td>

                    {/* Task Fields */}
                    {(['team', 'domain', 'date', 'type', 'test_request_team', 'platform', 'test_phase', 'task_summary', 'jira_id', 'est_hours', 'act_hours', 'today_hours', 'progress', 'status', 'tc_creation', 'tc_execution', 'tc_reviewed', 'tc_error', 'bug_logged', 'bug_verified'] as Array<keyof Task>).map(field => {
                      const style = {
                        ...tdBaseStyle,
                        ...getCellStyles(t, field),
                        textAlign: field === 'task_summary' ? 'left' : 'center'
                      };

                      return (
                        <td
                          key={field}
                          style={style as any}
                          className={`editable-cell ${field === 'task_summary' ? 'summary-td' : ''}`}
                          onDoubleClick={() => handleCellDoubleClick(rowIndex, field)}
                        >
                          {renderCellContent(t, rowIndex, field)}
                        </td>
                      );
                    })}
                  </tr>
                  {getSpacerRow(rowIndex + 1)}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Right-click Context Menu */}
      {contextMenu && (
        <div
          className="context-menu"
          ref={menuRef}
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <div className="context-menu-item" onClick={() => onDuplicateTask(contextMenu.index)}>Nhân bản dòng</div>
          <div
            className="context-menu-item"
            style={contextMenu.index === 0 ? { opacity: 0.3, pointerEvents: 'none' } : {}}
            onClick={() => onMoveTask(contextMenu.index, -1)}
          >
            Di chuyển lên
          </div>
          <div
            className="context-menu-item"
            style={contextMenu.index === tasks.length - 1 ? { opacity: 0.3, pointerEvents: 'none' } : {}}
            onClick={() => onMoveTask(contextMenu.index, 1)}
          >
            Di chuyển xuống
          </div>
          <div className="context-menu-divider"></div>
          <div className="context-menu-item context-menu-danger" onClick={() => onDeleteTask(contextMenu.index)}>
            Xóa dòng
          </div>
        </div>
      )}
    </div>
  );
}
