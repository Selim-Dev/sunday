**MVP Developer Guide**

**1\. Purpose of This Document**

This document defines the MVP build requirements for **Sunnyday Workspace**, a privately deployable CRM and work-management platform built on top of **EspoCRM**.

The purpose is to give developers, designers, mobile engineers, backend engineers, and DevOps engineers a clear understanding of what needs to be built for the first MVP.

This document focuses on:

* Required MVP modules  
* Required screens  
* User flows  
* Data fields  
* EspoCRM backend mapping  
* UI behavior  
* Permissions  
* Notifications  
* Mobile requirements  
* Deployment expectations  
* Acceptance criteria

The MVP must be built as a usable product, not only as a prototype. It should be good enough to deploy for an internal pilot or early corporate pilot.

**2\. Product Summary**

**Sunnyday Workspace** is a private CRM and work-management platform for enterprise teams.

The MVP focuses on:

* Leads management  
* Contact management  
* Account/company management  
* Opportunity pipeline management  
* Tasks and activities  
* Notes and attachments  
* Dashboards  
* Basic approvals  
* User roles and permissions  
* Audit logging  
* Mobile access  
* Private deployment

EspoCRM will be used as the backend CRM foundation. Sunnyday Workspace will provide the branded web UI, mobile app experience, business workflow layer, and deployment packaging.

**3\. Technical Product Concept**

Sunnyday Workspace should be implemented as a modern interface and workflow layer above EspoCRM.

**3.1 High-Level Architecture**

Sunnyday Web App  
        ↓  
Sunnyday API / Middleware Layer  
        ↓  
EspoCRM REST API  
        ↓  
EspoCRM Backend  
        ↓  
Database / File Storage

Mobile app:

Sunnyday Mobile App  
        ↓  
Sunnyday API / Middleware Layer  
        ↓  
EspoCRM REST API  
        ↓  
EspoCRM Backend

**3.2 Responsibilities**

**EspoCRM Responsibilities**

EspoCRM should handle:

* Leads  
* Contacts  
* Accounts  
* Opportunities  
* Tasks  
* Activities  
* Notes  
* Attachments  
* Users  
* Roles  
* Entity relationships  
* Custom fields  
* Basic permissions  
* Database persistence  
* REST API access

**Sunnyday Responsibilities**

Sunnyday should handle:

* Custom branded web UI  
* Mobile app UI  
* Dashboard layer  
* Kanban board experience  
* Simplified user flows  
* Arabic/English interface structure  
* Custom workflow logic where needed  
* Approval user experience  
* Notification experience  
* Admin-friendly configuration experience  
* Deployment package  
* Audit presentation  
* Pilot-ready documentation

**4\. MVP User Roles**

The MVP must support the following roles.

**4.1 Admin**

Admin can:

* Manage users  
* Manage roles  
* Manage lead statuses  
* Manage opportunity stages  
* Manage contact types  
* Manage account statuses  
* Configure custom fields  
* Import/export records  
* View audit logs  
* Access all records  
* Configure basic system settings

**4.2 Sales Manager**

Sales Manager can:

* View all leads assigned to their team  
* Assign and reassign leads  
* View all team opportunities  
* Move opportunities through stages  
* View manager dashboard  
* Create and edit accounts  
* Create and edit contacts  
* Create and assign tasks  
* Approve basic approval requests  
* Export records if permission is granted

**4.3 Sales User**

Sales User can:

* Create leads  
* View leads assigned to them  
* Update assigned leads  
* Create contacts  
* View contacts assigned or visible to them  
* Create opportunities  
* Update assigned opportunities  
* Create tasks and activities  
* Add notes and attachments  
* Convert qualified leads if permission is granted  
* Use mobile app

**4.4 Executive**

Executive can:

* View dashboards  
* View pipeline summary  
* View lead conversion summary  
* View opportunities  
* View accounts  
* View reports  
* Does not manage configuration

**4.5 Viewer**

Viewer can:

* View permitted records  
* View dashboards  
* Cannot create, edit, delete, import, or export unless specifically permitted

**5\. Core Navigation Structure**

The web app should include a left sidebar navigation.

Required menu items:

1. Dashboard  
2. Leads  
3. Contacts  
4. Accounts  
5. Opportunities  
6. Tasks  
7. Activities  
8. Approvals  
9. Reports  
10. Notifications  
11. Admin Settings  
12. Audit Log

Admin Settings and Audit Log should only be visible to users with permission.

**6\. Global UI Requirements**

**6.1 Layout**

Each page should follow a consistent layout:

* Left sidebar navigation  
* Top bar  
* Page title  
* Search  
* Primary action button  
* Filters  
* Main content area  
* Record detail panels or pages  
* Notification icon  
* User profile menu

