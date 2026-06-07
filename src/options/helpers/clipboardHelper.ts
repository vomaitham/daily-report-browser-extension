import type { Task } from '../../types';
import { generateTableHTML } from './htmlGenerator';

// Copy plain text using textarea + execCommand (reliable on file://)
export function copyTextFallback(text: string, label: string, showToast: (msg: string, type: 'success' | 'error') => void) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;top:0;left:0;width:200px;height:50px;opacity:0.01;z-index:-1;';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (e) {}
  document.body.removeChild(ta);
  if (ok) {
    showToast(label || 'Đã sao chép!', 'success');
  } else {
    navigator.clipboard.writeText(text)
      .then(() => showToast(label || 'Đã sao chép!', 'success'))
      .catch(() => showToast('Không thể sao chép. Thử mở bằng localhost.', 'error'));
  }
}

// Copy rich HTML using contenteditable (for email, preserves formatting)
export function richHTMLCopyFallback(htmlText: string, label: string | null, showToast: (msg: string, type: 'success' | 'error') => void) {
  const el = document.createElement('div');
  el.setAttribute('contenteditable', 'true');
  el.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;overflow:hidden;opacity:0.01;z-index:-1;';
  el.innerHTML = htmlText;
  document.body.appendChild(el);
  el.focus();

  const range = document.createRange();
  range.selectNodeContents(el);
  const sel = window.getSelection();
  if (sel) {
    sel.removeAllRanges();
    sel.addRange(range);
  }

  let success = false;
  try {
    success = document.execCommand('copy');
  } catch (e) {
    console.error('execCommand copy failed:', e);
  }

  if (sel) {
    sel.removeAllRanges();
  }
  document.body.removeChild(el);

  if (success) {
    showToast(label || 'Đã sao chép!', 'success');
  } else {
    showToast('Không thể sao chép HTML. Thử dùng localhost.', 'error');
  }
}

export function copyTableToClipboard(
  tasks: Task[],
  includeHeader: boolean = true,
  isExcel: boolean = false,
  showToast: (msg: string, type: 'success' | 'error') => void
) {
  const tableHtml = generateTableHTML(tasks, 'light', includeHeader, false, isExcel);

  const formatTSVField = (val: any) => {
    if (val === undefined || val === null) return '';
    const str = String(val);
    if (str.includes('\n') || str.includes('\r') || str.includes('\t') || str.includes('"')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  let plainText = '';
  if (isExcel) {
    if (includeHeader) {
      plainText += [
        'Team', 'Domain', 'Date', 'Type', 'Test Request By Team', 'Platform', 'Test Phase',
        'Task Summary', 'JiraID', 'Estimate Hours/Task', 'Total Actual Hours/Task',
        'Today Time Hours/Task', 'Progress', 'Status', 'Test Case Creation/Day',
        'Test Case Execution/Day', 'Test Case Reviewed/Day', 'Test Case Error Found/Day',
        'Bug Logged/Day', 'Bug Verified/Day'
      ].join('\t') + '\r\n';
    }
    tasks.forEach(t => {
      const jiraVal = t.jira_id
        ? `=HYPERLINK("https://za-jira.zalo.services/browse/${t.jira_id}", "${t.jira_id}")`
        : '';
      plainText += [
        formatTSVField(t.team),
        formatTSVField(t.domain),
        formatTSVField(t.date),
        formatTSVField(t.type),
        formatTSVField(t.test_request_team),
        formatTSVField(t.platform),
        formatTSVField(t.test_phase),
        formatTSVField(t.task_summary),
        formatTSVField(jiraVal),
        formatTSVField(t.est_hours),
        formatTSVField(t.act_hours),
        formatTSVField(t.today_hours),
        formatTSVField(t.progress),
        formatTSVField(t.status),
        formatTSVField(t.tc_creation),
        formatTSVField(t.tc_execution),
        formatTSVField(t.tc_reviewed),
        formatTSVField(t.tc_error),
        formatTSVField(t.bug_logged),
        formatTSVField(t.bug_verified)
      ].join('\t') + '\r\n';
    });
  } else {
    plainText = 'DAILY REPORT:\n\n';
    tasks.forEach((t, i) => {
      plainText += `${i + 1}. [${t.platform}] ${t.task_summary.split('\n')[0]} - ${t.status} (${t.progress})\n`;
    });
  }

  const label = isExcel
    ? `✅ Đã sao chép cho Excel ${includeHeader ? 'Local' : 'Web'}! (Ctrl+V vào Excel)`
    : '✅ Đã sao chép bảng có màu cho Email!';

  const formattedHtml = `<html>
<head>
<meta charset="utf-8">
<style>
  tr { vertical-align: middle !important; }
  td { vertical-align: middle !important; }
</style>
</head>
<body>
<!--StartFragment-->
${tableHtml}
<!--EndFragment-->
</body>
</html>`;

  if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
    try {
      const htmlBlob = new Blob([formattedHtml], { type: 'text/html' });
      const textBlob = new Blob([plainText], { type: 'text/plain' });
      navigator.clipboard.write([
        new ClipboardItem({
          'text/html': htmlBlob,
          'text/plain': textBlob
        })
      ]).then(() => showToast(label, 'success'))
        .catch(() => {
          if (isExcel) {
            copyTextFallback(plainText, label, showToast);
          } else {
            richHTMLCopyFallback(tableHtml, label, showToast);
          }
        });
      return;
    } catch (e) {}
  }

  if (isExcel) {
    copyTextFallback(plainText, label, showToast);
  } else {
    richHTMLCopyFallback(tableHtml, label, showToast);
  }
}
export { generateTableHTML };
