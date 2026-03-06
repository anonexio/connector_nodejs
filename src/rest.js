'use strict';

const crypto = require('crypto');

class AnonExClient {
  /**
   * REST client for the AnonEx cryptocurrency exchange API.
   * @param {Object} options
   * @param {string} [options.apiKey] - API key for authenticated endpoints
   * @param {string} [options.apiSecret] - API secret for authenticated endpoints
   * @param {string} [options.baseUrl='https://api.anonex.io'] - Base API URL
   * @param {string} [options.authMethod='hmac'] - Auth method: 'hmac' or 'basic'
   * @param {number} [options.timeout=30000] - Request timeout in ms
   */
  constructor(options = {}) {
    this.apiKey = options.apiKey || null;
    this.apiSecret = options.apiSecret || null;
    this.baseUrl = (options.baseUrl || 'https://api.anonex.io').replace(/\/$/, '');
    this.authMethod = options.authMethod || 'hmac';
    this.timeout = options.timeout || 30000;
  }

  _signRequest(url, body = '') {
    const nonce = Date.now().toString() + crypto.randomBytes(4).toString('hex');
    const message = this.apiKey + url + body + nonce;
    const signature = crypto.createHmac('sha256', this.apiSecret).update(message).digest('hex');
    return { 'x-api-key': this.apiKey, 'x-api-nonce': nonce, 'x-api-sign': signature };
  }

  _getAuthHeaders(url, body = '') {
    if (!this.apiKey || !this.apiSecret) throw new Error('API key and secret required');
    if (this.authMethod === 'basic') {
      return { 'Authorization': 'Basic ' + Buffer.from(`${this.apiKey}:${this.apiSecret}`).toString('base64') };
    }
    return this._signRequest(url, body);
  }