**6.2 Language**

MVP must be structured to support:

* English interface  
* Arabic interface  
* RTL layout for Arabic

The first build may use English labels, but the UI architecture must not block Arabic/RTL support.

**6.3 Responsive Design**

The web app should be responsive for:

* Desktop  
* Laptop  
* Tablet

Mobile usage should primarily be handled through the mobile app.

**6.4 Design Style**

The UI should feel:

* Clean  
* Modern  
* Enterprise-ready  
* Light  
* Simple  
* Data-driven  
* Easy to understand

Avoid making it look like a generic open-source CRM skin.

**7\. Module 1 — Leads Management**

**7.1 Purpose**

The Leads module allows users to capture, qualify, assign, follow up, and convert potential customers.

This is a core MVP module.

**7.2 EspoCRM Mapping**

Use EspoCRM Lead entity as the base.

Sunnyday should expose leads through its own UI and workflows.

**7.3 Lead Fields**

The system must support the following lead fields.

**Required Fields**

* Lead Name  
* Company Name  
* Contact Person Name  
* Mobile Number or Email Address  
* Lead Status  
* Lead Owner  
* Lead Source

**Optional Fields**

* Job Title  
* City  
* Country  
* Industry  
* Priority  
* Estimated Value  
* Expected Requirement  
* Next Follow-Up Date  
* Last Contacted Date  
* Qualification Notes  
* Interest Level  
* Expected Timeline  
* Budget Available  
* Decision Maker Identified  
* Need Identified

**System Fields**

* Lead ID  
* Created By  
* Created Date  
* Updated By  
* Updated Date  
* Converted Date  
* Converted By  
* Audit History

**7.4 Lead Statuses**

Default statuses:

1. New  
2. Assigned  
3. Contacted  
4. In Discussion  
5. Qualified  
6. Unqualified  
7. Converted  
8. Lost

Admin must be able to edit labels later. For MVP, this can be managed through configuration if not fully dynamic.

**7.5 Lead List Screen**

**Screen Purpose**

Shows all leads the user is allowed to view.

**Required Components**

* Page title: Leads  
* Create Lead button  
* Search bar  
* Filter panel  
* Table/list view  
* View toggle: Table / Kanban  
* Bulk selection checkboxes, optional  
* Pagination  
* Sort by columns

**Required Table Columns**

* Lead Name  
* Company  
* Contact Person  
* Lead Status  
* Priority  
* Lead Source  
* Owner  
* Estimated Value  
* Next Follow-Up  
* Last Updated

**Required Filters**

* Status  
* Owner  
* Source  
* Priority  
* Created Date  
* Next Follow-Up Date  
* City  
* Industry

**User Actions**

Users can:

* Open lead detail  
* Create lead  
* Edit lead  
* Assign lead  
* Change status  
* Add follow-up task  
* Search leads  
* Filter leads  
* Export leads if permitted

**7.6 Lead Creation Form**

**Form Behavior**

When the user clicks Create Lead, open a form page or modal.

**Required Fields**

* Lead Name  
* Company Name  
* Contact Person  
* Mobile Number or Email  
* Lead Source  
* Owner  
* Status

**Optional Fields**

* Job Title  
* City  
* Industry  
* Priority  
* Estimated Value  
* Requirement Description  
* Next Follow-Up Date  
* Notes

**Validation Rules**

* Lead Name is required.  
* Company Name is required.  
* Either Mobile Number or Email Address is required.  
* Lead Status is required.  
* Lead Owner is required.  
* Email must follow valid email format.  
* Estimated Value must be numeric.

**After Save**

After saving:

* Lead appears in Lead List.  
* Lead appears in Kanban column based on status.  
* Audit log records creation.  
* Notification is sent if assigned to another user.

**7.7 Lead Detail Screen**

**Screen Purpose**

Shows full lead profile and all related activity.

**Required Sections**

1. Lead header  
2. Lead information card  
3. Contact information card  
4. Qualification information  
5. Activity timeline  
6. Notes  
7. Attachments  
8. Follow-up tasks  
9. Conversion panel

**Header Should Show**

* Lead Name  
* Company Name  
* Status badge  
* Priority badge  
* Owner  
* Estimated Value  
* Convert Lead button

**Activity Timeline Should Show**

* Calls  
* Meetings  
* Notes  
* Status changes  
* Assignment changes  
* Attachments  
* Tasks created/completed

**User Actions**

Users can:

* Edit lead  
* Change status  
* Reassign owner  
* Add note  
* Upload attachment  
* Log call  
* Log meeting  
* Create task  
* Convert lead  
* Mark unqualified  
* Mark lost

**7.8 Lead Kanban Board**

