# 🔐 Entra ID Expiry Monitor

Automatically monitors client secret and certificate expiry dates on all App Registrations in Microsoft Entra ID and sends alerts to Microsoft Teams.

## Features

- Monitors **client secrets** and **certificates** on all app registrations
- Sends rich **Adaptive Card** notifications to Teams
- Configurable alert thresholds (default: warning at 30 days, critical at 7 days)
- Shows credential owner(s) in the alert
- Runs automatically Monday–Friday via GitHub Actions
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

### Step 3 – Fork this repository

1. Click **Fork** at the top of this page
2. Create the fork in your own GitHub account

### Step 4 – Add GitHub Secrets

In your forked repository, go to **Settings** → **Secrets and variables** → **Actions**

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

### Step 5 – Enable GitHub Actions

1. In your fork, go to the **Actions** tab
2. Click **"I understand my workflows, go ahead and enable them"**
3. The monitor will now run automatically Monday–Friday at 09:00 (Norwegian time)

To test it immediately: **Actions** → **Entra ID Expiry Monitor** → **Run workflow**

---

## Running Locally

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/entra-expiry-monitor.git
cd entra-expiry-monitor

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
