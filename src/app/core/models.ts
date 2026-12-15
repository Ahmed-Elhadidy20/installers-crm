export type ClientSource = 'whatsapp' | 'referral' | 'facebook' | 'walkin' | 'other';
export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected';
export type ItemKind = 'camera' | 'dvr' | 'cable' | 'install' | 'other';
export type ProjectStatus = 'new' | 'scheduled' | 'in_progress' | 'done' | 'cancelled';
export type PayMethod = 'cash' | 'bank' | 'wallet';
export type Role = 'admin' | 'tech' | 'viewer';

export interface Client {
  id: string; name: string; phone: string; address: string;
  source: ClientSource; notes: string; createdAt: string;
}
export interface QuoteItem { id: string; kind: ItemKind; name: string; qty: number; price: number; }
export interface Quote {
  id: string; number: string; clientId: string; date: string; validUntil: string;
  items: QuoteItem[]; discount: number; status: QuoteStatus; notes: string; createdAt: string;
}
export interface Project {
  id: string; number: string; clientId: string; quoteId: string; title: string;
  value: number; status: ProjectStatus; installDate: string; technicianId: string;
  siteNotes: string; warrantyMonths: number; createdAt: string;
}
export interface Invoice {
  id: string; number: string; projectId: string; clientId: string;
  date: string; amount: number; note: string;
}
export interface Payment {
  id: string; number?: string; invoiceId: string; projectId: string; date: string;
  amount: number; method: PayMethod; note: string;
}
export interface Ticket {
  id: string; projectId: string; clientId: string; date: string; issue: string;
  technicianId: string; cost: number; status: 'open' | 'done'; notes: string;
}
export interface Technician { id: string; name: string; phone: string; }
export interface AppUser { id: string; username: string; password: string; name: string; role: Role; }
export interface Company {
  name: string; phone: string; address: string; taxId: string; tagline: string;
  /** Commercial register number. Empty means the line is not printed at all. */
  commercialReg?: string;
  /** Data URL of the logo printed on invoices and receipts. */
  logo?: string;
  /** VAT percentage already included in invoice amounts. 0 hides the tax line. */
  taxRate?: number;
}

export interface AppState {
  clients: Client[];
  quotes: Quote[];
  projects: Project[];
  invoices: Invoice[];
  payments: Payment[];
  tickets: Ticket[];
  technicians: Technician[];
  users: AppUser[];
  company: Company;
}

export const SOURCE_LABEL: Record<string, string> = {
  whatsapp: 'واتساب', referral: 'توصية', facebook: 'فيسبوك', walkin: 'زيارة للمقر', other: 'أخرى'
};
export const QUOTE_LABEL: Record<string, string> = {
  draft: 'مسودة', sent: 'مُرسل', accepted: 'مقبول', rejected: 'مرفوض'
};
export const PROJECT_LABEL: Record<string, string> = {
  new: 'جديد', scheduled: 'مجدول', in_progress: 'جاري', done: 'خلص', cancelled: 'ملغي'
};
export const KIND_LABEL: Record<string, string> = {
  camera: 'كاميرا', dvr: 'جهاز تسجيل DVR/NVR', cable: 'كابل ومستلزمات', install: 'تركيب وتشغيل', other: 'بند آخر'
};
export const METHOD_LABEL: Record<string, string> = {
  cash: 'كاش', bank: 'تحويل بنكي', wallet: 'محفظة إلكترونية'
};
