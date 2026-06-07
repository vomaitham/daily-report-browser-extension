// Core types for Daily Report Mailer

export interface Task {
  team: string;
  domain: string;
  date: string;
  type: string;
  test_request_team: string;
  platform: string;
  test_phase: string;
  task_summary: string;
  jira_id: string;
  est_hours: number;
  act_hours: number;
  today_hours: number;
  progress: string;
  status: string;
  tc_creation: number;
  tc_execution: number;
  tc_reviewed: number;
  tc_error: number;
  bug_logged: number;
  bug_verified: number;
}

export interface ComposeData {
  subject: string;
  fromEmail: string;
  toEmails: string;
  ccEmails: string;
  bodyHtml: string;
  timestamp: number;
}

export type FileSyncState = 'disconnected' | 'connected' | 'saved' | 'needs-reconnect' | 'error';
