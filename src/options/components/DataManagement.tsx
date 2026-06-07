import { useState, useEffect } from 'react';
import type { Task } from '../../types';

interface DataManagementProps {
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onSwitchTab: (tabId: 'editor' | 'data') => void;
}

function getTodayFormatted(): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const d = new Date();
  const day = d.getDate();
  const month = months[d.getMonth()];
  const year = String(d.getFullYear()).substring(2);
  return `${day}-${month}-${year}`;
}

export default function DataManagement({ tasks, setTasks, showToast, onSwitchTab }: DataManagementProps) {
  const [htmlInput, setHtmlInput] = useState('');
  const [jsonOutput, setJsonOutput] = useState('');

  // Update JSON text area whenever tasks change
  useEffect(() => {
    setJsonOutput(JSON.stringify(tasks, null, 2));
  }, [tasks]);

  const copyJSON = () => {
    navigator.clipboard.writeText(jsonOutput).then(() => {
      showToast('Đã sao chép JSON vào clipboard!', 'success');
    });
  };

  const importJSONPrompt = () => {
    const dataStr = prompt('Dán chuỗi JSON đã sao lưu vào đây:');
    if (!dataStr) return;

    try {
      const parsed = JSON.parse(dataStr);
      if (Array.isArray(parsed)) {
        setTasks(parsed);
        localStorage.setItem('daily_report_tasks', JSON.stringify(parsed));
        showToast('Đã nhập cấu hình JSON thành công', 'success');
      } else {
        showToast('Định dạng JSON không hợp lệ (Phải là một mảng tasks)', 'error');
      }
    } catch (e) {
      showToast('Lỗi giải mã chuỗi JSON!', 'error');
    }
  };

  const importFromHTML = () => {
    const trimmedInput = htmlInput.trim();
    if (!trimmedInput) {
      showToast('Vui lòng dán mã HTML của bảng trước!', 'error');
      return;
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmedInput, 'text/html');
    const table = doc.querySelector('table');

    if (!table) {
      showToast('Không tìm thấy thẻ <table> trong nội dung dán vào!', 'error');
      return;
    }

    const rows = table.querySelectorAll('tr');
    const importedTasks: Task[] = [];
    let startIndex = 0;

    // Detect header row to skip it
    for (let i = 0; i < rows.length; i++) {
      const headerText = rows[i].textContent?.toLowerCase() || '';
      if (headerText.includes('team') && headerText.includes('domain') && headerText.includes('task summary')) {
        startIndex = i + 1;
        break;
      }
    }

    for (let i = startIndex; i < rows.length; i++) {
      const cells = rows[i].querySelectorAll('td, th');
      if (cells.length < 14) continue; // Must have at least 14 columns of basic data

      const textOf = (cell: Element | undefined) => {
        if (!cell) return '';
        return (cell.textContent || '').trim().replace(/\u00a0/g, ' ');
      };

      // Summary parser: restore newlines and clean up tags
      const summaryCell = cells[7];
      let summaryText = '';
      if (summaryCell) {
        let tempHtml = summaryCell.innerHTML;
        tempHtml = tempHtml.replace(/<br\s*\/?>/gi, '\n');
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = tempHtml;
        summaryText = (tempDiv.textContent || '').trim();
        summaryText = summaryText
          .split('\n')
          .map(line => line.replace(/\u00a0/g, ' ').trim())
          .filter(Boolean)
          .join('\n');
      }

      let jiraId = textOf(cells[8]);
      jiraId = jiraId.replace(/[\[\]\s]/g, '');

      const taskObj: Task = {
        team: textOf(cells[0]) || 'ZVIDEO',
        domain: textOf(cells[1]) || 'ThamVM',
        date: textOf(cells[2]) || getTodayFormatted(),
        type: textOf(cells[3]) || 'Testing',
        test_request_team: textOf(cells[4]) || 'ZVIDEO',
        platform: textOf(cells[5]) || 'iOS',
        test_phase: textOf(cells[6]) || 'Alpha',
        task_summary: summaryText,
        jira_id: jiraId,
        est_hours: parseFloat(textOf(cells[9])) || 0,
        act_hours: parseFloat(textOf(cells[10])) || 0,
        today_hours: parseFloat(textOf(cells[11])) || 0,
        progress: textOf(cells[12]) || '100%',
        status: textOf(cells[13]) || 'Done',
        tc_creation: parseInt(textOf(cells[14]), 10) || 0,
        tc_execution: parseInt(textOf(cells[15]), 10) || 0,
        tc_reviewed: parseInt(textOf(cells[16]), 10) || 0,
        tc_error: parseInt(textOf(cells[17]), 10) || 0,
        bug_logged: parseInt(textOf(cells[18]), 10) || 0,
        bug_verified: parseInt(textOf(cells[19]), 10) || 0,
      };

      importedTasks.push(taskObj);
    }

    if (importedTasks.length === 0) {
      showToast('Không tìm thấy dòng dữ liệu hợp lệ để nhập!', 'error');
      return;
    }

    if (confirm(`Tìm thấy ${importedTasks.length} dòng báo cáo. Bạn có muốn nhập đè vào danh sách hiện tại không?`)) {
      setTasks(importedTasks);
      localStorage.setItem('daily_report_tasks', JSON.stringify(importedTasks));
      setHtmlInput('');
      showToast(`Đã nhập thành công ${importedTasks.length} công việc!`, 'success');
      onSwitchTab('editor');
    }
  };

  return (
    <div className="import-export-grid">
      {/* Importer */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Nhập từ Email Outlook (HTML)</h2>
            <p className="panel-subtitle">Sao chép bảng báo cáo từ email cũ của bạn rồi dán vào đây để tiếp tục chỉnh sửa</p>
          </div>
        </div>
        <div className="form-group" style={{ height: '100%' }}>
          <textarea
            className="code-area"
            value={htmlInput}
            onChange={e => setHtmlInput(e.target.value)}
            placeholder="Dán mã HTML bảng vào đây... (Hoặc copy trực tiếp từ nguồn email)"
          ></textarea>
          <button onClick={importFromHTML} className="btn btn-primary" style={{ marginTop: '12px', width: '100%' }}>
            Nhập dữ liệu từ HTML
          </button>
        </div>
      </div>

      {/* JSON Backup */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Sao lưu JSON Cấu hình</h2>
            <p className="panel-subtitle">Xuất hoặc nhập cấu hình thô bằng định dạng JSON</p>
          </div>
        </div>
        <div className="form-group" style={{ height: '100%' }}>
          <textarea
            className="code-area"
            value={jsonOutput}
            readOnly
            onClick={e => (e.target as HTMLTextAreaElement).select()}
            placeholder="JSON config will appear here..."
          ></textarea>
          <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
            <button onClick={copyJSON} className="btn btn-secondary" style={{ flex: 1 }}>
              Sao chép JSON
            </button>
            <button onClick={importJSONPrompt} className="btn btn-secondary" style={{ flex: 1 }}>
              Nhập JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