  async _request(method, path, params, data, auth = false) {
    let url = `${this.baseUrl}${path}`;
    if (params) {
      const filtered = Object.entries(params).filter(([, v]) => v != null);
      if (filtered.length) url += '?' + new URLSearchParams(filtered).toString();
    }

    const bodyStr = data ? JSON.stringify(data) : '';
    const headers = { 'Content-Type': 'application/json' };
    if (auth) Object.assign(headers, this._getAuthHeaders(url, bodyStr));

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: data ? bodyStr : undefined,
        signal: controller.signal,
      });
      clearTimeout(timer);

      const text = await response.text();
      let result;
      try { result = JSON.parse(text); } catch { return text; }

      if (result && result.error) {
        const err = new Error(result.error.message || 'API Error');
        err.code = result.error.code;
        err.description = result.error.description;
        throw err;
      }
      return result;
    } catch (e) {
      clearTimeout(timer);
      if (e.name === 'AbortError') throw new Error('Request timed out');
      throw e;
    }
  }

  _get(path, params, auth) { return this._request('GET', path, params, null, auth); }
  _post(path, data, auth) { return this._request('POST', path, null, data, auth); }

  // ========================
  //  Public Endpoints
  // ========================

  /** Get exchange information */
  getInfo() { return this._get('/api/v2/info'); }

  /** Get server time */
  getTime() { return this._get('/api/v2/time'); }

  /** Get market summary */
  getSummary() { return this._get('/api/v2/summary'); }

  // --- Assets ---

  /** List all assets */
  getAssets(params = {}) { return this._get('/api/v2/asset/getlist', params); }

  /** Get asset info by id or ticker */
  getAssetInfo(params = {}) { return this._get('/api/v2/asset/info', params); }

  /** Get simple chart data for an asset */
  getAssetChart(ticker, params = {}) { return this._get(`/api/v2/asset/getsimplechart/${ticker}`, params); }

  // --- Markets ---

  /** Get simple list of all markets */
  getMarketList() { return this._get('/api/v2/market/getlist'); }

  /** Get full details of all markets */
  getMarketListFull() { return this._get('/api/v2/market/listfull'); }

  /** Get paginated market list */
  getMarketsPaginated(params = {}) { return this._get('/api/v2/market/list', params); }

  /** Get market info by id or symbol */
  getMarketInfo(params = {}) { return this._get('/api/v2/market/info', params); }

  /** Get OHLCV candle data */
  getCandles(params = {}) { return this._get('/api/v2/market/candles', params); }

  /** Get order book for a market */
  getMarketOrderbook(params = {}) { return this._get('/api/v2/market/orderbook', params); }

  /** Get recent trades for a market */
  getMarketTrades(params = {}) { return this._get('/api/v2/market/trades', params); }

  /** Get markets list */
  getMarkets(params = {}) { return this._get('/api/v2/markets', params); }

  /** Get all trading pairs */
  getPairs() { return this._get('/api/v2/pairs'); }

  /** Get ticker for a single market */
  getTicker(symbol) { return this._get(`/api/v2/ticker/${symbol}`); }

  /** Get all market tickers */
  getTickers() { return this._get('/api/v2/tickers'); }

  /** Get orderbook (CoinGecko format) */
  getOrderbook(params = {}) { return this._get('/api/v2/orderbook', params); }

  /** Get order book snapshot by market ID */
  getOrderSnapshot(params = {}) { return this._get('/api/v2/orders/snapshot', params); }

  /** Get trades by market ID */
  getTrades(params = {}) { return this._get('/api/v2/trades', params); }

  // --- Pools ---

  /** Get simple list of all pools */
  getPoolList() { return this._get('/api/v2/pool/getlist'); }

  /** Get full details of all pools */
  getPoolListFull() { return this._get('/api/v2/pool/listfull'); }

  /** Get paginated pool list */
  getPoolsPaginated(params = {}) { return this._get('/api/v2/pool/list', params); }

  /** Get pool info by id or symbol */
  getPoolInfo(params = {}) { return this._get('/api/v2/pool/info', params); }

  /** Get recent pool trades */
  getPoolTrades(params = {}) { return this._get('/api/v2/pool/trades', params); }

  /** Get all pool tickers */
  getPoolTickers() { return this._get('/api/v2/pooltickers'); }

  /** Get ticker for a single pool */
  getPoolTicker(symbol) { return this._get(`/api/v2/poolticker/${symbol}`); }

  // --- Misc ---

  /** Find account by deposit address */
  getAccountByAddress(address) { return this._get(`/api/v2/getaccountbyaddress/${address}`); }


  // ========================
  //  Private Endpoints
  // ========================

  /** Get account balances. tickerlist: comma-separated, e.g. 'BTC,ETH' */
  getBalances(params = {}) { return this._get('/api/v2/balances', params, true); }

  /** Get your current trading fee rates */
  getTradingFees() { return this._get('/api/v2/tradingfees', null, true); }


  /** Get deposit address for a ticker */
  getDepositAddress(ticker) { return this._get(`/api/v2/getdepositaddress/${ticker}`, null, true); }

  /** Get deposit history */
  getDeposits(params = {}) { return this._get('/api/v2/getdeposits', params, true); }

  /** Get withdrawal history */
  getWithdrawals(params = {}) { return this._get('/api/v2/getwithdrawals', params, true); }

  /** Create a withdrawal. Requires withdraw permission + IP whitelist */
  createWithdrawal(data) { return this._post('/api/v2/createwithdrawal', data, true); }

  /** Get transfer history */
  getTransfers(params = {}) { return this._get('/api/v2/gettransfers', params, true); }

  /** Create an internal transfer */
  createTransfer(data) { return this._post('/api/v2/createtransfer', data, true); }

  /** Find a transaction by ID or txid */
  findTransaction(transferId) { return this._get(`/api/v2/findtransaction/${transferId}`, null, true); }

  /** Create a new order */
  createOrder(data) { return this._post('/api/v2/createorder', data, true); }

  /** Create a stop/trigger order */
  createTriggerOrder(data) { return this._post('/api/v2/createtriggerorder', data, true); }

  /** Cancel an order */
  cancelOrder(data) { return this._post('/api/v2/cancelorder', data, true); }

  /** Cancel all orders for a symbol */
  cancelAllOrders(data) { return this._post('/api/v2/cancelallorders', data, true); }

  /** Get a single order by ID */
  getOrder(orderId) { return this._get(`/api/v2/getorder/${orderId}`, null, true); }

  /** Get an order with trade fills */
  getOrderWithTrades(orderId) { return this._get(`/api/v2/getorderwithtrades/${orderId}`, null, true); }

  /** Get account orders */
  getAccountOrders(params = {}) { return this._get('/api/v2/account/orders', params, true); }

  /** Get orders (legacy) */
  getOrders(params = {}) { return this._get('/api/v2/getorders', params, true); }

  /** Get pool liquidity positions */
  getPoolLiquidity(params = {}) { return this._get('/api/v2/account/pliquidity', params, true); }

  /** Get account trade history */
  getAccountTrades(params = {}) { return this._get('/api/v2/account/trades', params, true); }

  /** Get trades */
  getMyTrades(params = {}) { return this._get('/api/v2/gettrades', params, true); }

  /** Get trades since */
  getTradesSince(params = {}) { return this._get('/api/v2/gettradessince', params, true); }

  /** Get pool trades */
  getMyPoolTrades(params = {}) { return this._get('/api/v2/getpooltrades', params, true); }

  /** Get pool trades since */
  getPoolTradesSince(params = {}) { return this._get('/api/v2/getpooltradessince', params, true); }
}

module.exports = AnonExClient;
