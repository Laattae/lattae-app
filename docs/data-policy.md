# 화면에 쓰는 데이터

## Production data

The app uses Firebase Google sign-in, the configured stock master API, server portfolio
storage, and the actual video catalog. Unsupported login providers and example
portfolios are removed. User-entered local portfolio drafts remain account scoped.
Home alerts, stock quotes and legacy text-card reels stay empty until their real
list APIs exist. Missing move details show no record; network/server failures show
errors. Explicitly simulated move records are excluded. No sample market records
are bundled into the application.
