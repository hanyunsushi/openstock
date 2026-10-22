# Market support

Quotes, search and chart coverage are separate. Provider availability, exchange licensing, and the server configuration determine what can be displayed; this file does not promise exchange-wide real-time coverage.

| Market | Quote/search path | Chart path |
|---|---|---|
| US stocks | Finnhub when a server-side `FINNHUB_API_KEYS` value is configured | TradingView widgets |
| A-shares | OpenStock adapter: Tencent quote, AKShare fallback | TradingView where the symbol is embeddable |
| Hong Kong stocks | OpenStock adapter: Tencent quote, AKShare fallback | TradingView where the symbol is embeddable |
| Binance crypto pairs | Binance public spot quote API | TradingView widgets |
| Other TradingView markets | TradingView widgets; native quote support varies | TradingView widgets subject to its embedding/licensing rules |

## In the app

- **Dashboard:** native quote tiles use the configured provider path; market overview, heatmap, quotes, and timeline widgets are supplied by TradingView.
- **Stock pages:** US and Binance symbols use native quotes when available; A/HK use the adapter. Other symbols can use TradingView's quote panel.
- **Personal Binance assets:** a signed-in user may connect a read-only spot key. Credentials are encrypted server-side and every balance request is scoped to that user's session.
- **Alerts:** the existing checker runs only in realtime mode and only for its supported US/crypto quote paths. Email delivery additionally requires Inngest and mail configuration.
- **Historical A-share data:** BaoStock is attempted where configured and reachable, then the adapter falls back to AKShare/Tencent sources. Provider health does not guarantee exchange licensing or trading-grade timeliness.

Market identifiers and quote routing live in `lib/markets.ts`, `lib/actions/finnhub.actions.ts`, and `market-adapter/`. External widgets can be limited by TradingView's licensing and embed policy.
