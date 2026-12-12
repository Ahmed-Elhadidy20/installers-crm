import { Injectable, computed, effect, signal } from '@angular/core';
import { AppState, Client, Invoice, Payment, Project, Quote, Technician, Ticket, AppUser, Company } from './models';
import { seedState } from './seed';

const KEY = 'installers-crm-v1';

@Injectable({ providedIn: 'root' })
export class Db {
  readonly state = signal<AppState>(this.load());
  readonly readOnly = signal(false);

  constructor() {
    effect(() => {
      const s = this.state();
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked */ }
    });
  }

  private load(): AppState {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppState;
        if (parsed && parsed.clients && parsed.users) return parsed;
      }
    } catch { /* ignore */ }
    return seedState();
  }

  private id(prefix: string): string {
    return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  private nextSeq(list: { number: string }[], prefix: string): string {
    const year = new Date().getFullYear();
    const nums = list
      .map(x => Number((x.number || '').split('-').pop()))
      .filter(n => !isNaN(n)) as number[];
    const next = (nums.length ? Math.max(...nums) : 0) + 1;
    return `${prefix}-${year}-${String(next).padStart(3, '0')}`;
  }

  // ---------- clients ----------
  saveClient(c: Partial<Client> & { id?: string }): Client {
    let saved: Client;
    this.state.update(s => {
      if (c.id) {
        saved = { ...(s.clients.find(x => x.id === c.id) as Client), ...c } as Client;
        return { ...s, clients: s.clients.map(x => (x.id === c.id ? saved : x)) };
      }
      saved = {
        id: this.id('c'), name: c.name || '', phone: c.phone || '', address: c.address || '',
        source: c.source || 'whatsapp', notes: c.notes || '', createdAt: new Date().toISOString().slice(0, 10),
      };
      return { ...s, clients: [saved, ...s.clients] };
    });
    return saved!;
  }
  deleteClient(id: string) {
    this.state.update(s => ({ ...s, clients: s.clients.filter(c => c.id !== id) }));
  }

  // ---------- quotes ----------
  newQuote(clientId = ''): Quote {
    const s = this.state();
    return {
      id: this.id('q'), number: this.nextSeq(s.quotes, 'Q'), clientId,
      date: new Date().toISOString().slice(0, 10), validUntil: '', items: [],
      discount: 0, status: 'draft', notes: '', createdAt: new Date().toISOString().slice(0, 10),
    };
  }
  saveQuote(q: Quote) {
    this.state.update(s => {
      const exists = s.quotes.some(x => x.id === q.id);
      return { ...s, quotes: exists ? s.quotes.map(x => (x.id === q.id ? q : x)) : [q, ...s.quotes] };
    });
  }
  setQuoteStatus(id: string, status: Quote['status']) {
    this.state.update(s => ({ ...s, quotes: s.quotes.map(q => (q.id === id ? { ...q, status } : q)) }));
  }
  deleteQuote(id: string) {
    this.state.update(s => ({ ...s, quotes: s.quotes.filter(q => q.id !== id) }));
  }

  // ---------- projects ----------
  convertQuote(q: Quote, warrantyMonths = 12, technicianId = ''): Project {
    const s = this.state();
    const project: Project = {
      id: this.id('p'), number: this.nextSeq(s.projects, 'P'), clientId: q.clientId, quoteId: q.id,
      title: 'مشروع ' + (s.clients.find(c => c.id === q.clientId)?.name || q.number),
      value: q.items.reduce((t, i) => t + i.qty * i.price, 0) - (q.discount || 0),
      status: 'new', installDate: '', technicianId, siteNotes: '', warrantyMonths,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    this.state.update(st => ({
      ...st,
      quotes: st.quotes.map(x => (x.id === q.id ? { ...x, status: 'accepted' as const } : x)),
      projects: [project, ...st.projects],
    }));
    return project;
  }
  saveProject(p: Project) {
    this.state.update(s => ({ ...s, projects: s.projects.map(x => (x.id === p.id ? p : x)) }));
  }
  addProject(p: Partial<Project> & { clientId: string; title: string; value: number }): Project {
    const s = this.state();
    const project: Project = {
      id: this.id('p'), number: this.nextSeq(s.projects, 'P'), clientId: p.clientId, quoteId: p.quoteId || '',
      title: p.title, value: p.value, status: p.status || 'new', installDate: p.installDate || '',
      technicianId: p.technicianId || '', siteNotes: p.siteNotes || '', warrantyMonths: p.warrantyMonths ?? 12,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    this.state.update(st => ({ ...st, projects: [project, ...st.projects] }));
    return project;
  }
  deleteProject(id: string) {
    this.state.update(s => ({
      ...s,
      projects: s.projects.filter(p => p.id !== id),
      invoices: s.invoices.filter(i => i.projectId !== id),
      payments: s.payments.filter(p => p.projectId !== id),
      tickets: s.tickets.filter(t => t.projectId !== id),
    }));
  }

  // ---------- invoices & payments ----------
  addInvoice(projectId: string, amount: number, note = '', date = ''): Invoice {
    const s = this.state();
    const project = s.projects.find(p => p.id === projectId);
    const inv: Invoice = {
      id: this.id('inv'), number: this.nextSeq(s.invoices, 'INV'), projectId,
      clientId: project?.clientId || '', date: date || new Date().toISOString().slice(0, 10),
      amount, note,
    };
    this.state.update(st => ({ ...st, invoices: [inv, ...st.invoices] }));
    return inv;
  }
  addPayment(invoiceId: string, amount: number, method: Payment['method'], note = '', date = ''): Payment {
    const s = this.state();
    const inv = s.invoices.find(i => i.id === invoiceId);
    const pay: Payment = {
      id: this.id('pay'), invoiceId, projectId: inv?.projectId || '', date: date || new Date().toISOString().slice(0, 10),
      amount, method, note,
    };
    this.state.update(st => ({ ...st, payments: [pay, ...st.payments] }));
    return pay;
  }
  deletePayment(id: string) {
    this.state.update(s => ({ ...s, payments: s.payments.filter(p => p.id !== id) }));
  }

  // ---------- tickets ----------
  saveTicket(t: Partial<Ticket> & { projectId: string }): Ticket {
    let saved: Ticket;
    this.state.update(s => {
      const project = s.projects.find(p => p.id === t.projectId);
      if (t.id) {
        saved = { ...(s.tickets.find(x => x.id === t.id) as Ticket), ...t } as Ticket;
        return { ...s, tickets: s.tickets.map(x => (x.id === t.id ? saved : x)) };
      }
      saved = {
        id: this.id('tk'), projectId: t.projectId, clientId: project?.clientId || '',
        date: t.date || new Date().toISOString().slice(0, 10), issue: t.issue || '',
        technicianId: t.technicianId || '', cost: t.cost || 0, status: t.status || 'open', notes: t.notes || '',
      };
      return { ...s, tickets: [saved, ...s.tickets] };
    });
    return saved!;
  }
  deleteTicket(id: string) {
    this.state.update(s => ({ ...s, tickets: s.tickets.filter(t => t.id !== id) }));
  }

  // ---------- settings ----------
  saveCompany(c: Company) {
    this.state.update(s => ({ ...s, company: c }));
  }
  saveTechnician(t: Partial<Technician> & { id?: string }) {
    this.state.update(s => {
      if (t.id) return { ...s, technicians: s.technicians.map(x => (x.id === t.id ? { ...x, ...t } as Technician : x)) };
      return { ...s, technicians: [...s.technicians, { id: this.id('t'), name: t.name || '', phone: t.phone || '' }] };
    });
  }
  deleteTechnician(id: string) {
    this.state.update(s => ({ ...s, technicians: s.technicians.filter(t => t.id !== id) }));
  }
  saveUser(u: Partial<AppUser> & { id?: string }) {
    this.state.update(s => {
      if (u.id) return { ...s, users: s.users.map(x => (x.id === u.id ? { ...x, ...u } as AppUser : x)) };
      return { ...s, users: [...s.users, { id: this.id('u'), username: u.username || '', password: u.password || '', name: u.name || '', role: u.role || 'viewer' }] };
    });
  }
  deleteUser(id: string) {
    this.state.update(s => ({ ...s, users: s.users.filter(u => u.id !== id) }));
  }
  resetDemo() { this.state.set(seedState()); }
  clearData() {
    const s = this.state();
    this.state.set({
      ...s, clients: [], quotes: [], projects: [], invoices: [], payments: [], tickets: [],
    });
  }
  exportJson(): string { return JSON.stringify(this.state(), null, 2); }
  importJson(raw: string): boolean {
    try {
      const parsed = JSON.parse(raw) as AppState;
      if (!parsed.clients || !parsed.users) return false;
      this.state.set(parsed);
      return true;
    } catch { return false; }
  }
}