**Screen Purpose**

Allows visual movement of leads across statuses.

**Required Columns**

* New  
* Assigned  
* Contacted  
* In Discussion  
* Qualified  
* Converted  
* Lost

**Lead Card Should Show**

* Lead name  
* Company name  
* Owner  
* Priority  
* Estimated value  
* Next follow-up date  
* Overdue indicator if follow-up date has passed

**User Actions**

Users can:

* Drag lead between statuses  
* Click card to open detail  
* Quick assign owner  
* Add follow-up task  
* Filter board by owner, priority, source

**Acceptance Behavior**

When a card is moved to another column:

* Lead status updates in backend.  
* Audit log records status change.  
* Notification may be triggered if configured.

**7.9 Lead Conversion Flow**

**Purpose**

Convert qualified lead into:

* Account  
* Contact  
* Opportunity

**Conversion Button**

A Convert Lead button should appear on Lead Detail when lead status is Qualified or when user has permission.

**Conversion Steps**

Step 1: Confirm account information  
Step 2: Confirm contact information  
Step 3: Confirm opportunity information  
Step 4: Review and convert

**Required Conversion Logic**

* If matching account exists, allow user to link to existing account.  
* If matching contact exists, allow user to link to existing contact.  
* If no match exists, create new account and contact.  
* Opportunity creation should be optional but recommended.  
* Converted lead status becomes Converted.  
* Original lead remains in system.  
* Conversion event is added to activity timeline.  
* Audit log records conversion.

**Duplicate Matching**

Basic duplicate matching:

* Account match by company name.  
* Contact match by email or mobile number.

For MVP, show duplicate warning. Do not auto-merge records.

**8\. Module 2 — Contact Management**

**8.1 Purpose**

The Contacts module allows users to manage people connected to leads, accounts, and opportunities.

This is a core MVP module.

**8.2 EspoCRM Mapping**

Use EspoCRM Contact entity as the base.

**8.3 Contact Fields**

**Required Fields**

* First Name  
* Last Name  
* Email or Mobile Number  
* Contact Owner

**Optional Fields**

* Company / Account  
* Job Title  
* Department  
* Office Phone  
* City  
* Country  
* Preferred Language  
* Contact Type  
* Decision Role  
* Influence Level  
* Relationship Strength  
* Preferred Contact Method  
* Last Contacted Date  
* Next Follow-Up Date  
* Notes

**System Fields**

* Contact ID  
* Created By  
* Created Date  
* Updated By  
* Updated Date  
* Audit History

**8.4 Contact Types**

Default values:

1. Decision Maker  
2. Influencer  
3. Procurement  
4. Finance  
5. Technical  
6. Operations  
7. Executive  
8. General Contact

**8.5 Contact Statuses**

Default values:

1. Active  
2. Inactive  
3. Do Not Contact  
4. Left Company  
5. Unknown

**8.6 Contact Directory Screen**

**Required Components**

* Page title: Contacts  
* Create Contact button  
* Search bar  
* Filter panel  
* Contact table  
* Contact type badges  
* Pagination

**Required Table Columns**

* Full Name  
* Company  
* Job Title  
* Department  
* Contact Type  
* Email  
* Mobile  
* Owner  
* Last Contacted  
* Status

**Required Filters**

* Company  
* Contact Type  
* Owner  
* Status  
* City  
* Last Contacted Date  
* Decision Role  
* Influence Level

**User Actions**

Users can:

* Create contact  
* Open contact detail  
* Edit contact  
* Link contact to account  
* Link contact to opportunity  
* Add note  
* Create follow-up task  
* Search contacts  
* Filter contacts

**8.7 Contact Creation Form**

**Required Fields**

* First Name  
* Last Name  
* Email or Mobile Number  
* Owner

**Optional Fields**

* Company / Account  
* Job Title  
* Department  
* Contact Type  
* Decision Role  
* Influence Level  
* Preferred Contact Method  
* Notes

**Validation Rules**

* First Name is required.  
* Last Name is required.  
* Either Email or Mobile Number is required.  
* Email must follow valid email format.  
* Mobile number should follow valid phone format where possible.

**8.8 Contact Detail Screen**

**Required Sections**

1. Contact header  
2. Contact information  
3. Company/account relationship  
4. Relationship intelligence  
5. Linked opportunities  
6. Linked tasks  
7. Activity timeline  
8. Notes  
9. Attachments

**Header Should Show**

* Contact full name  
* Job title  
* Company  
* Contact type  
* Owner  
* Status

**User Actions**

Users can:

* Edit contact  
* Link to account  
* Link to opportunity  
* Add note  
* Upload attachment  
* Log call  
* Log meeting  
* Create follow-up task  
* Mark as decision maker  
* Update relationship strength  
* Change status

