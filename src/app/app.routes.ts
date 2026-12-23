import { Routes } from '@angular/router';
import { authGuard } from './core/guards';

const app = { canActivate: [authGuard] };

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'welcome' },
  { path: 'welcome', loadComponent: () => import('./pages/welcome').then(m => m.WelcomePage) },
  { path: 'login', loadComponent: () => import('./pages/login').then(m => m.LoginPage) },
  { path: 'demo', loadComponent: () => import('./pages/demo-entry').then(m => m.DemoEntryPage) },
  { path: 'dashboard', ...app, loadComponent: () => import('./pages/dashboard').then(m => m.DashboardPage) },
  { path: 'clients', ...app, loadComponent: () => import('./pages/clients').then(m => m.ClientsPage) },
  { path: 'clients/:id', ...app, loadComponent: () => import('./pages/client-detail').then(m => m.ClientDetailPage) },
  { path: 'quotes', ...app, loadComponent: () => import('./pages/quotes').then(m => m.QuotesPage) },
  { path: 'quotes/new', ...app, loadComponent: () => import('./pages/quote-editor').then(m => m.QuoteEditorPage) },
  { path: 'quotes/:id', ...app, loadComponent: () => import('./pages/quote-editor').then(m => m.QuoteEditorPage) },
  { path: 'quotes/:id/print', ...app, loadComponent: () => import('./pages/quote-print').then(m => m.QuotePrintPage) },
  { path: 'projects', ...app, loadComponent: () => import('./pages/projects').then(m => m.ProjectsPage) },
  { path: 'projects/:id', ...app, loadComponent: () => import('./pages/project-detail').then(m => m.ProjectDetailPage) },
  { path: 'schedule', ...app, loadComponent: () => import('./pages/schedule').then(m => m.SchedulePage) },
  { path: 'warranty', ...app, loadComponent: () => import('./pages/warranty').then(m => m.WarrantyPage) },
  { path: 'invoices', ...app, loadComponent: () => import('./pages/invoices').then(m => m.InvoicesPage) },
  { path: 'invoices/:id/print', ...app, loadComponent: () => import('./pages/invoice-print').then(m => m.InvoicePrintPage) },
  { path: 'payments/:id/print', ...app, loadComponent: () => import('./pages/payment-print').then(m => m.PaymentPrintPage) },
  { path: 'reports', ...app, loadComponent: () => import('./pages/reports').then(m => m.ReportsPage) },
  { path: 'settings', ...app, loadComponent: () => import('./pages/settings').then(m => m.SettingsPage) },
  { path: '**', redirectTo: 'welcome' },
];
