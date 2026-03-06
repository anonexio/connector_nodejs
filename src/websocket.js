'use strict';

const { EventEmitter } = require('events');
const WebSocket = require('ws');

class AnonExWebSocket extends EventEmitter {
  /**
   * WebSocket client for the AnonEx exchange.
   * Uses JSON-RPC 2.0 protocol.
   *
   * Events: connected, disconnected, error, message, ticker, orderbook,
   *         trades, candles, reports, balances, transfers, pong
   *
   * @param {Object} options
   * @param {string} [options.apiKey] - API key for authenticated methods
   * @param {string} [options.apiSecret] - API secret for authenticated methods
   * @param {string} [options.wsUrl='wss://api.anonex.io'] - WebSocket URL
   * @param {boolean} [options.reconnect=true] - Auto-reconnect on disconnect
   * @param {number} [options.reconnectInterval=5000] - Reconnect interval in ms
   */
  constructor(options = {}) {
    super();
    this.apiKey = options.apiKey || null;
    this.apiSecret = options.apiSecret || null;
    this.wsUrl = options.wsUrl || 'wss://api.anonex.io';
    this.reconnect = options.reconnect !== false;
    this.reconnectInterval = options.reconnectInterval || 5000;

    this._ws = null;
    this._msgId = 0;
    this._responseHandlers = new Map();
    this._connected = false;
    this._shouldReconnect = true;
  }

  _nextId() { return ++this._msgId; }

  _doConnect() {
    this._ws = new WebSocket(this.wsUrl);

    this._ws.on('open', () => {
      this._connected = true;
      this.emit('connected');
    });

    this._ws.on('close', (code, reason) => {
      this._connected = false;
      this.emit('disconnected', { code, reason: reason?.toString() });
      if (this.reconnect && this._shouldReconnect) {
        setTimeout(() => this._doConnect(), this.reconnectInterval);
      }
    });

    this._ws.on('error', (err) => this.emit('error', err));

    this._ws.on('message', (raw) => {
      let data;
      try { data = JSON.parse(raw.toString()); } catch { return; }

      this.emit('message', data);

      // Handle response callbacks
      if (data.id && this._responseHandlers.has(data.id)) {
        const handler = this._responseHandlers.get(data.id);
        this._responseHandlers.delete(data.id);
        handler(data);
      }

      // Route by method
      const method = data.method || '';
      if (method === 'ticker') this.emit('ticker', data.params || data);
      else if (method === 'snapshotOrderbook' || method === 'updateOrderbook') this.emit('orderbook', data.params || data);
      else if (method === 'snapshotTrades' || method === 'updateTrades') this.emit('trades', data.params || data);
      else if (method === 'snapshotCandles' || method === 'updateCandles') this.emit('candles', data.params || data);
      else if (method === 'report') this.emit('reports', data.params || data);
      else if (method === 'balancereport') this.emit('balances', data.params || data);
      else if (method === 'transferreport') this.emit('transfers', data.params || data);
      else if (method === 'pong') this.emit('pong', data);
    });
  }

  /** Connect to the WebSocket server */
  connect() {
    return new Promise((resolve, reject) => {
      this._shouldReconnect = true;
      this._doConnect();
      const timeout = setTimeout(() => reject(new Error('Connection timed out')), 10000);
      this.once('connected', () => { clearTimeout(timeout); resolve(); });
      this.once('error', (err) => { clearTimeout(timeout); reject(err); });
    });
  }

  /** Disconnect from the WebSocket server */
  disconnect() {
    this._shouldReconnect = false;
    if (this._ws) this._ws.close();
  }

  /**
   * Send a JSON-RPC message.
   * @param {string} method
   * @param {Object} [params={}]
   * @param {Function} [callback] - Called with the response
   * @returns {number} Message ID
   */
  send(method, params = {}, callback) {
    const id = this._nextId();
    const msg = { method, params, id };
    if (callback) this._responseHandlers.set(id, callback);
    if (this._ws && this._ws.readyState === WebSocket.OPEN) {
      this._ws.send(JSON.stringify(msg));
    }
    return id;
  }

  // ========================
  //  Public Methods
  // ========================

  ping() { this.send('ping'); }
  subscribeTicker(symbol, cb) { this.send('subscribeTicker', { symbol }, cb); }
  subscribeOnlyTickers(symbols, cb) { this.send('subscribeOnlyTickers', { symbols }, cb); }
  unsubscribeTicker(symbol) { this.send('unsubscribeTicker', { symbol }); }
  subscribeOrderbook(symbol, limit = 100, cb) { this.send('subscribeOrderbook', { symbol, limit }, cb); }
  unsubscribeOrderbook(symbol) { this.send('unsubscribeOrderbook', { symbol }); }
  subscribeTrades(symbol, cb) { this.send('subscribeTrades', { symbol }, cb); }
  unsubscribeTrades(symbol) { this.send('unsubscribeTrades', { symbol }); }
  subscribeCandles(symbol, period = 5, cb) { this.send('subscribeCandles', { symbol, period }, cb); }
  unsubscribeCandles(symbol, period = 5) { this.send('unsubscribeCandles', { symbol, period }); }
  getAsset(ticker, cb) { this.send('getAsset', { ticker }, cb); }
  getAssets(cb) { this.send('getAssets', {}, cb); }
  getMarket(symbol, cb) { this.send('getMarket', { symbol }, cb); }
  getMarkets(cb) { this.send('getMarkets', {}, cb); }

  // ========================
  //  Authenticated Methods
  // ========================

  login(cb) {
    if (!this.apiKey || !this.apiSecret) throw new Error('API key and secret required');
    this.send('login', { algo: 'BASIC', pKey: this.apiKey, sKey: this.apiSecret }, cb);
  }

  getTradingBalance(cb) { this.send('getTradingBalance', {}, cb); }
  getBalanceValues(cb) { this.send('getBalanceValues', {}, cb); }
  subscribeReports(cb) { this.send('subscribeReports', {}, cb); }
  subscribeSubAccountReports(cb) { this.send('subscribeSubAccountReports', {}, cb); }
  subscribeBalances(cb) { this.send('subscribeBalances', {}, cb); }
  subscribeSubAccountBalances(cb) { this.send('subscribeSubAccountBalances', {}, cb); }
  subscribeTransfers(cb) { this.send('subscribeTransfers', {}, cb); }
  subscribeSubAccountTransfers(cb) { this.send('subscribeSubAccountTransfers', {}, cb); }

  newOrder(params, cb) { this.send('newOrder', params, cb); }
  newTriggerOrder(params, cb) { this.send('newTriggerOrder', params, cb); }
  cancelOrder(id, type = 'standard', cb) { this.send('cancelOrder', { id, type }, cb); }
  getOrders(params = {}, cb) { this.send('getOrders', params, cb); }
  getWsTrades(params = {}, cb) { this.send('getTrades', params, cb); }
}

module.exports = AnonExWebSocket;