**8.9 Duplicate Detection**

When creating or importing contacts, system should warn if:

* Same email exists  
* Same mobile exists  
* Same full name under same company exists

For MVP, duplicate detection should be warning-based only.

**9\. Module 3 — Account / Company Management**

**9.1 Purpose**

Accounts represent organizations, companies, customers, prospects, partners, or suppliers.

Accounts connect leads, contacts, opportunities, activities, and tasks.

**9.2 EspoCRM Mapping**

Use EspoCRM Account entity as the base.

**9.3 Account Fields**

**Required Fields**

* Account Name  
* Account Owner  
* Account Status

**Optional Fields**

* Account Type  
* Industry  
* City  
* Country  
* Website  
* Main Phone  
* Main Email  
* Main Contact  
* Customer Status  
* Priority  
* Notes

**System Fields**

* Account ID  
* Created By  
* Created Date  
* Updated By  
* Updated Date  
* Audit History

**9.4 Account Statuses**

Default statuses:

1. Prospect  
2. Active Customer  
3. Inactive Customer  
4. Partner  
5. Supplier  
6. Lost Customer

**9.5 Account List Screen**

**Required Columns**

* Account Name  
* Type  
* Industry  
* City  
* Owner  
* Status  
* Linked Contacts Count  
* Open Opportunities Count  
* Last Activity

**User Actions**

* Create account  
* Open account detail  
* Edit account  
* Link contacts  
* Add opportunity  
* Create task  
* Add note

**9.6 Account Detail Screen**

**Required Sections**

1. Account summary  
2. Main contact  
3. Linked contacts  
4. Linked opportunities  
5. Linked leads  
6. Tasks  
7. Activity timeline  
8. Notes  
9. Attachments

**Acceptance Behavior**

When a contact or opportunity is linked to an account, it must appear in the Account Detail screen.

**10\. Module 4 — Opportunity / Pipeline Management**

**10.1 Purpose**

Opportunities represent qualified commercial deals that may generate revenue.

**10.2 EspoCRM Mapping**

Use EspoCRM Opportunity entity as the base.

**10.3 Opportunity Fields**

**Required Fields**

* Opportunity Name  
* Account  
* Opportunity Owner  
* Stage  
* Estimated Value  
* Expected Close Date

**Optional Fields**

* Related Contact  
* Probability  
* Source  
* Priority  
* Description  
* Next Step  
* Lost Reason  
* Proposal Attachment

**System Fields**

* Opportunity ID  
* Created By  
* Created Date  
* Updated By  
* Updated Date  
* Closed Date  
* Audit History

**10.4 Default Pipeline Stages**

1. New Opportunity  
2. Qualification  
3. Needs Analysis  
4. Proposal Preparation  
5. Proposal Submitted  
6. Negotiation  
7. Won  
8. Lost

**10.5 Opportunity Pipeline Screen**

**Required Components**

* Kanban board  
* Stage columns  
* Opportunity cards  
* Search  
* Filters  
* Create Opportunity button

**Opportunity Card Should Show**

* Opportunity name  
* Account  
* Estimated value  
* Probability  
* Owner  
* Expected close date  
* Next step  
* Overdue indicator if close date has passed

**User Actions**

* Drag opportunity between stages  
* Open opportunity detail  
* Create opportunity  
* Update estimated value  
* Update expected close date  
* Add next step  
* Mark won  
* Mark lost

**10.6 Opportunity Detail Screen**

**Required Sections**

1. Opportunity header  
2. Commercial information  
3. Related account  
4. Related contact  
5. Pipeline stage  
6. Tasks  
7. Activities  
8. Notes  
9. Attachments  
10. Proposal/approval section

**Won/Lost Behavior**

When marked Won:

* Stage becomes Won.  
* Closed Date is recorded.  
* Audit log records action.

When marked Lost:

* Stage becomes Lost.  
* User must enter Lost Reason.  
* Closed Date is recorded.  
* Audit log records action.

**11\. Module 5 — Tasks and Activities**

**11.1 Purpose**

Tasks and activities ensure users perform follow-ups and record customer interactions.

**11.2 EspoCRM Mapping**

Use EspoCRM Tasks, Calls, Meetings, and Notes where applicable.

**11.3 Task Fields**

**Required Fields**

* Task Title  
* Assigned To  
* Due Date  
* Status  
* Related Record

**Optional Fields**

* Priority  
* Description  
* Reminder Date  
* Comments

**11.4 Task Statuses**

1. Not Started  
2. In Progress  
3. Waiting  
4. Completed  
5. Cancelled

**11.5 Activity Types**

Required activity types:

