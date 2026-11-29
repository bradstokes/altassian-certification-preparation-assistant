/**
 * Public, auditable native Google Sheets template generator.
 * No external requests, personal data, shared account, or token handling.
 * Run createAcademyLedger() once from YOUR Google Apps Script account.
 * Each run creates a NEW private workbook in your Drive.
 */
const ACADEMY_LEDGER_SCHEMA = {
  "schema_version": "1.0.0",
  "as_of": "2026-11-29",
  "purpose": "Blank private learner achievement ledger",
  "note": "Never commit filled-in workbooks or hidden active mock answer keys.",
  "tabs": {
    "Certification Portfolio": [
      "Credential ID",
      "Credential Level",
      "Official Title",
      "Exam Version",
      "Preparation Status",
      "Study Started",
      "Last Activity",
      "Mastery Status",
      "Officially Earned",
      "Award Date",
      "Renewal Date",
      "Credential Evidence URL",
      "Notes"
    ],
    "Exam Specifications": [
      "Credential ID",
      "Exam Version",
      "Exam Title",
      "Availability Status",
      "Verified On",
      "Official Objectives URL",
      "Question Count",
      "Duration Minutes",
      "Answer Format",
      "Published Domains & Weights",
      "Passing Score (official only)",
      "Official Preparation URL",
      "Official Practice URL",
      "Source URL",
      "Notes"
    ],
    "Official Objectives": [
      "Objective ID",
      "Credential ID",
      "Exam Version",
      "Domain ID",
      "Domain",
      "Objective or Subobjective",
      "Weight (if official)",
      "Source Verified On",
      "Official Source URL",
      "Learning Status",
      "Assessment Status",
      "Evidence ID",
      "Freshness Status",
      "Notes"
    ],
    "Competency Mastery": [
      "Competency ID",
      "Competency",
      "Source Credential",
      "Source Objective ID",
      "Target Credential",
      "Evidence ID",
      "Evidence Type",
      "Evidence Date",
      "Outcome",
      "Confidence",
      "Mastery Stage",
      "Behaviour Verified On",
      "Delta or Gap",
      "Notes"
    ],
    "Learning History": [
      "Event ID",
      "Credential ID",
      "Objective ID",
      "Module",
      "Lesson",
      "Activity Type",
      "Started On",
      "Completed On",
      "Status",
      "Evidence URL",
      "Notes"
    ],
    "Question Responses": [
      "Event ID",
      "Assessment ID",
      "Credential ID",
      "Exam Version",
      "Question ID",
      "Question Number",
      "Submitted Response",
      "Confidence",
      "Disposition",
      "Submitted At",
      "Correct (after final only)",
      "Amends Event ID",
      "Notes"
    ],
    "Assessment Results": [
      "Assessment ID",
      "Credential ID",
      "Exam Version",
      "Assessment Type",
      "Started At",
      "Completed At",
      "Correct",
      "Scored",
      "Excluded",
      "Accuracy",
      "Confidence Summary",
      "Assessment Status",
      "Evidence URL",
      "Notes"
    ],
    "Corrections & Audit Log": [
      "Event ID",
      "Occurred At",
      "Entity Type",
      "Entity ID",
      "Field",
      "Previous Value",
      "New Value",
      "Reason",
      "Author or Source",
      "Parent Event ID",
      "Evidence URL"
    ],
    "Official Credentials": [
      "Credential ID",
      "Official Title",
      "Exam Version",
      "Provider Record ID",
      "Awarded On",
      "Expires On",
      "Status",
      "Official Evidence URL",
      "Verified On",
      "Notes"
    ],
    "Exam Checkpoints": [
      "Checkpoint ID",
      "Assessment ID",
      "Credential ID",
      "Exam Version",
      "Question Bank ID",
      "Bank Version",
      "Current Item",
      "Next Item",
      "Answered Count",
      "Skipped Count",
      "Amendments",
      "Timing Status",
      "Key-free Snapshot URL",
      "Created At",
      "Last Event ID",
      "Notes"
    ]
  },
  "dropdowns": {
    "Certification Portfolio": {
      "Preparation Status": [
        "Not started",
        "In progress",
        "Mock pending",
        "Ready for official exam",
        "Completed",
        "Paused"
      ],
      "Mastery Status": [
        "Studied",
        "Tested",
        "Provisionally mastered",
        "Independently validated",
        "Officially certified"
      ]
    },
    "Question Responses": {
      "Confidence": [
        "Confident",
        "Somewhat confident",
        "Guessing"
      ],
      "Disposition": [
        "Submitted",
        "Skipped",
        "Amended"
      ]
    },
    "Competency Mastery": {
      "Confidence": [
        "Confident",
        "Somewhat confident",
        "Guessing"
      ],
      "Mastery Stage": [
        "Studied",
        "Tested",
        "Provisionally mastered",
        "Independently validated",
        "Officially certified"
      ]
    },
    "Assessment Results": {
      "Assessment Status": [
        "Not started",
        "In progress",
        "Finalised",
        "Invalidated"
      ]
    },
    "Exam Specifications": {
      "Availability Status": [
        "Active",
        "Retiring",
        "Retired",
        "Announced",
        "Unknown"
      ]
    }
  }
};
const ACADEMY_CREDENTIAL_ROWS = [
  [
    "ACP-520",
    "ACP",
    "Atlassian Cloud Organization Admin",
    "active",
    "https://learning.atlassian.com/learning/certifications/atlassian-cloud-organization-admin",
    "https://learning.atlassian.com/learning/collection/certification-prep/atlassian-cloud-organization-admin-prep",
    "confirmed_free_via_certiverse_from_prep_page",
    "2026-11-29"
  ],
  [
    "ACP-120",
    "ACP",
    "Jira Administration for Cloud",
    "active_revision_announced",
    "https://community.atlassian.com/learning/certifications/jira-administration-for-cloud",
    "https://learning.atlassian.com/learning/collection/certification-prep/jira-administration-for-cloud-prep",
    "announced_for_january_2027_refresh_not_confirmed_live",
    "2026-11-29"
  ],
  [
    "ACP-220",
    "ACP",
    "Confluence Administration for Cloud",
    "active",
    "https://community.atlassian.com/learning/certifications/confluence-admin-certification",
    "https://learning.atlassian.com/collection/certification-prep/confluence-administrator-for-cloud-prep",
    "not_verified",
    "2026-11-29"
  ],
  [
    "ACP-420",
    "ACP",
    "Managing Jira Service Projects for Cloud",
    "active",
    "https://community.atlassian.com/learning/certifications/managing-jira-service-projects-for-cloud",
    "https://community.atlassian.com/learning/collection/certification-prep/managing-jira-service-projects-for-cloud-prep",
    "not_verified",
    "2026-11-29"
  ],
  [
    "ACP-620",
    "ACP",
    "Managing Jira Projects for Cloud",
    "retiring_2027_01",
    "https://learning.atlassian.com/learning/certifications/managing-jira-projects-for-cloud-certification",
    "https://community.atlassian.com/learning/collection/certification-prep/managing-jira-projects-for-cloud-prep",
    "not_verified",
    "2026-11-29"
  ],
  [
    "ROVO-FUNDAMENTALS",
    "ACH",
    "Rovo Fundamentals certificate",
    "active",
    "https://learning.atlassian.com/learning/certifications/rovo-fundamentals",
    "https://learning.atlassian.com/learning/path/get-the-most-out-of-rovo",
    "not_verified",
    "2026-11-29"
  ],
  [
    "ACA-900",
    "ACA",
    "Jira Essentials",
    "active",
    "https://learning.atlassian.com/learning/certifications/jira-software-essentials-certification",
    "https://learning.atlassian.com/learning/collection/certification-prep/jira-software-essentials-prep",
    "not_verified",
    "2026-11-29"
  ],
  [
    "ACA-920",
    "ACA",
    "Confluence Essentials",
    "active",
    "https://community.atlassian.com/learning/certifications/confluence-essentials",
    "https://learning.atlassian.com/learning/collection/certification-prep/confluence-essentials-prep",
    "not_verified",
    "2026-11-29"
  ],
  [
    "ACA-925",
    "ACA",
    "Jira Service Management Agent Essentials",
    "active",
    "https://community.atlassian.com/learning/certifications/jira-service-management-certification",
    "https://community.atlassian.com/learning/collection/cert-prep/jira-service-management-agent-essentials-prep",
    "not_verified",
    "2026-11-29"
  ],
  [
    "CLOUD-FUNDAMENTALS",
    "ACH",
    "Atlassian Cloud Fundamentals",
    "active",
    "https://community.atlassian.com/learning/certifications/atlassian-cloud-fundamentals",
    "https://community.atlassian.com/learning/certifications/atlassian-cloud-fundamentals",
    "not_verified",
    "2026-11-29"
  ],
  [
    "JSM-AI-FUNDAMENTALS",
    "ACH",
    "Jira Service Management with AI Fundamentals",
    "active",
    "https://community.atlassian.com/learning/certifications/jira-service-management-with-AI-fundamentals",
    "https://learning.atlassian.com/learning/path/get-the-most-out-of-jira-service-management",
    "not_verified",
    "2026-11-29"
  ],
  [
    "FORGE-FUNDAMENTALS",
    "ACH",
    "Forge Fundamentals",
    "active",
    "https://community.atlassian.com/learning/certifications/forge-fundamentals",
    "https://learning.atlassian.com/path/get-the-most-out-of-forge",
    "not_verified",
    "2026-11-29"
  ],
  [
    "LOOM-FUNDAMENTALS",
    "ACH",
    "Loom Fundamentals",
    "active",
    "https://learning.atlassian.com/learning/certifications/loom-fundamentals",
    "https://learning.atlassian.com/learning/path/get-the-most-out-of-loom",
    "not_verified",
    "2026-11-29"
  ]
];
function createAcademyLedger() {
  const ss = SpreadsheetApp.create('Atlassian Certification Academy - My Private Ledger');
  const first = ss.getSheets()[0];
  first.setName('Start Here');
  first.getRange('A1:F2').merge().setValue('ATLASSIAN CERTIFICATION ACADEMY')
    .setBackground('#172B4D').setFontColor('#FFFFFF').setFontWeight('bold').setFontSize(17);
  first.setColumnWidth(1,650);
  first.getRange('A4').setValue('PRIVATE LEARNER LEDGER — START HERE').setFontWeight('bold');
  const notes = [
    '1. This workbook belongs to you. Do not grant access to colleagues unless intended.',
    '2. Connect YOUR authorised Google Drive/Sheets account to the Academy plugin.',
    '3. Tell the plugin this Sheet is your authoritative Master Achievement Ledger.',
    '4. Import only your own evidenced historic certifications and assessments.',
    '5. Test a disposable write and read-back before trusting automatic persistence.',
    '6. Save an answer-key-free checkpoint every five mock questions.',
    '7. A skills-only plugin has no built-in background database or enforced timer.',
    '8. Verify all official credential requirements at Atlassian Learning before use.'
  ];
  first.getRange(6,1,notes.length,1).setValues(notes.map(v=>[v])).setWrap(true);
  first.setFrozenRows(2);
  const summary = ss.insertSheet('Dashboard');
  summary.getRange('A1:E2').merge().setValue('MY CERTIFICATION PORTFOLIO')
    .setBackground('#172B4D').setFontColor('#FFFFFF').setFontWeight('bold').setFontSize(17);
  summary.getRange('A4:B8').setValues([
    ['Metric','Value'],['Credentials recorded',''],['Official credentials',''],
    ['Finalised assessments',''],['Question-response events','']
  ]);
  summary.getRange('A4:B4').setBackground('#E8F1FF').setFontWeight('bold');
  summary.setColumnWidths(1,2,260);
  const sheetNames = Object.keys(ACADEMY_LEDGER_SCHEMA.tabs);
  sheetNames.forEach(name=>{
    const columns = ACADEMY_LEDGER_SCHEMA.tabs[name];
    const sheet=ss.insertSheet(name);
    sheet.getRange(1,1,1,columns.length).setValues([columns])
      .setBackground('#17365D').setFontColor('#FFFFFF').setFontWeight('bold')
      .setWrap(true);
    sheet.setRowHeight(1,42); sheet.setFrozenRows(1);
    sheet.setColumnWidths(1,columns.length,170);
    columns.forEach((col,i)=>{if(/URL|Notes|Source|Evidence/.test(col)) sheet.setColumnWidth(i+1,260);});
    const rules=ACADEMY_LEDGER_SCHEMA.dropdowns[name] || {};
    Object.keys(rules).forEach(col=>{
      const index=columns.indexOf(col);
      if(index<0) return;
      const validation=SpreadsheetApp.newDataValidation().requireValueInList(rules[col],true).setAllowInvalid(false).build();
      sheet.getRange(2,index+1,299,1).setDataValidation(validation);
    });
    if(name==='Assessment Results') {
      sheet.getRange('J2').setFormula('=IF(OR(G2="",H2="",H2=0),"",G2/H2)');
      sheet.getRange('J2').copyTo(sheet.getRange('J2:J300'),SpreadsheetApp.CopyPasteType.PASTE_FORMULA,false);
      sheet.getRange('J2:J300').setNumberFormat('0.0%');
    }
  });
  summary.getRange('B5').setFormula("=COUNTIF('Certification Portfolio'!A2:A,\"?*\")");
  summary.getRange('B6').setFormula("=COUNTIF('Official Credentials'!A2:A,\"?*\")");
  summary.getRange('B7').setFormula("=COUNTIF('Assessment Results'!L2:L,\"Finalised\")");
  summary.getRange('B8').setFormula("=COUNTIF('Question Responses'!A2:A,\"?*\")");
  const catalogue=ss.insertSheet('Credential Catalogue');
  const headings=['Credential ID','Level','Official Title','Snapshot Status','Credential URL','Preparation URL','Practice Status','Last Verified'];
  catalogue.getRange(1,1,1,headings.length).setValues([headings])
    .setBackground('#17365D').setFontColor('#FFFFFF').setFontWeight('bold');
  catalogue.getRange(2,1,ACADEMY_CREDENTIAL_ROWS.length,8).setValues(ACADEMY_CREDENTIAL_ROWS);
  catalogue.setFrozenRows(1); catalogue.setColumnWidths(1,8,230);
  catalogue.setColumnWidth(3,350); catalogue.setColumnWidth(5,330); catalogue.setColumnWidth(6,330);
  catalogue.getRange(1,1,ACADEMY_CREDENTIAL_ROWS.length+1,8).setWrap(true);
  ss.setActiveSheet(first);
  Logger.log('Personal ledger created: '+ss.getUrl());
  return ss.getUrl();
}
