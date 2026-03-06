'use strict';

const { AnonExClient, AnonExWebSocket } = require('../src');

// ========================================
//  Public REST API (no authentication)
// ========================================

async function publicExamples() {
  const client = new AnonExClient();

  // Exchange info
  const info = await client.getInfo();
  console.log('Exchange:', info.name);

  // Server time
  const time = await client.getTime();
  console.log('Server time:', time.serverTime);

  // List assets
  const assets = await client.getAssets({ limit: 10 });
  console.log(`First 10 assets: ${assets.length} returned`);

  // Asset info
  const btc = await client.getAssetInfo({ ticker: 'BTC' });
  console.log(`BTC: ${btc.name}`);

  // Markets
  const markets = await client.getMarketList();
  console.log(`Total markets: ${markets.length}`);

  // Market info
  const market = await client.getMarketInfo({ symbol: 'BTC/USDT' });
  console.log(`BTC/USDT last price: ${market.lastPrice}`);

  // Ticker
  const ticker = await client.getTicker('BTC_USDT');
  console.log(`BTC/USDT bid=${ticker.bid}, ask=${ticker.ask}`);

  // Orderbook
  const ob = await client.getMarketOrderbook({ symbol: 'BTC/USDT', limit: 5 });
  console.log(`Orderbook: ${ob.bids?.length} bids, ${ob.asks?.length} asks`);

  // Candles
  const candles = await client.getCandles({ symbol: 'BTC/USDT', resolution: 60, countBack: 10, firstDataRequest: 1 });
  console.log(`Candles: ${candles.bars?.length} bars`);

  // Recent trades
  const trades = await client.getMarketTrades({ symbol: 'BTC/USDT', limit: 5 });
  console.log(`Recent trades: ${trades.length}`);

  // Pools
  const pools = await client.getPoolList();
  console.log(`Total pools: ${pools.length}`);
}

// ========================================
//  Authenticated REST API
// ========================================

async function authenticatedExamples() {
  const client = new AnonExClient({
    apiKey: 'YOUR_API_KEY',
    apiSecret: 'YOUR_API_SECRET',
    authMethod: 'hmac', // or 'basic'
  });

  // const balances = await client.getBalances({ tickerlist: 'BTC,ETH,USDT' });
  // const fees = await client.getTradingFees();
  // const addr = await client.getDepositAddress('BTC');
  // const deposits = await client.getDeposits({ ticker: 'BTC', limit: 10 });

  // Create a limit order
  // const order = await client.createOrder({
  //   symbol: 'BTC/USDT', side: 'buy', type: 'limit',
  //   quantity: '0.001', price: '50000',
  // });

  // Cancel an order
  // const result = await client.cancelOrder({ id: 'ORDER_ID' });

  // Get order with fills
  // const order = await client.getOrderWithTrades('ORDER_ID');

  // Create a withdrawal
  // const wd = await client.createWithdrawal({
  //   ticker: 'BTC', address: 'bc1q...', quantity: '0.01',
  // });

  console.log('Authenticated examples ready (uncomment to run)');
}

// ========================================
//  WebSocket - Public Data
// ========================================

async function websocketPublicExample() {
  const ws = new AnonExWebSocket();

  ws.on('connected', () => {
    console.log('WebSocket connected!');
    ws.subscribeTicker('BTC/USDT');
    ws.subscribeOrderbook('BTC/USDT', 10);
    ws.subscribeTrades('BTC/USDT');
  });

  ws.on('ticker', (data) => console.log('Ticker:', data));
  ws.on('orderbook', (data) => console.log('Orderbook update'));
  ws.on('trades', (data) => console.log('Trade:', data));
  ws.on('error', (err) => console.error('Error:', err));

  // await ws.connect();
  // setTimeout(() => ws.disconnect(), 30000);
  console.log('WebSocket public example ready (uncomment to run)');
}

// ========================================
//  WebSocket - Authenticated Trading
// ========================================

async function websocketAuthExample() {
  const ws = new AnonExWebSocket({
    apiKey: 'YOUR_API_KEY',
    apiSecret: 'YOUR_API_SECRET',
  });

  ws.on('connected', () => {
    console.log('Auth WS connected!');
    ws.login((response) => {
      console.log('Login response:', response);
      ws.subscribeReports();
      ws.subscribeBalances();

      // Place order via WebSocket
      // ws.newOrder({
      //   symbol: 'BTC/USDT', side: 'buy', type: 'limit',
      //   quantity: '0.001', price: '50000',
      // });
    });
  });

  ws.on('reports', (data) => console.log('Order report:', data));
  ws.on('balances', (data) => console.log('Balance update:', data));

  // await ws.connect();
  console.log('WebSocket auth example ready (uncomment to run)');
}

// Run public examples
publicExamples().catch(console.error);