* Call  
* Meeting  
* Email  
* Site Visit  
* Follow-Up  
* Proposal Review  
* Internal Note

**11.6 Tasks Screen**

**Required Components**

* My Tasks  
* Team Tasks for managers  
* Due Today  
* Overdue  
* Completed  
* Filters  
* Create Task button

**Required Columns**

* Task Title  
* Related Record  
* Assigned To  
* Due Date  
* Priority  
* Status

**11.7 Activity Logging**

Users should be able to log activities from:

* Lead detail  
* Contact detail  
* Account detail  
* Opportunity detail

Activity log should include:

* Activity type  
* Date/time  
* Description  
* Related record  
* Created by

**12\. Module 6 — Notes and Attachments**

**12.1 Purpose**

Users need to keep context, documents, and supporting files attached to CRM records.

**12.2 Supported Related Records**

Notes and attachments must be supported on:

* Leads  
* Contacts  
* Accounts  
* Opportunities  
* Tasks  
* Activities

**12.3 Attachment Requirements**

Users should be able to:

* Upload file  
* View file name  
* View file type  
* View upload date  
* View uploaded by  
* Download file  
* Delete file if permitted

**12.4 Supported File Types**

MVP should support common business files:

* PDF  
* DOC/DOCX  
* XLS/XLSX  
* PNG/JPG  
* PPT/PPTX

File size limit should be configurable.

**13\. Module 7 — Basic Approvals**

**13.1 Purpose**

Approvals allow managers to control important CRM decisions.

The MVP should implement a simple approval flow, not a full workflow engine.

**13.2 Approval Use Cases**

MVP approval types:

1. Lead conversion approval  
2. Proposal submission approval  
3. Discount request approval  
4. Opportunity won/lost approval, optional

**13.3 Approval Fields**

* Approval Type  
* Related Record  
* Requested By  
* Approver  
* Status  
* Request Comment  
* Approval Comment  
* Submitted Date  
* Decision Date

**13.4 Approval Statuses**

1. Draft  
2. Submitted  
3. Approved  
4. Rejected  
5. Cancelled

**13.5 Approvals Screen**

**Required Tabs**

* Pending My Approval  
* Submitted by Me  
* All Approvals, for managers/admins

**User Actions**

Requester can:

* Create approval request  
* Submit request  
* Cancel request before decision  
* View status

Approver can:

* Open request  
* Approve  
* Reject  
* Add comment

**Acceptance Behavior**

When approval is approved or rejected:

* Status updates.  
* Requester receives notification.  
* Approval decision is logged.  
* Related record timeline is updated.

**14\. Module 8 — Dashboards and Reports**

**14.1 Purpose**

Dashboards provide quick visibility for users, managers, and executives.

**14.2 Dashboard Types**

MVP should include:

1. Sales User Dashboard  
2. Sales Manager Dashboard  
3. Executive Dashboard

**14.3 Sales User Dashboard Widgets**

* My Open Leads  
* My Open Opportunities  
* Follow-Ups Due Today  
* Overdue Tasks  
* Recently Updated Records

**14.4 Sales Manager Dashboard Widgets**

* Leads by Status  
* Leads by Owner  
* Lead Conversion Rate  
* Opportunities by Stage  
* Pipeline Value  
* Overdue Follow-Ups  
* Activities by User

**14.5 Executive Dashboard Widgets**

* Total Pipeline Value  
* New Leads This Month  
* Converted Leads  
* Won Opportunities  
* Lost Opportunities  
* Top Active Opportunities  
* Team Activity Summary

**14.6 Dashboard Behavior**

Dashboards should allow:

* Date filtering  
* Owner/team filtering  
* Click-through to record lists  
* Automatic refresh on page load

For MVP, real-time live updates are not required.

**15\. Module 9 — Search and Filtering**

**15.1 Global Search**

The top bar should include global search.

Global search should search across:

* Leads  
* Contacts  
* Accounts  
* Opportunities

Search result should show:

* Record name  
* Record type  
* Related company  
* Owner  
* Status/stage

**15.2 Module Search**

Each module should have local search.

**15.3 Filters**

Each list page should support filters relevant to the module.

Filters should be combinable.

Example:

* Status \= Contacted  
* Owner \= Abdullah  
* Priority \= High  
* Next Follow-Up \= This Week

**16\. Module 10 — Notifications**

**16.1 Purpose**

Notifications help users stay aware of assigned work, due dates, and approvals.

**16.2 Notification Types**

MVP should support:

* Lead assigned  
* Task assigned  
* Follow-up due  
* Follow-up overdue  
* Approval requested  
* Approval approved  
* Approval rejected  
* Comment mention  
* Opportunity stage changed, optional

