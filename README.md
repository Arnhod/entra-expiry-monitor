# 🔐 Entra ID Expiry Monitor

Automatically monitors client secret and certificate expiry dates on all App Registrations in Microsoft Entra ID and sends alerts to Microsoft Teams.

## Features

- Monitors **client secrets** and **certificates** on all app registrations
- Sends rich **Adaptive Card** notifications to Teams
- Configurable alert thresholds (default: warning at 30 days, critical at 7 days)
- Shows credential owner(s) in the alert
- Runs automatically every day via GitHub Actions
- Alerts only once per milestone (30, 14, 7 and 1 days, and when expired) – no daily spam
- Can also be triggered manually from GitHub

---

## Prerequisites

- A GitHub account (free)
- Access to Microsoft Entra ID (Azure AD) with permission to create App Registrations
- A Microsoft Teams channel

---

## Setup Guide

### Step 1 – Create an App Registration for the monitor

1. Go to [Azure Portal](https://portal.azure.com) → **Entra ID** → **App registrations** → **New registration**
2. Name it e.g. `entra-expiry-monitor`
3. Leave all other settings as default → **Register**
4. Note down:
   - **Application (client) ID** → this is your `AZURE_CLIENT_ID`
   - **Directory (tenant) ID** → this is your `AZURE_TENANT_ID`
5. Go to **Certificates & secrets** → **New client secret**
   - Add a description (e.g. `monitor-secret`) and set an expiry
   - Copy the **Value** immediately → this is your `AZURE_CLIENT_SECRET`
6. Go to **API permissions** → **Add a permission** → **Microsoft Graph** → **Application permissions**
   - Add `Application.Read.All`
   - Click **Grant admin consent**

### Step 2 – Create a Teams Webhook

1. In Teams, go to the channel where you want alerts
2. Click **...** (More options) → **Workflows**
3. Search for **"Post to a channel when a webhook request is received"**
4. Follow the setup and copy the **webhook URL** → this is your `TEAMS_WEBHOOK_URL`

> **Note:** If you don't see Workflows, use **Connectors** → **Incoming Webhook** as an alternative.

### Step 3 – Create your own private copy

1. Click **Use this template** → **Create a new repository** at the top of this page
2. Choose your own account or organization as the owner
3. Give it a name, e.g. `entra-expiry-monitor`
4. Select **Private** → **Create repository**

> **Why not fork?** A fork of a public repository is always public and can't be made private.
> Your copy will contain your workflow configuration and run history for your tenant, so keep it private.

### Step 4 – Add GitHub Secrets

In your new repository, go to **Settings** → **Secrets and variables** → **Actions**

Add these **Secrets** (sensitive values):

| Secret name | Value |
|---|---|
| `AZURE_TENANT_ID` | Your Entra ID tenant ID |
| `AZURE_CLIENT_ID` | Client ID of the monitor app |
| `AZURE_CLIENT_SECRET` | Client secret value |
| `TEAMS_WEBHOOK_URL` | Your Teams webhook URL |

Optionally add these **Variables** (non-sensitive):

| Variable name | Default | Description |
|---|---|---|
| `ALERT_DAYS_WARNING` | `30` | Days before expiry to send a warning |
| `ALERT_DAYS_CRITICAL` | `7` | Days before expiry to send a critical alert |
| `EXCLUDE_APP_IDS` | _(empty)_ | Comma-separated App IDs to skip |

### Step 5 – Run it

GitHub Actions is enabled automatically in repositories created from a template.
The monitor runs every day at 07:00 UTC (08:00 Norwegian winter time / 09:00 summer time).

To test it immediately: **Actions** → **Entra ID Expiry Monitor** → **Run workflow**

---

## Running Locally

```bash
# Clone the repository
git clone https://github.com/YOUR_ACCOUNT/YOUR_REPO.git
cd YOUR_REPO

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your values

# Build and run
npm run build
npm start
```

---

## Alert Levels

| Level | Color | When |
|---|---|---|
| 🟡 ADVARSEL | Yellow | ≤ 30 days remaining (configurable) |
| 🟠 KRITISK | Orange | ≤ 7 days remaining (configurable) |
| 🔴 UTLØPT | Red | Already expired |

---

## Required Azure Permission

This tool only requires one permission:

```
Application.Read.All (Application permission)
```

This is a read-only permission – the tool cannot make any changes to your Entra ID.

---

## Project Structure

```
entra-expiry-monitor/
├── .github/workflows/monitor.yml  # GitHub Actions schedule
├── src/
│   ├── index.ts                   # Entry point
│   ├── config.ts                  # Configuration loading
│   ├── graph.ts                   # Microsoft Graph API client
│   ├── checker.ts                 # Expiry date logic
│   ├── state.ts                   # Tracks which alerts have been sent
│   └── teams.ts                   # Teams Adaptive Card notification
├── .env.example                   # Configuration template
└── README.md
```

---

## Security Notes

- Never commit your `.env` file (it is listed in `.gitignore`)
- GitHub Secrets are encrypted and never visible after saving
- The monitor App Registration should only have `Application.Read.All` – no write permissions
- Consider rotating the monitor's own client secret regularly
- Notification state (which alerts have already been sent) is stored in the GitHub Actions cache, not committed to the repository. It contains only app/credential IDs and timestamps – no names or secrets. The workflow therefore only needs `contents: read`.
