import { useState, useEffect } from 'react';
import type { Task } from '../../types';

interface TaskFormProps {
  tasks: Task[];
  editIndex: number;
  onSave: (task: Task, index: number) => void;
  onCancel: () => void;
  onLoadSample: () => void;
  onClearAll: () => void;
}

function getTodayFormatted(): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const d = new Date();
  const day = d.getDate();
  const month = months[d.getMonth()];
  const year = String(d.getFullYear()).substring(2);
  return `${day}-${month}-${year}`;
}

export default function TaskForm({ tasks, editIndex, onSave, onCancel, onLoadSample, onClearAll }: TaskFormProps) {
  const [team, setTeam] = useState('ZVIDEO');
  const [domain, setDomain] = useState('ThamVM');
  const [date, setDate] = useState('');
  const [requestTeam, setRequestTeam] = useState('ZVIDEO');
  const [jiraId, setJiraId] = useState('');
  
  const [type, setType] = useState('Testing');
  const [platform, setPlatform] = useState('Android');
  const [phase, setPhase] = useState('Alpha');
  const [progress, setProgress] = useState('50%');
  const [status, setStatus] = useState('In-Progress');
  
  const [summary, setSummary] = useState('');
  const [estHours, setEstHours] = useState(0);
  const [actHours, setActHours] = useState(0);
  const [todayHours, setTodayHours] = useState(0);
  
  const [tcCreation, setTcCreation] = useState(0);
  const [tcExecution, setTcExecution] = useState(0);
  const [tcReviewed, setTcReviewed] = useState(0);
  const [tcError, setTcError] = useState(0);
  const [bugLogged, setBugLogged] = useState(0);
  const [bugVerified, setBugVerified] = useState(0);

  // Set default values
  useEffect(() => {
    setDate(getTodayFormatted());
  }, []);

  // Update form values if editIndex changes
  useEffect(() => {
    if (editIndex !== -1 && tasks[editIndex]) {
      const t = tasks[editIndex];
      setTeam(t.team);
      setDomain(t.domain);
      setDate(t.date);
      setRequestTeam(t.test_request_team);
      setJiraId(t.jira_id);
      setType(t.type);
      setPlatform(t.platform);
      setPhase(t.test_phase);
      setSummary(t.task_summary);
      setEstHours(t.est_hours);
      setActHours(t.act_hours);
      setTodayHours(t.today_hours);
      setProgress(t.progress);
      setStatus(t.status);
      setTcCreation(t.tc_creation);
      setTcExecution(t.tc_execution);
      setTcReviewed(t.tc_reviewed);
      setTcError(t.tc_error);
      setBugLogged(t.bug_logged);
      setBugVerified(t.bug_verified);
    }
  }, [editIndex, tasks]);

  // Autofill presets depending on Type selection
  const handleTypeChange = (newType: string) => {
    setType(newType);
    const nonTestTypes = ['Report & Plan', 'Team Relax', 'Day-off', 'In-Training', 'Meeting', 'Analyze Documents', 'Create Documents', 'Special Task'];
    
    if (nonTestTypes.includes(newType)) {
      setPlatform('Non Test');
      setPhase('None');
      setRequestTeam('ZVIDEO');
      setProgress('100%');
      setStatus('Done');
    } else if (newType === 'Testing') {
      setPlatform('Android');
      setPhase('Alpha');
      setProgress('50%');
      setStatus('In-Progress');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Sanitize Jira ID
    let sanitizedJira = jiraId.trim().toUpperCase();
    if (sanitizedJira) {
      sanitizedJira = sanitizedJira.replace(/[\[\]]/g, '');
      if (/^\d+$/.test(sanitizedJira)) {
        sanitizedJira = 'ZVID-' + sanitizedJira;
      }
    }

    const taskData: Task = {
      team: team.trim(),
      domain: domain.trim(),
      date: date.trim(),
      type,
      test_request_team: requestTeam.trim(),
      platform,
      test_phase: phase,
      task_summary: summary,
      jira_id: sanitizedJira,
      est_hours: Number(estHours) || 0,
      act_hours: Number(actHours) || 0,
      today_hours: Number(todayHours) || 0,
      progress,
      status,
      tc_creation: Number(tcCreation) || 0,
      tc_execution: Number(tcExecution) || 0,
      tc_reviewed: Number(tcReviewed) || 0,
      tc_error: Number(tcError) || 0,
      bug_logged: Number(bugLogged) || 0,
      bug_verified: Number(bugVerified) || 0,
    };

    onSave(taskData, editIndex);

    // Reset details except defaults
    setJiraId('');
    setSummary('');
    setEstHours(0);
    setActHours(0);
    setTodayHours(0);
    setTcCreation(0);
    setTcExecution(0);
    setTcReviewed(0);
    setTcError(0);
    setBugLogged(0);
    setBugVerified(0);
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title" id="form-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {editIndex === -1 ? (
              <>
                <circle cx="12" cy="12" r="10" />
                <line x1="12" x2="12" y1="8" y2="16" />
                <line x1="8" x2="16" y1="12" y2="12" />
              </>
            ) : (
              <>
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </>
            )}
          </svg>
          {editIndex === -1 ? 'Thêm công việc mới' : `Sửa công việc #${editIndex + 1}`}
        </h2>
        <div className="task-actions-top" style={{ display: 'flex', gap: '8px' }}>
          <button type="button" onClick={onLoadSample} className="btn btn-secondary">
            Dữ liệu mẫu
          </button>
          <button type="button" onClick={onClearAll} className="btn btn-danger">
            Xóa hết
          </button>
        </div>
      </div>

      <form id="task-form" onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Group 1: General Meta Info */}
          <div className="form-row form-row-meta">
            <div className="form-group">
              <label htmlFor="task-team">Team</label>
              <input type="text" id="task-team" value={team} onChange={e => setTeam(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="task-domain">Domain</label>
              <input type="text" id="task-domain" value={domain} onChange={e => setDomain(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="task-date">Date</label>
              <input type="text" id="task-date" value={date} onChange={e => setDate(e.target.value)} placeholder="4-Jun-26" required />
            </div>
            <div className="form-group">
              <label htmlFor="task-request-team">Test Request By Team</label>
              <input type="text" id="task-request-team" value={requestTeam} onChange={e => setRequestTeam(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="task-jira-id">Jira ID</label>
              <input type="text" id="task-jira-id" value={jiraId} onChange={e => setJiraId(e.target.value)} placeholder="ZVID-1129" />
            </div>
          </div>

          {/* Group 2: Dropdowns */}
          <div className="form-row form-row-selectors">
            <div className="form-group">
              <label htmlFor="task-type">Type</label>
              <select id="task-type" value={type} onChange={e => handleTypeChange(e.target.value)}>
                <option value="Testing">Testing</option>
                <option value="Report & Plan">Report & Plan</option>
                <option value="Team Relax">Team Relax</option>
                <option value="Day-off">Day-off</option>
                <option value="In-Training">In-Training</option>
                <option value="Meeting">Meeting</option>
                <option value="Analyze Documents">Analyze Documents</option>
                <option value="Create Documents">Create Documents</option>
                <option value="Special Task">Special Task</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="task-platform">Platform</label>
              <select id="task-platform" value={platform} onChange={e => setPlatform(e.target.value)}>
                <option value="Android">Android</option>
                <option value="iOS">iOS</option>
                <option value="Web">Web</option>
                <option value="PC">PC</option>
                <option value="Mobile">Mobile</option>
                <option value="PC/Web">PC/Web</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Non Test">Non Test</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="task-phase">Test Phase</label>
              <select id="task-phase" value={phase} onChange={e => setPhase(e.target.value)}>
                <option value="Alpha">Alpha</option>
                <option value="Beta">Beta</option>
                <option value="Staging">Staging</option>
                <option value="Production">Production</option>
                <option value="None">None</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="task-progress">Progress</label>
              <select id="task-progress" value={progress} onChange={e => setProgress(e.target.value)}>
                <option value="100%">100%</option>
                <option value="90%">90%</option>
                <option value="80%">80%</option>
                <option value="70%">70%</option>
                <option value="60%">60%</option>
                <option value="50%">50%</option>
                <option value="&lt;50%">&lt;50%</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="task-status">Status</label>
              <select id="task-status" value={status} onChange={e => setStatus(e.target.value)}>
                <option value="Done">Done</option>
                <option value="In-Progress">In-Progress</option>
                <option value="Passed">Passed</option>
                <option value="Failed">Failed</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          {/* Group 3: Details */}
          <div className="form-group">
            <label htmlFor="task-summary">Task Summary (Dòng 1 in đậm, dòng sau tự động thêm dấu gạch đầu dòng)</label>
            <textarea
              id="task-summary"
              value={summary}
              onChange={e => setSummary(e.target.value)}
              placeholder="Tên chức năng / Task&#10;- Việc 1&#10;- Việc 2"
              required
            ></textarea>
          </div>

          {/* Group 4: Metrics */}
          <div className="form-row form-row-metrics">
            <div className="form-group">
              <label htmlFor="task-est-hours">Est Hours</label>
              <input type="number" id="task-est-hours" step="0.1" min="0" value={estHours} onChange={e => setEstHours(Number(e.target.value) || 0)} />
            </div>
            <div className="form-group">
              <label htmlFor="task-act-hours">Total Actual</label>
              <input type="number" id="task-act-hours" step="0.1" min="0" value={actHours} onChange={e => setActHours(Number(e.target.value) || 0)} />
            </div>
            <div className="form-group">
              <label htmlFor="task-today-hours">Today Time</label>
              <input type="number" id="task-today-hours" step="0.1" min="0" value={todayHours} onChange={e => setTodayHours(Number(e.target.value) || 0)} />
            </div>
            <div className="form-group">
              <label htmlFor="task-tc-creation">TC Created</label>
              <input type="number" id="task-tc-creation" min="0" value={tcCreation} onChange={e => setTcCreation(Number(e.target.value) || 0)} />
            </div>
            <div className="form-group">
              <label htmlFor="task-tc-execution">TC Executed</label>
              <input type="number" id="task-tc-execution" min="0" value={tcExecution} onChange={e => setTcExecution(Number(e.target.value) || 0)} />
            </div>
            <div className="form-group">
              <label htmlFor="task-tc-reviewed">TC Reviewed</label>
              <input type="number" id="task-tc-reviewed" min="0" value={tcReviewed} onChange={e => setTcReviewed(Number(e.target.value) || 0)} />
            </div>
            <div className="form-group">
              <label htmlFor="task-tc-error">TC Error</label>
              <input type="number" id="task-tc-error" min="0" value={tcError} onChange={e => setTcError(Number(e.target.value) || 0)} />
            </div>
            <div className="form-group">
              <label htmlFor="task-bug-logged">Bug Logged</label>
              <input type="number" id="task-bug-logged" min="0" value={bugLogged} onChange={e => setBugLogged(Number(e.target.value) || 0)} />
            </div>
            <div className="form-group">
              <label htmlFor="task-bug-verified">Bug Verified</label>
              <input type="number" id="task-bug-verified" min="0" value={bugVerified} onChange={e => setBugVerified(Number(e.target.value) || 0)} />
            </div>
          </div>

          {/* Actions */}
          <div className="form-actions-row">
            <button type="submit" className="btn btn-primary" id="save-btn">
              {editIndex === -1 ? 'Lưu công việc' : 'Cập nhật công việc'}
            </button>
            {editIndex !== -1 && (
              <button type="button" onClick={onCancel} className="btn btn-secondary" id="cancel-edit-btn">
                Hủy
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