**16.3 Notification Channels**

Required:

* In-app notifications

Optional for MVP:

* Email notifications  
* Mobile push notifications

**16.4 Notification Center**

The web app should include a notification center showing:

* Notification title  
* Related record  
* Date/time  
* Read/unread status  
* Click to open related record

**17\. Module 11 — User Roles and Permissions**

**17.1 Purpose**

Permissions are necessary for enterprise use.

**17.2 Permission Categories**

The MVP must support permissions for:

* View  
* Create  
* Edit  
* Delete  
* Assign  
* Import  
* Export  
* Approve  
* Manage users  
* Manage settings  
* View audit logs

**17.3 Record Access Rules**

The system should support at least:

* Own records only  
* Team records  
* All records

If team-level permissions are difficult in MVP, use own/all as first version and document the limitation.

**17.4 UI Behavior**

Users should not see actions they do not have permission to perform.

Examples:

* If user cannot export, hide Export button.  
* If user cannot delete, hide Delete action.  
* If user cannot approve, hide approval decision buttons.

**18\. Module 12 — Audit Log**

**18.1 Purpose**

Audit logs support enterprise governance and trust.

**18.2 Events to Track**

MVP should track:

* Login  
* Record creation  
* Record update  
* Status/stage changes  
* Assignment changes  
* Lead conversion  
* Approval decisions  
* File upload  
* File deletion  
* Import  
* Export  
* User creation  
* Role changes  
* Deletions

**18.3 Audit Log Screen**

**Required Columns**

* Date/time  
* User  
* Action  
* Record type  
* Record name  
* Previous value  
* New value  
* IP address, optional

**Filters**

* User  
* Action  
* Record type  
* Date range

**Permissions**

Only Admin and authorized users can view audit logs.

**19\. Module 13 — Admin Configuration**

**19.1 Purpose**

Admin configuration allows the system to be adapted to customer workflows.

**19.2 Required Admin Screens**

1. Users  
2. Roles and Permissions  
3. Lead Statuses  
4. Opportunity Stages  
5. Contact Types  
6. Account Statuses  
7. Custom Fields  
8. Import/Export  
9. Notification Settings  
10. Organization Profile

**19.3 User Management**

Admin can:

* Create user  
* Edit user  
* Deactivate user  
* Assign role  
* Reset password, if supported  
* Assign manager/team, if supported

**19.4 Custom Fields**

Admin should be able to add basic custom fields to:

* Leads  
* Contacts  
* Accounts  
* Opportunities

Supported field types:

* Text  
* Number  
* Date  
* Dropdown  
* Checkbox  
* Long text

If full custom-field UI is too large for MVP, configure custom fields through EspoCRM admin and expose them in Sunnyday UI.

**20\. Module 14 — Data Import and Export**

**20.1 Purpose**

Pilot customers will likely have data in Excel. Import/export is necessary.

**20.2 Import Modules**

MVP should support import for:

* Leads  
* Contacts  
* Accounts

**20.3 Import Flow**

1. User uploads CSV/XLSX file.  
2. System reads columns.  
3. User maps file columns to Sunnyday fields.  
4. System validates required fields.  
5. System detects possible duplicates.  
6. User confirms import.  
7. System imports records.  
8. Import summary is displayed.

**20.4 Import Summary**

Show:

* Total rows  
* Successfully imported  
* Failed rows  
* Duplicate warnings  
* Error messages  
* Download error file, optional

**20.5 Export**

Export should be available for:

* Leads  
* Contacts  
* Accounts  
* Opportunities  
* Tasks

Export must be permission-based and audit-logged.

**21\. Module 15 — Mobile App MVP**

**21.1 Purpose**

The mobile app allows sales and field users to update CRM records away from their desks.

**21.2 Mobile Required Screens**

1. Login  
2. Home / My Work  
3. My Tasks  
4. My Leads  
5. Lead Detail  
6. My Contacts  
7. Contact Detail  
8. My Accounts  
9. Account Detail  
10. My Opportunities  
11. Opportunity Detail  
12. Add Note  
13. Upload Attachment / Photo  
14. Notifications  
15. Approval Request Detail, if user is approver

**21.3 Mobile Home Screen**

Should show:

* Tasks due today  
* Overdue tasks  
* Recently assigned leads  
* Open opportunities  
* Notifications

**21.4 Mobile Actions**

Mobile users can:

* View assigned leads  
* Update lead status  
* Add note to lead  
* Create follow-up task  
* View contact  
* Call contact  
* Email contact  
* View opportunity  
* Update opportunity stage  
* Upload photo/file  
* Log activity  
* Mark task complete  
* Approve/reject request if approver

**21.5 Mobile Exclusions**

Not required in MVP:

