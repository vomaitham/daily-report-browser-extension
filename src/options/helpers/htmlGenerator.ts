import type { Task } from '../../types';

export function formatSummaryToHTML(text: string, theme: string = 'dark', isExcel: boolean = false): string {
    if (!text) return '&nbsp;';
    const lines = text.split('\n').map(l => l.trim()).filter(l => l !== '');
    if (lines.length === 0) return '&nbsp;';

    const isDark = !isExcel && theme === 'dark';
    const boldColor = isDark ? '#FFFFFF' : '#000000';

    let html = `<span style="font-weight: 700; color: ${boldColor};">${lines[0]}<br></span>`;
    for (let i = 1; i < lines.length; i++) {
        let line = lines[i];
        if (!line.startsWith('-') && !line.startsWith('•') && !line.startsWith('*')) {
            line = '- ' + line;
        }
        html += `&nbsp;${line}<br>`;
    }

    if (html.endsWith('<br>')) html = html.slice(0, -4);
    return html;
}

export function generateTableHTML(
    tasks: Task[],
    theme: string = 'dark',
    includeHeader: boolean = true,
    isPreview: boolean = false,
    isExcel: boolean = false
): string {
    const colsConfig = [
        { field: 'team', headers: ['Team'] },
        { field: 'domain', headers: ['Domain'] },
        { field: 'date', headers: ['Date'] },
        { field: 'type', headers: ['Type'] },
        { field: 'test_request_team', headers: ['Test Request', 'By Team'] },
        { field: 'platform', headers: ['Platform'] },
        { field: 'test_phase', headers: ['Test Phase'] },
        { field: 'task_summary', headers: ['Task Summary'] },
        { field: 'jira_id', headers: ['JiraID'] },
        { field: 'est_hours', headers: ['Estimate Hours/Task'] },
        { field: 'act_hours', headers: ['Total Actual', 'Hours/Task'] },
        { field: 'today_hours', headers: ['Today Time Hours/Task'] },
        { field: 'progress', headers: ['Progress'] },
        { field: 'status', headers: ['Status'] },
        { field: 'tc_creation', headers: ['Test Case Creation/Day'] },
        { field: 'tc_execution', headers: ['Test Case Execution/Day'] },
        { field: 'tc_reviewed', headers: ['Test Case Reviewed/Day'] },
        { field: 'tc_error', headers: ['Test Case', 'Error Found/Day'] },
        { field: 'bug_logged', headers: ['Bug', 'Logged/Day'] },
        { field: 'bug_verified', headers: ['Bug Verified/Day'] }
    ];

    const widths: Record<string, number> = {};
    colsConfig.forEach(col => {
        let maxLen = 0;
        col.headers.forEach(h => {
            maxLen = Math.max(maxLen, h.length);
        });
        tasks.forEach(t => {
            const val = t[col.field as keyof Task];
            const str = val !== undefined && val !== null ? String(val) : '';
            const lines = str.split('\n');
            lines.forEach(l => {
                maxLen = Math.max(maxLen, l.length);
            });
        });
        widths[col.field] = Math.max(maxLen * 12, 50);
    });

    const deleteColWidth = 45;
    let totalTableWidth = isPreview ? deleteColWidth : 0;
    colsConfig.forEach(col => {
        totalTableWidth += widths[col.field];
    });

    const isDark = !isExcel && theme === 'dark';
    const bodyBg = isDark ? '#292929' : '#FFFFFF';
    const bodyTextColor = isDark ? '#FFFFFF' : '#000000';

    const headerBg = isDark ? '#4F5A48' : '#E2EFDA';
    const headerTextColor = isDark ? '#FFFFFF' : '#000000';
    const borderStyle = isDark ? '0.5pt solid currentcolor' : '0.5pt solid #000000';
    const headerTextStyle = `text-align: center; font-family: Calibri, Helvetica, sans-serif; font-size: 12pt; color: ${headerTextColor}; font-weight: 700; white-space: nowrap;`;

    let html = '';
    if (!isPreview && !isExcel) {
        html += `<div style="width: ${totalTableWidth}px; min-width: ${totalTableWidth}px; display: block; clear: both;">`;
    }
    html += `
    <table cellspacing="0" cellpadding="0" border="0" id="x_table_0" style="width: ${totalTableWidth}px; min-width: ${totalTableWidth}px; border-collapse: collapse; border-spacing: 0px; box-sizing: border-box; table-layout: fixed; font-family: Calibri, Helvetica, sans-serif;">
    <colgroup>
        ${isPreview ? `<col style="width: ${deleteColWidth}px; min-width: ${deleteColWidth}px;">` : ''}
        ${colsConfig.map(col => `<col style="width: ${widths[col.field]}px; min-width: ${widths[col.field]}px;">`).join('\n        ')}
    </colgroup>`;

    if (includeHeader) {
        html += `
        <thead>
            <tr valign="middle" style="height: 43.2pt; vertical-align: middle;">
                ${isPreview ? `
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${deleteColWidth}px; min-width: ${deleteColWidth}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Xóa</nobr></div>
                </th>
                ` : ''}
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.team}px; min-width: ${widths.team}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Team</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.domain}px; min-width: ${widths.domain}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Domain</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.date}px; min-width: ${widths.date}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Date</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.type}px; min-width: ${widths.type}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Type</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.test_request_team}px; min-width: ${widths.test_request_team}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Test Request</nobr><br><nobr>By Team</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.platform}px; min-width: ${widths.platform}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Platform</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.test_phase}px; min-width: ${widths.test_phase}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Test Phase</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.task_summary}px; min-width: ${widths.task_summary}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Task Summary</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.jira_id}px; min-width: ${widths.jira_id}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>JiraID</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.est_hours}px; min-width: ${widths.est_hours}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Estimate Hours/Task</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.act_hours}px; min-width: ${widths.act_hours}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Total Actual</nobr><br><nobr>Hours/Task</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.today_hours}px; min-width: ${widths.today_hours}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Today Time Hours/Task</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.progress}px; min-width: ${widths.progress}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Progress</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.status}px; min-width: ${widths.status}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Status</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.tc_creation}px; min-width: ${widths.tc_creation}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Test Case Creation/Day</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.tc_execution}px; min-width: ${widths.tc_execution}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Test Case Execution/Day</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.tc_reviewed}px; min-width: ${widths.tc_reviewed}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Test Case Reviewed/Day</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.tc_error}px; min-width: ${widths.tc_error}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Test Case</nobr><br><nobr>Error Found/Day</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.bug_logged}px; min-width: ${widths.bug_logged}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Bug</nobr><br><nobr>Logged/Day</nobr></div>
                </th>
                <th bgcolor="${headerBg}" data-ogsb="#4F5A48" data-ogsc="#ffffff" style="width: ${widths.bug_verified}px; min-width: ${widths.bug_verified}px; text-align: center; border: ${borderStyle}; background-color: ${headerBg}; vertical-align: middle; height: 43px; padding: 4px;">
                    <div style="${headerTextStyle}"><nobr>Bug Verified/Day</nobr></div>
                </th>
            </tr>
        </thead>`;
    }

    html += `
        <tbody>
    `;

    if (isPreview && tasks.length === 0) {
        html += `
            <tr class="add-row-spacer-tr">
                <td colspan="21" class="add-row-spacer-td" data-insert-index="0">
                    <div class="add-row-divider-line"></div>
                    <button class="add-row-hover-btn" title="Thêm dòng mới tại đây">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4">
                            <line x1="12" y1="5" x2="12" y2="19"></line>
                            <line x1="5" y1="12" x2="19" y2="12"></line>
                        </svg>
                    </button>
                </td>
            </tr>
        `;
    }

    tasks.forEach((t, index) => {
        if (isPreview && index === 0) {
            html += `
                <tr class="add-row-spacer-tr">
                    <td colspan="21" class="add-row-spacer-td" data-insert-index="0">
                        <div class="add-row-divider-line"></div>
                        <button class="add-row-hover-btn" title="Thêm dòng mới tại đây">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4">
                                <line x1="12" y1="5" x2="12" y2="19"></line>
                                <line x1="5" y1="12" x2="19" y2="12"></line>
                            </svg>
                        </button>
                    </td>
                </tr>
            `;
        }

        const tdHeight = isExcel ? '' : 'height: 31px;';
        const baseTdStyle = `font-family: Calibri, Helvetica, sans-serif; font-size: 12pt; color: ${bodyTextColor}; border: ${borderStyle}; vertical-align: middle; ${tdHeight} padding: 4px; text-align: center;`;
        const centerTdStyle = `${baseTdStyle} white-space: nowrap; background-color: ${bodyBg};`;

        // 1. Test Phase
        let phaseBg = bodyBg;
        let phaseColor = bodyTextColor;
        let phaseOgsb = '#292929';
        let phaseOgsc = '#ffffff';

        if (t.test_phase === 'Beta' || t.test_phase === 'Production') {
            if (isDark) {
                phaseBg = '#3A5E43';
                phaseColor = '#ABE2A3';
            } else {
                phaseBg = '#C6EFCE';
                phaseColor = '#06400C';
            }
            phaseOgsb = '#3A5E43';
            phaseOgsc = '#ABE2A3';
        } else if (t.test_phase === 'Alpha' || t.test_phase === 'Staging') {
            if (isDark) {
                phaseBg = '#61570C';
                phaseColor = '#FFFFFF';
            } else {
                phaseBg = '#FFEB9C';
                phaseColor = '#9C6500';
            }
            phaseOgsb = '#61570C';
            phaseOgsc = '#FFFFFF';
        }

        const phaseTdStyle = `font-family: Calibri, Helvetica, sans-serif; font-size: 12pt; color: ${phaseColor}; border: ${borderStyle}; vertical-align: middle; ${tdHeight} padding: 4px; text-align: center; white-space: nowrap; background-color: ${phaseBg};`;

        // 2. Progress
        let progressBg = bodyBg;
        let progressColor = bodyTextColor;
        let progressOgsb = '#292929';
        let progressOgsc = '#ffffff';

        if (t.progress === '100%') {
            if (isDark) {
                progressBg = '#3A5E43';
                progressColor = '#ABE2A3';
            } else {
                progressBg = '#C6EFCE';
                progressColor = '#06400C';
            }
            progressOgsb = '#3A5E43';
            progressOgsc = '#ABE2A3';
        } else if (t.progress === '<50%') {
            if (isDark) {
                progressBg = '#784950';
                progressColor = '#FFC6B6';
            } else {
                progressBg = '#FFC7CE';
                progressColor = '#9C0006';
            }
            progressOgsb = '#784950';
            progressOgsc = '#FFC6B6';
        } else if (t.progress && t.progress !== 'None' && t.progress !== '') {
            if (isDark) {
                progressBg = '#61570C';
                progressColor = '#FFFFFF';
            } else {
                progressBg = '#FFEB9C';
                progressColor = '#9C6500';
            }
            progressOgsb = '#61570C';
            progressOgsc = '#FFFFFF';
        }

        const progressTdStyle = `font-family: Calibri, Helvetica, sans-serif; font-size: 12pt; color: ${progressColor}; border: ${borderStyle}; vertical-align: middle; ${tdHeight} padding: 4px; text-align: center; white-space: nowrap; background-color: ${progressBg};`;

        // 3. Status
        let statusBg = bodyBg;
        let statusColor = bodyTextColor;
        let statusOgsb = '#292929';
        let statusOgsc = '#ffffff';
        let statusFontWeight = 'normal';


        if (t.status === 'Done') {
            if (isDark) {
                statusBg = '#292929';
                statusColor = '#FFFFFF';
            } else {
                statusBg = '#FFFFFF';
                statusColor = '#000000';
            }
            statusOgsb = '#292929';
            statusOgsc = '#FFFFFF';
            statusFontWeight = 'bold';
        } else if (t.status === 'Passed') {
            if (isDark) {
                statusBg = '#3A5E43';
                statusColor = '#ABE2A3';
            } else {
                statusBg = '#00B050';
                statusColor = '#FFFFFF';
            }
            statusOgsb = '#3A5E43';
            statusOgsc = '#ABE2A3';
            statusFontWeight = 'bold';
        } else if (t.status === 'In-Progress' || t.status === 'Pending') {
            if (isDark) {
                statusBg = '#61570C';
                statusColor = '#FFFFFF';
            } else {
                statusBg = '#FFEB9C';
                statusColor = '#000000';
            }
            statusOgsb = '#61570C';
            statusOgsc = '#FFFFFF';
            statusFontWeight = 'bold';
        } else if (t.status === 'Failed') {
            if (isDark) {
                statusBg = '#784950';
                statusColor = '#FFC6B6';
            } else {
                statusBg = '#FF0000';
                statusColor = '#FFFFFF';
            }
            statusOgsb = '#784950';
            statusOgsc = '#FFC6B6';
            statusFontWeight = 'bold';
        }

        const statusTdStyle = `font-family: Calibri, Helvetica, sans-serif; font-size: 12pt; color: ${statusColor}; border: ${borderStyle}; vertical-align: middle; ${tdHeight} padding: 4px; text-align: center; white-space: nowrap; background-color: ${statusBg}; font-weight: ${statusFontWeight};`;

        const summaryTdStyle = `font-family: Calibri, Helvetica, sans-serif; font-size: 12pt; color: ${bodyTextColor}; border: ${borderStyle}; vertical-align: middle; text-align: left; background-color: ${bodyBg}; width: ${widths.task_summary}px; min-width: ${widths.task_summary}px; ${tdHeight} padding: 6px 12px; word-break: break-word;`;

        let jiraHtml = '&nbsp;';
        if (t.jira_id) {
            jiraHtml = `<a href="https://za-jira.zalo.services/browse/${t.jira_id}" style="color: ${bodyTextColor}; text-decoration: underline;"><u style="color: ${bodyTextColor};">${t.jira_id}</u></a>`;
        }

        html += `
            <tr valign="middle" style="vertical-align: middle;${isExcel ? ' height: 23.3pt;' : ''}" ${isPreview ? `class="preview-row" data-index="${index}"` : ''}>
                ${isPreview ? `
                <td bgcolor="${bodyBg}" style="text-align: center; border: ${borderStyle}; background-color: ${bodyBg}; vertical-align: middle; width: ${deleteColWidth}px; height: 31px; padding: 4px;">
                    <button class="table-delete-btn" data-index="${index}" title="Xóa công việc">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                        </svg>
                    </button>
                </td>
                ` : ''}
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.team}px; min-width: ${widths.team}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="team"` : ''}>
                    ${t.team}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.domain}px; min-width: ${widths.domain}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="domain"` : ''}>
                    ${t.domain}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.date}px; min-width: ${widths.date}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="date"` : ''}>
                    ${t.date}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.type}px; min-width: ${widths.type}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="type"` : ''}>
                    ${t.type}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.test_request_team}px; min-width: ${widths.test_request_team}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="test_request_team"` : ''}>
                    ${t.test_request_team}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.platform}px; min-width: ${widths.platform}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="platform"` : ''}>
                    ${t.platform}
                </td>
                <td bgcolor="${phaseBg}" align="center" valign="middle" style="${phaseTdStyle} width: ${widths.test_phase}px; min-width: ${widths.test_phase}px;" data-ogsb="${phaseOgsb}" data-ogsc="${phaseOgsc}" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="test_phase"` : ''}>
                    ${t.test_phase}
                </td>
                <td bgcolor="${bodyBg}" align="left" valign="middle" style="${summaryTdStyle}" data-ogsb="#292929" data-ogsc="#ffffff" class="summary-td ${isPreview ? 'editable-cell' : ''}" ${isPreview ? `data-index="${index}" data-field="task_summary"` : ''}>
                    ${formatSummaryToHTML(t.task_summary, theme, isExcel)}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.jira_id}px; min-width: ${widths.jira_id}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="jira_id"` : ''}>
                    ${jiraHtml}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.est_hours}px; min-width: ${widths.est_hours}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="est_hours"` : ''}>
                    ${t.est_hours}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.act_hours}px; min-width: ${widths.act_hours}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="act_hours"` : ''}>
                    ${t.act_hours}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.today_hours}px; min-width: ${widths.today_hours}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="today_hours"` : ''}>
                    ${t.today_hours}
                </td>
                <td bgcolor="${progressBg}" align="center" valign="middle" style="${progressTdStyle} width: ${widths.progress}px; min-width: ${widths.progress}px;" data-ogsb="${progressOgsb}" data-ogsc="${progressOgsc}" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="progress"` : ''}>
                    ${t.progress}
                </td>
                <td bgcolor="${statusBg}" align="center" valign="middle" style="${statusTdStyle} width: ${widths.status}px; min-width: ${widths.status}px;" data-ogsb="${statusOgsb}" data-ogsc="${statusOgsc}" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="status"` : ''}>
                    ${t.status}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.tc_creation}px; min-width: ${widths.tc_creation}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="tc_creation"` : ''}>
                    ${t.tc_creation}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.tc_execution}px; min-width: ${widths.tc_execution}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="tc_execution"` : ''}>
                    ${t.tc_execution}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.tc_reviewed}px; min-width: ${widths.tc_reviewed}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="tc_reviewed"` : ''}>
                    ${t.tc_reviewed}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.tc_error}px; min-width: ${widths.tc_error}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="tc_error"` : ''}>
                    ${t.tc_error}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.bug_logged}px; min-width: ${widths.bug_logged}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="bug_logged"` : ''}>
                    ${t.bug_logged}
                </td>
                <td bgcolor="${bodyBg}" align="center" valign="middle" style="${centerTdStyle} width: ${widths.bug_verified}px; min-width: ${widths.bug_verified}px;" data-ogsb="#292929" data-ogsc="#ffffff" ${isPreview ? `class="editable-cell" data-index="${index}" data-field="bug_verified"` : ''}>
                    ${t.bug_verified}
                </td>
            </tr>
        `;
        if (isPreview) {
            html += `
                <tr class="add-row-spacer-tr">
                    <td colspan="21" class="add-row-spacer-td" data-insert-index="${index + 1}">
                        <div class="add-row-divider-line"></div>
                        <button class="add-row-hover-btn" title="Thêm dòng mới tại đây">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4">
                                <line x1="12" y1="5" x2="12" y2="19"></line>
                                <line x1="5" y1="12" x2="19" y2="12"></line>
                            </svg>
                        </button>
                    </td>
                </tr>
            `;
        }
    });

    html += `
        </tbody>
    </table>
    `;
    if (!isPreview && !isExcel) {
        html += `</div>`;
    }
    return html;
}

export function generateEmailHTML(
    tasks: Task[],
    salutation: string,
    bodyIntro: string,
    signoffGreet: string,
    signoffName: string
): string {
    const tableHtml = generateTableHTML(tasks, 'light', true, false, false);
    return `<div style="font-family:Calibri,Helvetica,sans-serif; font-size:11pt; color:#000000;">
  <p style="margin:0 0 10px 0;">${salutation}</p>
  <p style="margin:0 0 10px 0;">${bodyIntro}</p>
  <br>
  ${tableHtml}
  <br>
  <p style="margin:12px 0 0 0;">${signoffGreet}</p>
  <p style="margin:0; font-weight:bold;">${signoffName}</p>
</div>`;
}
