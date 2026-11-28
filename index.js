'use strict';

/**
 * DroploPay Node.js SDK
 * https://github.com/droplopay/droplopay-node
 * Requires Node.js 18+ (built-in fetch). No dependencies.
 */

class DroploPayError extends Error {
  constructor(message, status = 0, response = null) {
    super(message);
    this.name = 'DroploPayError';
    this.status = status;
    this.response = response;
  }
}

class DroploPay {
  /**
   * @param {object} options
   * @param {string} options.baseUrl  Your panel address, e.g. https://yourname.droplo.online
   * @param {string} options.apiKey   Panel → Developers → API Keys
   * @param {number} [options.timeout=30000] Request timeout in ms
   */
  constructor({ baseUrl, apiKey, timeout = 30000 } = {}) {
    if (!baseUrl) throw new DroploPayError('baseUrl is required');
    if (!apiKey) throw new DroploPayError('apiKey is required');
    if (typeof fetch !== 'function') throw new DroploPayError('Node.js 18+ is required (fetch not found)');
    this.baseUrl = String(baseUrl).replace(/\/+$/, '');
    this.apiKey = apiKey;
    this.timeout = timeout;
  }

  async _request(endpoint, body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);
    let res;
    try {
      res = await fetch(`${this.baseUrl}/api/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'DROPLOPAY-API-KEY': this.apiKey,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (err) {
      throw new DroploPayError(err.name === 'AbortError' ? 'Request timed out' : `Connection failed: ${err.message}`);
    } finally {
      clearTimeout(timer);
    }

    let data;
    try {
      data = await res.json();
    } catch {
      throw new DroploPayError(`Invalid response from server (HTTP ${res.status})`, res.status);
    }
    if (!res.ok || data?.status === false) {
      throw new DroploPayError(data?.message || `Request failed (HTTP ${res.status})`, res.status, data);
    }
    return data;
  }

  /**
   * Create a payment and get the payment page URL.
   * Required: full_name, email, amount, redirect_url, cancel_url
   * Optional: metadata, webhook_url, return_type ('GET' | 'POST')
   * @returns {Promise<{status: boolean, payment_url: string}>}
   */
  async createCharge(data = {}) {
    for (const field of ['full_name', 'email', 'amount', 'redirect_url', 'cancel_url']) {
      if (data[field] === undefined || data[field] === null || data[field] === '') {
        throw new DroploPayError(`Missing required field: ${field}`);
      }
    }
    const res = await this._request('checkout-v2', { ...data, amount: String(data.amount) });
    if (!res.payment_url) throw new DroploPayError(res.message || 'Payment URL not returned', 0, res);
    return res;
  }

  /**
   * Check a payment by its invoice_id. Always call this before marking an order as paid.
   * @returns {Promise<object>} status (COMPLETED | PENDING | ERROR), amount, payment_method, transaction_id, metadata ...
   */
  async verifyPayment(invoiceId) {
    if (!invoiceId) throw new DroploPayError('invoiceId is required');
    return this._request('verify-payment', { invoice_id: String(invoiceId) });
  }

  /** true only when the payment is COMPLETED */
  async isPaid(invoiceId) {
    const res = await this.verifyPayment(invoiceId);
    return String(res.status || '').toUpperCase() === 'COMPLETED';
  }

  /**
   * Read invoice_id from an Express/Fastify-style request (query or JSON body).
   * Never trust the payload itself: pass the id to verifyPayment().
   */
  static invoiceIdFrom(req) {
    const id = req?.body?.invoice_id ?? req?.query?.invoice_id ?? null;
    if (typeof id !== 'string') return null;
    const clean = id.replace(/[^A-Za-z0-9_-]/g, '');
    return clean || null;
  }
}

module.exports = DroploPay;
module.exports.DroploPay = DroploPay;
module.exports.DroploPayError = DroploPayError;
module.exports.default = DroploPay;