* Offline mode  
* GPS tracking  
* Route planning  
* Business card OCR  
* Voice notes  
* Advanced dashboards  
* Admin settings

**22\. Private Deployment Requirements**

**22.1 Purpose**

Private deployment is a core differentiator.

**22.2 MVP Deployment Options**

The MVP should support:

* Single-tenant deployment  
* Customer on-premise deployment  
* Customer private cloud deployment  
* Managed dedicated Sunnyday environment

**22.3 Required Deployment Package**

The development team should prepare:

* Docker-based deployment  
* Environment variables file  
* Database setup  
* File storage setup  
* EspoCRM setup  
* Sunnyday web app setup  
* Sunnyday API/middleware setup  
* Basic backup script  
* Basic restore script  
* Admin user creation  
* Deployment documentation

**22.4 Deployment Documentation**

Documentation should include:

* Server requirements  
* Installation steps  
* Environment configuration  
* Database configuration  
* Backup/restore instructions  
* Upgrade instructions  
* Troubleshooting  
* Security checklist

**23\. Security Requirements**

**23.1 Authentication**

MVP must support:

* Secure login  
* Password policy  
* Session timeout  
* Password reset if feasible

**23.2 Authorization**

MVP must support role-based access.

**23.3 Data Protection**

MVP should support:

* HTTPS deployment  
* Secure file uploads  
* Restricted file access  
* Database backup  
* Audit logging

**23.4 Future Security Features**

Not mandatory for MVP but should be considered:

* SSO/LDAP  
* MFA  
* IP restrictions  
* Advanced encryption controls  
* SIEM integration  
* Advanced security reports

**24\. EspoCRM Integration Requirements**

**24.1 API Usage**

Sunnyday should interact with EspoCRM using REST API where possible.

Required API operations:

* Create record  
* Read record  
* Update record  
* Delete record, where permitted  
* Search records  
* Filter records  
* Upload attachment  
* Retrieve related records  
* Create tasks  
* Create notes  
* Update statuses/stages

**24.2 Entity Mapping**

**Sunnyday Lead → EspoCRM Lead**

**Sunnyday Contact → EspoCRM Contact**

**Sunnyday Account → EspoCRM Account**

**Sunnyday Opportunity → EspoCRM Opportunity**

**Sunnyday Task → EspoCRM Task**

**Sunnyday Activity → EspoCRM Call/Meeting/Task/Note as applicable**

**Sunnyday Attachment → EspoCRM Attachment/Document mechanism as applicable**

**24.3 Custom Fields**

Sunnyday custom fields should map to EspoCRM custom fields.

The development team should define a naming convention for custom fields.

Example:

sunnyday\_priority  
sunnyday\_lead\_source  
sunnyday\_interest\_level  
sunnyday\_relationship\_strength

**24.4 Sunnyday-Specific Metadata**

If Sunnyday needs data not easily supported by EspoCRM, create custom entities or middleware-level tables.

Examples:

* UI preferences  
* Approval requests  
* Notification metadata  
* Dashboard configuration  
* Import jobs  
* Audit presentation enhancements

**25\. MVP Screen List**

The MVP web app must include these screens:

1. Login  
2. Dashboard  
3. Leads List  
4. Lead Create/Edit  
5. Lead Detail  
6. Lead Kanban  
7. Lead Conversion  
8. Contacts List  
9. Contact Create/Edit  
10. Contact Detail  
11. Accounts List  
12. Account Create/Edit  
13. Account Detail  
14. Opportunities Pipeline  
15. Opportunity Create/Edit  
16. Opportunity Detail  
17. Tasks List  
18. Task Create/Edit  
19. Activities Timeline / Activity Log  
20. Approvals List  
21. Approval Detail  
22. Notifications  
23. Reports/Dashboard  
24. Admin Users  
25. Admin Roles  
26. Admin Field Configuration  
27. Admin Status Configuration  
28. Import Data  
29. Export Data  
30. Audit Log

**26\. MVP Build Priorities**

**Priority 1 — Core CRM Data**

Must be built first:

* Authentication  
* Leads  
* Contacts  
* Accounts  
* Opportunities  
* Tasks  
* Notes  
* Attachments  
* Basic permissions

**Priority 2 — CRM Workflows**

Build after data foundation:

* Lead Kanban  
* Opportunity Kanban  
* Lead conversion  
* Activity logging  
* Follow-up reminders  
* Search and filters

**Priority 3 — Enterprise Layer**

Build after workflows:

* Dashboards  
* Audit logs  
* Import/export  
* Admin configuration  
* Notifications  
* Basic approvals

**Priority 4 — Mobile**

Build mobile MVP:

