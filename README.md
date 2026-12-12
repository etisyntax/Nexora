# Nexora

Nexora is a client portal for a software studio. Clients request projects, follow the build, chat with their developer, approve the handover and pay invoices. Developers get a workspace for their assigned projects. Admins run everything from one control center.

**Live site:** https://usenexora-hq.vercel.app

Built with React, Vite and Supabase, and deployed on Vercel.

## What it does

### For clients
- Send a project request with a budget, a deadline and supporting files
- Follow each project's progress and timeline
- Chat with the assigned developer in real time, with file sharing, typing indicator and read receipts
- Review the handover, then approve it or ask for changes
- View invoices in Naira and submit payments for confirmation
- Open support tickets, linked to a project if needed, and reply in a threaded conversation

### For developers
- See assigned projects and update progress
- Send a structured handover that matches the service type: website or portal, mobile app, software, or maintenance
- Chat with the client
- Keep private team notes with admins on each project
- Flag a project to admin when blocked, when the scope changes, or when more time is needed
- Read and review messages from the public contact form

### For admins
- Overview with payments by month and a "Needs you" list of anything waiting on a decision
- Review requests, agree a budget, assign a developer and turn a request into a project
- Manage every project: developer, status, deadline, invoices, files, the client chat (view only) and team notes
- Create invoices with line items and a live preview
- Confirm or reject transfers, and record refunds
- Approve developer emails and manage every account
- Edit site content: services, case studies, testimonials and announcements
- One inbox for support tickets, developer flags and contact form messages

## Roles and access

There are three roles: client, developer (stored as `employee`) and admin.

- Anyone who signs up becomes a client.
- Admins approve developer emails in advance. When that email signs up, a database trigger gives it the developer role. The signup form never sends a role.
- Admins are set directly in the database.

Access is enforced in the database with row level security, not only in the interface. For example, clients can read only their own projects, team notes are visible only to admins and the assigned developer, and a client can only approve work or request changes on their own project.

## Tech stack

| Part | Tool |
| --- | --- |
| Interface | React 19, React Router 7 |
| Build | Vite |
| Database and auth | Supabase (Postgres, Auth, row level security) |
| Real time | Supabase Realtime for chat, ticket replies and team notes |
| File storage | Supabase Storage (`project-files` bucket) |
| Hosting | Vercel |

## Project structure

```
src/
  components/   shared pieces: UI primitives, project chat, handover, team notes, tickets
  layouts/      public, auth and dashboard layouts
  pages/
    public/     home, services, work, about, contact
    client/     client portal
    employee/   developer workspace
    admin/      admin control center
    shared/     profile settings
  lib/          Supabase client and data helpers
  styles/       stylesheets for each area
supabase/       database updates (SQL), run in the Supabase SQL editor
```

## Running it locally

You need Node.js 20 or newer and a Supabase project.

1. Clone the repository and install packages:
   ```bash
   git clone https://github.com/etisyntax/Nexora.git
   cd Nexora
   npm install
   ```
2. Create a `.env` file in the project folder with your Supabase details (Supabase dashboard, then Project Settings, then API):
   ```
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

Other commands:

```bash
npm run build     # production build in dist/
npm run preview   # preview the production build
npm run lint      # check the code
```

## Database

The base schema was created in the Supabase dashboard. The `supabase/` folder holds the updates added since then, and each file is safe to run more than once:

- `2026-12-12_collaboration.sql` adds ticket replies, team notes, developer flags, read receipts, and the rule that limits what clients can change on a project
- `2026-12-12_messages_fix.sql` adds the access rules for the project chat

## Planned

- Card payments with Paystack
- Custom email sending (SMTP), so password reset emails can include a one time code

## Author

Built by Okon Goodwill Nsikan ([@etisyntax](https://github.com/etisyntax)).
