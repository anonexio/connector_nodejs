# AnonEx Node.js Connector

Official Node.js client for the AnonEx cryptocurrency exchange API.

## Installation

```bash
npm install
# or add to your project
npm install ws
```

Requires Node.js 18+ (uses native `fetch`).

## Quick Start

```javascript
const { AnonExClient, AnonExWebSocket } = require('anonex-api');

// Public data
const client = new AnonExClient();
const markets = await client.getMarketList();
const ticker = await client.getTicker('BTC_USDT');

// Authenticated
const authClient = new AnonExClient({ apiKey: 'KEY', apiSecret: 'SECRET' });
const balances = await authClient.getBalances();
```

## Authentication

```javascript
// HMAC-SHA256 (default, recommended)
const client = new AnonExClient({ apiKey: 'key', apiSecret: 'secret', authMethod: 'hmac' });

// Basic Auth
const client = new AnonExClient({ apiKey: 'key', apiSecret: 'secret', authMethod: 'basic' });
```

## REST API

### Public Endpoints

```javascript
client.getInfo()                              // Exchange info
client.getTime()                              // Server time
client.getSummary()                           // Market summary
client.getAssets({ limit: 50, search: 'btc' }) // List assets
client.getAssetInfo({ ticker: 'BTC' })        // Asset info
client.getAssetChart('BTC', { interval: '1D', currency: 'USD' })
client.getMarketList()                        // Markets (simple)
client.getMarketListFull()                    // Markets (full)
client.getMarketsPaginated({ base: 'USDT', limit: 20 })
client.getMarketInfo({ symbol: 'BTC/USDT' }) // Market info
client.getCandles({ symbol: 'BTC/USDT', resolution: 60, countBack: 100 })
client.getMarketOrderbook({ symbol: 'BTC/USDT', limit: 50 })
client.getMarketTrades({ symbol: 'BTC/USDT', limit: 50 })
client.getMarkets({ type: 'spot' })           // Markets list
client.getPairs()                             // Trading pairs
client.getTicker('BTC_USDT')                  // Single ticker
client.getTickers()                           // All tickers
client.getOrderbook({ ticker_id: 'BTC_USDT', depth: 50 })
client.getOrderSnapshot({ market: 'MARKET_ID' })
client.getTrades({ market: 'MARKET_ID' })
client.getPoolList()                          // Pools
client.getPoolInfo({ symbol: 'BTC/USDT' })
client.getPoolTrades({ symbol: 'BTC/USDT' })
client.getPoolTickers()
client.getPoolTicker('BTC_USDT')
client.getAccountByAddress('ADDRESS')
```

### Private Endpoints

```javascript
client.getBalances({ tickerlist: 'BTC,ETH' })
client.getTradingFees()
client.getDepositAddress('BTC')
client.getDeposits({ ticker: 'BTC', limit: 50 })
client.getWithdrawals({ limit: 50 })
client.createWithdrawal({ ticker: 'BTC', address: 'bc1q...', quantity: '0.01' })
client.getTransfers({ ticker: 'USDT', limit: 50 })
client.createTransfer({ ticker: 'USDT', accountid: 'user@email.com', quantity: '100' })
client.findTransaction('TX_ID')
client.createOrder({ symbol: 'BTC/USDT', side: 'buy', type: 'limit', quantity: '0.001', price: '50000' })
client.createTriggerOrder({ symbol: 'BTC/USDT', stoptriggertype: 'last', ... })
client.cancelOrder({ id: 'ORDER_ID' })
client.cancelAllOrders({ symbol: 'BTC/USDT', side: 'all' })
client.getOrder('ORDER_ID')
client.getOrderWithTrades('ORDER_ID')
client.getAccountOrders({ symbol: 'BTC/USDT', status: 'active' })
client.getAccountTrades({ symbol: 'BTC/USDT', limit: 50 })
client.getPoolLiquidity({ symbol: 'BTC/USDT' })
```

## WebSocket API

### Public Subscriptions

```javascript
const ws = new AnonExWebSocket();

ws.on('ticker', (data) => console.log('Ticker:', data));
ws.on('orderbook', (data) => console.log('Orderbook:', data));
ws.on('trades', (data) => console.log('Trade:', data));
ws.on('candles', (data) => console.log('Candle:', data));

await ws.connect();
ws.subscribeTicker('BTC/USDT');
ws.subscribeOrderbook('BTC/USDT', 20);
ws.subscribeTrades('BTC/USDT');
ws.subscribeCandles('BTC/USDT', 5);
```

### Authenticated Trading

```javascript
const ws = new AnonExWebSocket({ apiKey: 'KEY', apiSecret: 'SECRET' });

ws.on('reports', (data) => console.log('Order:', data));
ws.on('balances', (data) => console.log('Balance:', data));

await ws.connect();
ws.login(() => {
  ws.subscribeReports();
  ws.subscribeBalances();
  ws.newOrder({ symbol: 'BTC/USDT', side: 'buy', type: 'limit', quantity: '0.001', price: '50000' });
});
```

### WebSocket Methods

| Method | Auth | Description |
|--------|------|-------------|
| `ping()` | No | Heartbeat |
| `subscribeTicker(symbol, cb)` | No | Ticker updates |
| `subscribeOnlyTickers(symbols, cb)` | No | Subscribe specific tickers |
| `unsubscribeTicker(symbol)` | No | Stop ticker updates |
| `subscribeOrderbook(symbol, limit, cb)` | No | Orderbook updates |
| `unsubscribeOrderbook(symbol)` | No | Stop orderbook updates |
| `subscribeTrades(symbol, cb)` | No | Trade updates |
| `unsubscribeTrades(symbol)` | No | Stop trade updates |
| `subscribeCandles(symbol, period, cb)` | No | Candle updates |
| `unsubscribeCandles(symbol, period)` | No | Stop candle updates |
| `getAsset(ticker, cb)` | No | Asset info |
| `getAssets(cb)` | No | All assets |
| `getMarket(symbol, cb)` | No | Market info |
| `getMarkets(cb)` | No | All markets |
| `login(cb)` | Yes | Authenticate |
| `getTradingBalance(cb)` | Yes | Balances |
| `getBalanceValues(cb)` | Yes | Balance values |
| `subscribeReports(cb)` | Yes | Order reports |
| `subscribeBalances(cb)` | Yes | Balance updates |
| `subscribeTransfers(cb)` | Yes | Transfer updates |
| `newOrder(params, cb)` | Yes | Place order |
| `newTriggerOrder(params, cb)` | Yes | Place stop order |
| `cancelOrder(id, type, cb)` | Yes | Cancel order |
| `getOrders(params, cb)` | Yes | Active orders |
| `getWsTrades(params, cb)` | Yes | Trade history |

### Events

`connected`, `disconnected`, `error`, `message`, `ticker`, `orderbook`, `trades`, `candles`, `reports`, `balances`, `transfers`, `pong`

## Error Handling

```javascript
try {
  const order = await client.createOrder({ symbol: 'BTC/USDT', side: 'buy', type: 'limit', quantity: '0.001', price: '50000' });
} catch (err) {
  console.error(`Error: ${err.message} (code: ${err.code})`);
  console.error(`Description: ${err.description}`);
}
```