* My tasks  
* My leads  
* My contacts  
* My accounts  
* My opportunities  
* Notes  
* Attachments  
* Notifications

**Priority 5 — Deployment**

Package for pilot:

* Docker deployment  
* Backup/restore  
* Setup guide  
* Security checklist

**27\. Acceptance Criteria by Module**

**27.1 Leads**

Accepted when:

* User can create a lead.  
* User can view lead list.  
* User can open lead detail.  
* User can update lead status.  
* User can assign lead.  
* User can add task/note/attachment.  
* User can view lead on Kanban board.  
* User can convert lead to account/contact/opportunity.  
* Lead changes appear in audit log.

**27.2 Contacts**

Accepted when:

* User can create contact.  
* User can search contact directory.  
* User can link contact to account.  
* User can link contact to opportunity.  
* User can add activity/note/task.  
* Duplicate warning appears for same email/mobile.  
* Contact changes appear in audit log.

**27.3 Accounts**

Accepted when:

* User can create account.  
* User can link contacts.  
* User can link opportunities.  
* User can view account timeline.  
* User can add note/task/attachment.  
* Account changes appear in audit log.

**27.4 Opportunities**

Accepted when:

* User can create opportunity.  
* User can view pipeline board.  
* User can move opportunity between stages.  
* User can update value and close date.  
* User can mark opportunity won.  
* User can mark opportunity lost with reason.  
* Opportunity changes appear in audit log.

**27.5 Tasks and Activities**

Accepted when:

* User can create task.  
* User can assign task.  
* User can link task to CRM record.  
* User can mark task complete.  
* User can log call/meeting/site visit.  
* Activities appear in related record timeline.

**27.6 Approvals**

Accepted when:

* User can submit approval request.  
* Approver can approve/reject.  
* Requester gets notification.  
* Approval decision appears in record timeline.  
* Approval decision appears in audit log.

**27.7 Dashboard**

Accepted when:

* User dashboard shows personal CRM metrics.  
* Manager dashboard shows team metrics.  
* Executive dashboard shows high-level metrics.  
* Dashboard widgets link to relevant record lists.

**27.8 Permissions**

Accepted when:

* Users only see permitted records/actions.  
* Admin can assign roles.  
* Restricted actions are hidden or blocked.  
* Unauthorized API calls are rejected.

**27.9 Import/Export**

Accepted when:

* User can import leads from CSV/XLSX.  
* User can import contacts from CSV/XLSX.  
* User can import accounts from CSV/XLSX.  
* User can map fields.  
* System shows import summary.  
* Export is permission-based.  
* Import/export actions are audit-logged.

**27.10 Mobile**

Accepted when:

* User can log in.  
* User can view assigned tasks.  
* User can view leads/contacts/accounts/opportunities.  
* User can update statuses/stages.  
* User can add note.  
* User can upload file/photo.  
* User can receive notifications.

**27.11 Deployment**

Accepted when:

* System can be deployed in a clean environment using documented steps.  
* EspoCRM backend runs successfully.  
* Sunnyday web app connects to backend.  
* Database persists records.  
* File uploads work.  
* Backup and restore process is documented and tested.

**29\. Development Notes**

**29.1 Avoid Over-Customization**

The MVP should be configurable but not endlessly customized.

Build standard workflows first.

**29.2 Keep EspoCRM Replaceable Long-Term**

Even though EspoCRM is selected, Sunnyday should avoid becoming too tightly coupled to EspoCRM UI.

Sunnyday should communicate through API/middleware as much as possible.

**29.3 Prioritize Usability**

The product should not look like an admin-heavy CRM. It should feel simple for business users.

**29.4 Build for Pilot Reality**

Pilot customers will likely need:

* Data import  
* User training  
* Simple dashboards  
* Follow-up tracking  
* Lead and contact management  
* Private deployment proof  
* Management visibility

Prioritize these.

**30\. Final MVP Definition**

The Sunnyday Workspace MVP is considered complete when a pilot customer can privately deploy the system and use it to:

1. Create and manage leads  
2. Convert qualified leads into accounts, contacts, and opportunities  
3. Manage contact relationships  
4. Track opportunities in a visual pipeline  
5. Assign and complete follow-up tasks  
6. Log calls, meetings, notes, and attachments  
7. View CRM dashboards  
8. Submit and approve basic requests  
9. Import existing lead/contact/account data  
10. Access essential records from mobile  
11. Control users and permissions  
12. Review audit logs  
13. Operate the system in a private single-tenant environment

The MVP should prove the core promise:

Sunnyday Workspace helps enterprise teams privately manage leads, contacts, opportunities, and customer follow-ups in a modern CRM workspace powered by EspoCRM.

[image1]: <data:image/png;base64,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>