<div align="center">
  <img src="public/assets/images/logo.png" alt="OpenStock Logo" width="120" />
  <h1>OpenStock API & Architecture</h1>
  
  <p>
    <b>Modern. Open. Resilient.</b>
  </p>

  <p>
    <img src="https://img.shields.io/badge/license-AGPL--3.0-blue?style=for-the-badge" alt="License" />
  </p>
</div>

---

## 🏗️ Architecture Overview

OpenStock uses **Inngest** for optional background jobs. Market quotes come from the configured server-side provider paths; TradingView widgets load their data directly.

### 🧠 Intelligent Model Routing

AI provider fallback is configurable. Email jobs are optional and require their respective provider credentials.

```mermaid
graph LR
    A[User Action / Cron] -->|Trigger| B(Inngest Function);
    B --> C{Primary Provider};
    C -->|Configured primary| D[Generate Content];
    C -.->|Error / Rate Limit| E{Configured fallback};
    E --> D;
    D --> F[Email / Notification];
    
    style C fill:#20c997,stroke:#333,stroke-width:2px,color:black
    style E fill:#3b82f6,stroke:#333,stroke-width:2px,color:white
    style D fill:#fff,stroke:#333,stroke-width:2px,color:black
```

---

## ⚡ Serverless Functions (Inngest)

Our background jobs are defined in `lib/inngest/functions.ts`.

| ID | Type | Schedule/Trigger | Purpose |
| :--- | :--- | :--- | :--- |
| `sign-up-email` | 🔔 Event | `app/user.created` | Optional welcome email when an Authentik identity first creates a local profile. |
| `weekly-news-summary` | ⏱️ Cron | `0 9 * * 1` (Mon 9AM) | Summarizes recent financial news for configured Kit newsletter subscribers. |
| `check-stock-alerts` | ⏱️ Cron | `*/5 * * * *` | **Real-time Monitoring.** Checks user price targets against live market data. |

---

## 🔌 API Integrations

<details>
<summary><b>📈 Stock Data: Finnhub</b></summary>
<br/>

*   **Base URL:** `https://finnhub.io/api/v1`
*   **Key Features:** Quotes, search, company profiles, and market news.
*   **Auth:** Server-side `FINNHUB_API_KEYS`; never expose keys through `NEXT_PUBLIC_*`.

</details>

<details>
<summary><b>🌏 A-share and Hong Kong data adapter</b></summary>
<br/>

*   Tencent provides single-symbol quotes; AKShare supplies fallback quotes and historical data.
*   BaoStock is an optional historical-data provider with Tencent/AKShare fallbacks.

</details>

<details>
<summary><b>₿ Binance</b></summary>
<br/>

*   Public Binance spot prices support crypto quotes.
*   Personal spot balances use each signed-in user's read-only API key, encrypted server-side.
*   Trading, transfer, and withdrawal permissions are rejected; no trading endpoints are exposed.

</details>

<details>
<summary><b>🔐 Authentication</b></summary>
<br/>

*   Authentik OIDC is the only sign-in provider.
*   The application checks the expected issuer and uses the verified ID-token subject as the identity key.
*   The administrator group is read from a configured ID-token claim.

</details>

<details>
<summary><b>📧 Email & Marketing: Kit (ConvertKit)</b></summary>
<br/>

*   **Role:** High-volume user broadcasts and tag management.
*   **Key Endpoints:**
    *   `POST /v3/tags/{tag_id}/subscribe` (User Migration)
    *   `POST /v3/broadcasts` (Newsletters)
*   **Auth:** `KIT_API_KEY` • `KIT_API_SECRET`

</details>

<details>
<summary><b>🗄️ Database: MongoDB</b></summary>
<br/>

*   **Connection:** Standard MongoDB connection URI.
*   **Collections:** `users`, `watchlists`, `alerts`.

</details>

---

<div align="center">
  <sub>Documentation © Open Dev Society. Built with ❤️ for the Open Source Community.</sub>
</div>
