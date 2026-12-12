import { AppState, Project, Quote } from './models';
import { addMonths, daysBetween, today } from './fmt';

export function quoteSubtotal(q: Quote): number {
  return (q.items || []).reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.price) || 0), 0);
}
export function quoteTotal(q: Quote): number {
  return Math.max(0, quoteSubtotal(q) - (Number(q.discount) || 0));
}
export function projectPaid(s: AppState, projectId: string): number {
  return s.payments.filter(p => p.projectId === projectId).reduce((t, p) => t + (Number(p.amount) || 0), 0);
}
export function projectInvoiced(s: AppState, projectId: string): number {
  return s.invoices.filter(i => i.projectId === projectId).reduce((t, i) => t + (Number(i.amount) || 0), 0);
}
export function projectRemaining(s: AppState, p: Project): number {
  return Math.max(0, (Number(p.value) || 0) - projectPaid(s, p.id));
}
export function clientTotal(s: AppState, clientId: string): number {
  return s.projects.filter(p => p.clientId === clientId && p.status !== 'cancelled')
    .reduce((t, p) => t + (Number(p.value) || 0), 0);
}
export function clientPaid(s: AppState, clientId: string): number {
  return s.payments.filter(p => {
    const pr = s.projects.find(x => x.id === p.projectId);
    return pr ? pr.clientId === clientId : false;
  }).reduce((t, p) => t + (Number(p.amount) || 0), 0);
}
export function clientRemaining(s: AppState, clientId: string): number {
  return Math.max(0, clientTotal(s, clientId) - clientPaid(s, clientId));
}
export function totalReceivables(s: AppState): number {
  return s.projects.filter(p => p.status !== 'cancelled').reduce((t, p) => t + projectRemaining(s, p), 0);
}
export function invoicePaid(s: AppState, invoiceId: string): number {
  return s.payments.filter(p => p.invoiceId === invoiceId).reduce((t, p) => t + (Number(p.amount) || 0), 0);
}
export function warrantyEnd(p: Project): string {
  if (!p.warrantyMonths || !p.installDate) return '';
  return addMonths(p.installDate, p.warrantyMonths);
}
export function warrantyDays(p: Project): number {
  const end = warrantyEnd(p);
  return end ? daysBetween(today(), end) : -99999;
}
export function acceptanceRate(s: AppState): { rate: number; sent: number; accepted: number; rejected: number } {
  const sent = s.quotes.filter(q => q.status === 'sent').length;
  const accepted = s.quotes.filter(q => q.status === 'accepted').length;
  const rejected = s.quotes.filter(q => q.status === 'rejected').length;
  const base = accepted + rejected;
  return { rate: base ? Math.round((accepted / base) * 100) : 0, sent, accepted, rejected };
}
export function revenueByMonth(s: AppState, months: string[]): { key: string; value: number }[] {
  return months.map(m => ({
    key: m,
    value: s.payments.filter(p => (p.date || '').startsWith(m)).reduce((t, p) => t + (Number(p.amount) || 0), 0),
  }));
}
export function monthProjects(s: AppState, key: string) {
  const list = s.projects.filter(p => (p.installDate || '').startsWith(key) || (p.createdAt || '').startsWith(key));
  return { count: list.length, value: list.reduce((t, p) => t + (Number(p.value) || 0), 0) };
}
export function clientName(s: AppState, id: string): string {
  return s.clients.find(c => c.id === id)?.name || '—';
}
export function techName(s: AppState, id: string): string {
  return s.technicians.find(t => t.id === id)?.name || 'غير محدد';
}
