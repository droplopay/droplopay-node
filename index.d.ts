export interface DroploPayOptions {
  /** Your panel address, e.g. https://yourname.droplo.online */
  baseUrl: string;
  /** Panel → Developers → API Keys */
  apiKey: string;
  /** Request timeout in ms (default 30000) */
  timeout?: number;
}

export interface ChargeData {
  full_name: string;
  email: string;
  amount: number | string;
  redirect_url: string;
  cancel_url: string;
  webhook_url?: string;
  return_type?: 'GET' | 'POST';
  metadata?: Record<string, unknown>;
}

export interface ChargeResponse {
  status: boolean;
  payment_url: string;
  [key: string]: unknown;
}

export interface PaymentResponse {
  status: 'COMPLETED' | 'PENDING' | 'ERROR' | string;
  amount?: string | number;
  payment_method?: string;
  transaction_id?: string;
  invoice_id?: string;
  metadata?: Record<string, any>;
  [key: string]: unknown;
}

export class DroploPayError extends Error {
  status: number;
  response: unknown;
}

export class DroploPay {
  constructor(options: DroploPayOptions);
  createCharge(data: ChargeData): Promise<ChargeResponse>;
  verifyPayment(invoiceId: string): Promise<PaymentResponse>;
  isPaid(invoiceId: string): Promise<boolean>;
  static invoiceIdFrom(req: { body?: any; query?: any }): string | null;
}

export default DroploPay;
