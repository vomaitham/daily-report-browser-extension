import { useState, useEffect, useRef } from 'react';
import type { ComposeData } from '../types';

export default function App() {
  const [emailData, setEmailData] = useState<any>(null);
  const [status, setStatus] = useState<{ state: 'green' | 'yellow' | 'red'; text: string }>({
    state: 'yellow',
    text: 'Chưa có dữ liệu — nhấn <b>Lấy dữ liệu</b>',
  });
  const [fromEmail, setFromEmail] = useState('');
  const [toEmails, setToEmails] = useState('');
  const [ccEmails, setCcEmails] = useState('');
  const [subject, setSubject] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [sendingMail, setSendingMail] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);

  const toastTimerRef = useRef<any>(null);
  const TOOL_URL = typeof chrome !== 'undefined' && chrome.runtime ? chrome.runtime.getURL('index.html') : '';

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'info', ms = 2800) => {
    setToast({ msg, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, ms);
  };

  useEffect(() => {
    init();
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const updateUI = (data: any) => {
    setEmailData(data);
    
    if (!data || !data.tasks) {
      setStatus({
        state: 'yellow',
        text: 'Chưa có dữ liệu — nhấn <b>Lấy dữ liệu</b>',
      });
      setFromEmail('');
      setToEmails('');
      setCcEmails('');
      setSubject('');
      return;
    }

    const count = data.tasks.length;
    const updatedTime = data.updatedAt
      ? new Date(data.updatedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      : '';

    setStatus({
      state: 'green',
      text: `✅ Đã đồng bộ — <b>${count}</b> task${count !== 1 ? 's' : ''}${updatedTime ? ` · ${updatedTime}` : ''}`,
    });

    setFromEmail(data.fromEmail || '');
    setToEmails(data.toEmails || '');
    setCcEmails(data.ccEmails || '');
    setSubject(data.subject || '');
  };

  const init = async () => {
    if (typeof chrome === 'undefined' || !chrome.storage) {
      setStatus({
        state: 'red',
        text: 'Môi trường không hỗ trợ chrome.storage',
      });
      return;
    }

    try {
      const stored = await chrome.storage.local.get('emailData') as { emailData?: any };
      if (stored.emailData?.ok) {
        updateUI(stored.emailData);
        const t = stored.emailData.updatedAt
          ? new Date(stored.emailData.updatedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
          : '';
        setStatus({
          state: 'green',
          text: `✅ Đã đồng bộ${t ? ` lúc ${t}` : ''} — nhấn <b>Lấy dữ liệu</b> để cập nhật`,
        });
      } else {
        setStatus({
          state: 'yellow',
          text: 'Nhấn <b>Mở Tool</b> để mở công cụ, rồi <b>Lấy dữ liệu</b>',
        });
      }
    } catch (e: any) {
      setStatus({ state: 'red', text: 'Lỗi đọc storage: ' + e.message });
    }
  };

  const loadData = async () => {
    if (typeof chrome === 'undefined' || !chrome.tabs) {
      showToast('API Chrome không khả dụng', 'error');
      return;
    }

    setLoadingData(true);
    try {
      // 1. Check if the Tool Page tab is open first to fetch fresh data
      const tabs = await chrome.tabs.query({ url: TOOL_URL });
      if (tabs.length > 0 && tabs[0].id !== undefined) {
        const result = await new Promise<any>((resolve) => {
          chrome.tabs.sendMessage(tabs[0].id!, { type: 'GET_DATA' }, (res) => {
            if (chrome.runtime.lastError) {
              console.warn('[DailyReportMailer] sendMessage error:', chrome.runtime.lastError.message);
              resolve({ ok: false, error: chrome.runtime.lastError.message });
            } else {
              resolve(res);
            }
          });
        });

        if (result && result.ok) {
          // Preserve current input values from the popup state
          result.fromEmail = fromEmail.trim() || result.fromEmail || '';
          result.toEmails = toEmails.trim() || result.toEmails || '';
          result.ccEmails = ccEmails.trim() || result.ccEmails || '';

          await chrome.storage.local.set({ emailData: result });
          updateUI(result);
          showToast(`✅ Đã làm mới ${result.tasks.length} tasks từ Tool Page!`, 'success');
          return;
        } else if (result?.error) {
          console.warn('[DailyReportMailer] message retrieval error:', result.error);
        }
      }

      // 2. Fallback: If no tab is open or executeScript failed, load from storage
      const stored = await chrome.storage.local.get('emailData') as { emailData?: any };
      if (stored.emailData?.ok && stored.emailData.tasks?.length >= 0) {
        updateUI(stored.emailData);
        showToast(`✅ Đã đồng bộ từ bộ nhớ tạm — ${stored.emailData.tasks.length} tasks`, 'success');
        return;
      }

      // 3. If no tab is open and no cache exists
      showToast('⚠️ Mở Tool trước rồi thử lại!', 'error');
      setStatus({
        state: 'red',
        text: 'Không tìm thấy Tool Page — nhấn <b>Mở Tool</b>',
      });
    } catch (err: any) {
      console.error('loadData error:', err);
      showToast('❌ ' + err.message, 'error');
    } finally {
      setLoadingData(false);
    }
  };

  const openOutlookAndCompose = async () => {
    if (!emailData?.bodyHtml) {
      showToast('⚠️ Chưa có dữ liệu — nhấn Lấy dữ liệu trước!', 'error');
      return;
    }

    setSendingMail(true);
    try {
      const toParam = encodeURIComponent(toEmails.replace(/;/g, ','));
      const ccParam = encodeURIComponent(ccEmails.replace(/;/g, ','));
      const subParam = encodeURIComponent(subject);

      const composeUrl = `https://outlook.office.com/mail/deeplink/compose?to=${toParam}&cc=${ccParam}&subject=${subParam}`;

      // Save compose data for content script to pick up
      const pendingCompose: ComposeData = {
        subject,
        fromEmail,
        toEmails,
        ccEmails,
        bodyHtml: emailData.bodyHtml,
        timestamp: Date.now(),
      };
      await chrome.storage.local.set({ pendingCompose });

      // Tell background to open tab
      await chrome.runtime.sendMessage({ type: 'OPEN_COMPOSE', url: composeUrl });

      showToast('🚀 Đang mở Outlook Web...', 'success');
      setTimeout(() => {
        window.close();
      }, 500);
    } catch (err: any) {
      console.error('openOutlookAndCompose error:', err);
      showToast('❌ ' + err.message, 'error');
      setSendingMail(false);
    }
  };

  const downloadEml = () => {
    if (!emailData?.bodyHtml) {
      showToast('⚠️ Chưa có dữ liệu!', 'error');
      return;
    }

    const fileSubject = subject.trim() || 'Daily_Report';
    const fromFmt = fromEmail.trim();
    const toFmt = toEmails.trim().replace(/;/g, ', ');
    const ccFmt = ccEmails.trim().replace(/;/g, ', ');

    const emlContent = `X-Unsent: 1
${fromFmt ? `From: ${fromFmt}\n` : ''}To: ${toFmt}
Cc: ${ccFmt}
Subject: ${fileSubject}
MIME-Version: 1.0
Content-Type: text/html; charset=utf-8

<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body>
${emailData.bodyHtml}
</body></html>`;

    const blob = new Blob([emlContent], { type: 'message/rfc822' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileSubject}.eml`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('⬇️ Đã tải file EML!', 'success');
  };

  const openToolPage = async () => {
    if (typeof chrome === 'undefined' || !chrome.tabs) return;

    const tabs = await chrome.tabs.query({ url: TOOL_URL });
    if (tabs.length > 0 && tabs[0].id !== undefined) {
      await chrome.tabs.update(tabs[0].id, { active: true });
      if (tabs[0].windowId) {
        await chrome.windows.update(tabs[0].windowId, { focused: true });
      }
    } else {
      await chrome.tabs.create({ url: TOOL_URL });
    }
    window.close();
  };

  const saveEditedFields = async () => {
    if (emailData && typeof chrome !== 'undefined' && chrome.storage) {
      const updated = {
        ...emailData,
        fromEmail: fromEmail.trim(),
        toEmails: toEmails.trim(),
        ccEmails: ccEmails.trim(),
        subject: subject.trim(),
      };
      setEmailData(updated);
      await chrome.storage.local.set({ emailData: updated });
    }
  };

  const handleBlur = () => {
    saveEditedFields();
  };

  const hasRecipient = toEmails.trim().length > 0;

  return (
    <>
      {/* Header */}
      <div className="header">
        <div className="header-icon">📧</div>
        <div>
          <div className="header-title">Daily Report Mailer</div>
          <div className="header-sub">
            QC Manager — {new Date().toLocaleDateString('vi-VN')}
          </div>
        </div>
        <a className="header-link" onClick={openToolPage}>🗂️ Mở Tool</a>
      </div>

      {/* Status bar */}
      <div className="status-bar">
        <div className={`status-dot ${status.state}`}></div>
        <div
          className="status-text"
          dangerouslySetInnerHTML={{ __html: status.text }}
        ></div>
      </div>

      {/* Body */}
      <div className="body">
        {/* Task count */}
        <div className="info-row">
          <div className="info-label">📋 Tasks hôm nay</div>
          {emailData?.tasks ? (
            <div className="info-value">
              <span className="task-count-badge">📋 {emailData.tasks.length} tasks</span>
            </div>
          ) : (
            <div className="info-value empty">Chưa có dữ liệu — nhấn "Lấy dữ liệu"</div>
          )}
        </div>

        {/* From / To / CC */}
        <div className="info-row">
          <div className="info-label">👤 Gửi Từ (From)</div>
          <input
            type="text"
            className="popup-input"
            value={fromEmail}
            onChange={(e) => setFromEmail(e.target.value)}
            onBlur={handleBlur}
            placeholder="Nhập người gửi (From)..."
            style={{ marginTop: '4px', marginBottom: '8px' }}
          />

          <div className="info-label">👤 Gửi Tới (To)</div>
          <input
            type="text"
            className="popup-input"
            value={toEmails}
            onChange={(e) => setToEmails(e.target.value)}
            onBlur={handleBlur}
            placeholder="Nhập người nhận (To)..."
            style={{ marginTop: '4px', marginBottom: '8px' }}
          />

          <div className="info-label" style={{ marginTop: '2px' }}>👥 CC</div>
          <input
            type="text"
            className="popup-input"
            value={ccEmails}
            onChange={(e) => setCcEmails(e.target.value)}
            onBlur={handleBlur}
            placeholder="Nhập người nhận CC..."
            style={{ marginTop: '4px' }}
          />
        </div>

        {/* Subject */}
        <div className="subject-row">
          <div className="info-label">📌 Tiêu đề (Subject)</div>
          <input
            type="text"
            className="subject-input"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            onBlur={handleBlur}
            placeholder="Subject sẽ tự điền khi lấy dữ liệu..."
          />
        </div>

        {/* Buttons */}
        <div className="btn-group">
          <button
            className="btn btn-load"
            onClick={loadData}
            disabled={loadingData}
          >
            {loadingData ? (
              <>
                <div className="spinner"></div> Đang lấy dữ liệu...
              </>
            ) : (
              '🔄 Lấy dữ liệu từ Tool Page'
            )}
          </button>
          <button
            className="btn btn-primary"
            onClick={openOutlookAndCompose}
            disabled={sendingMail || !hasRecipient || !emailData?.bodyHtml}
          >
            {sendingMail ? (
              <>
                <div className="spinner"></div>
                <span>Đang mở Outlook...</span>
              </>
            ) : (
              <>
                <span>📧</span>
                <span>Mở Outlook & Gửi Mail</span>
              </>
            )}
          </button>
          <button
            className="btn btn-secondary"
            onClick={downloadEml}
            disabled={!emailData?.bodyHtml}
          >
            ⬇️ Tải file EML
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="footer">
        <span>Daily Report Mailer v1.0</span>
        <span><a onClick={() => window.location.reload()}>↺ Reload</a></span>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`toast show ${toast.type}`}>
          {toast.msg}
        </div>
      )}
    </>
  );
}
