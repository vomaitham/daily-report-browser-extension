import { useState, useEffect } from 'react';
import type { Task } from '../../types';
import { generateEmailHTML } from '../helpers/htmlGenerator';


interface OutlookComposerProps {
  tasks: Task[];
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  syncToExtension: (details: {
    fromEmail: string;
    toEmails: string;
    ccEmails: string;
    subject: string;
    salutation: string;
    bodyIntro: string;
    signoffGreeting: string;
    signoffName: string;
  }) => void;
}

export default function OutlookComposer({ tasks, showToast: _showToast, syncToExtension }: OutlookComposerProps) {
  const [domain, setDomain] = useState('ThamVM');
  const [subject, setSubject] = useState('');
  
  const [salutation, setSalutation] = useState('Hello Mr.Huu,');
  const [bodyIntro, setBodyIntro] = useState('Here is my daily report, detail below:');
  const [signoffGreeting, setSignoffGreeting] = useState('Regards,');
  const [signoffName, setSignoffName] = useState('Thắm');



  // Sync composer subject & defaults based on domain & date of first task
  useEffect(() => {
    let activeDomain = 'ThamVM';
    let activeDate = new Date().toLocaleDateString('vi-VN');
    if (tasks.length > 0) {
      activeDomain = tasks[0].domain || 'ThamVM';
      activeDate = tasks[0].date || activeDate;
    }
    setDomain(activeDomain);
    setSubject(`[zVideo][DailyReport] ${activeDomain} - ${activeDate}`);
    
    // Automatically set sign-off name based on domain
    if (activeDomain.toLowerCase().includes('tham')) {
      setSignoffName('Thắm');
    } else if (activeDomain.toLowerCase().includes('huu')) {
      setSignoffName('Hữu');
    } else {
      setSignoffName(activeDomain);
    }
  }, [tasks]);

  // Sync to extension storage whenever metadata changes
  useEffect(() => {
    syncToExtension({
      fromEmail: getSenderName(),
      toEmails: '',
      ccEmails: '',
      subject,
      salutation,
      bodyIntro,
      signoffGreeting,
      signoffName
    });
  }, [subject, salutation, bodyIntro, signoffGreeting, signoffName, syncToExtension]);

  // Listen for GET_DATA message from extension popup
  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) return;

    const listener = (message: any, _sender: any, sendResponse: (response?: any) => void) => {
      if (message.type === 'GET_DATA') {
        try {
          const fromEmail = getSenderName();
          const toEmails = '';
          const ccEmails = '';
          const bodyHtml = generateEmailHTML(tasks, salutation, bodyIntro, signoffGreeting, signoffName);
          sendResponse({
            ok: true,
            tasks,
            fromEmail,
            toEmails,
            ccEmails,
            subject,
            salutation,
            bodyIntro,
            signoffGreeting,
            signoffName,
            bodyHtml,
            updatedAt: new Date().toISOString(),
          });
        } catch (e: any) {
          sendResponse({ ok: false, error: e.message });
        }
        return true; // Keep channel open for async response
      }
    };

    chrome.runtime.onMessage.addListener(listener);
    return () => {
      chrome.runtime.onMessage.removeListener(listener);
    };
  }, [tasks, salutation, bodyIntro, signoffGreeting, signoffName, subject]);

  const getSenderName = () => {
    if (domain.toLowerCase().includes('tham')) return 'Thắm. Võ Mai <thamvm@zalo.services>';
    if (domain.toLowerCase().includes('huu')) return 'Hữu. Lương Trọng <huult@zalo.services>';
    return `${domain} <${domain.toLowerCase()}@zalo.services>`;
  };



  return (
    <div className="panel outlook-composer-panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
            </svg>
            Soạn thảo Gửi Mail - Outlook
          </h2>
          <p className="panel-subtitle">Mô phỏng giao diện gửi thư Outlook với nội dung được đồng bộ tự động</p>
        </div>
      </div>

      <div className="outlook-window">
        {/* Subject */}
        <div className="outlook-subject-row">
          <span className="outlook-subject-prefix">Subject</span>
          <input
            type="text"
            className="outlook-subject-input"
            value={subject}
            onChange={e => setSubject(e.target.value)}
          />
        </div>



        {/* Contenteditable Body Simulation */}
        <div className="outlook-body-area">
          <div className="outlook-body-content">
            <div
              className="outlook-paragraph"
              contentEditable
              suppressContentEditableWarning
              onBlur={e => setSalutation(e.currentTarget.textContent || '')}
            >
              {salutation}
            </div>
            <div
              className="outlook-paragraph"
              contentEditable
              suppressContentEditableWarning
              onBlur={e => setBodyIntro(e.currentTarget.textContent || '')}
            >
              {bodyIntro}
            </div>

            {/* Embedded Table Preview Wrapper */}
            <div
              className="outlook-table-wrapper"
              dangerouslySetInnerHTML={{
                __html: generateEmailHTML(tasks, '', '', '', '').replace(/<div.*?>|<\/div>/g, '')
              }}
            />

            <div
              className="outlook-paragraph margin-top"
              contentEditable
              suppressContentEditableWarning
              onBlur={e => setSignoffGreeting(e.currentTarget.textContent || '')}
            >
              {signoffGreeting}
            </div>
            <div
              className="outlook-paragraph"
              style={{ fontWeight: 600 }}
              contentEditable
              suppressContentEditableWarning
              onBlur={e => setSignoffName(e.currentTarget.textContent || '')}
            >
              {signoffName}
            </div>
          </div>
        </div>


      </div>


    </div>
  );
}
