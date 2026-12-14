import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', loadComponent: () => import('./pages/dashboard').then(m => m.DashboardPage) },
  { path: 'clients', loadComponent: () => import('./pages/clients').then(m => m.ClientsPage) },
  { path: 'clients/:id', loadComponent: () => import('./pages/client-detail').then(m => m.ClientDetailPage) },
  { path: 'quotes', loadComponent: () => import('./pages/quotes').then(m => m.QuotesPage) },
  { path: 'quotes/new', loadComponent: () => import('./pages/quote-editor').then(m => m.QuoteEditorPage) },
  { path: 'quotes/:id', loadComponent: () => import('./pages/quote-editor').then(m => m.QuoteEditorPage) },
  { path: 'quotes/:id/print', loadComponent: () => import('./pages/quote-print').then(m => m.QuotePrintPage) },
  { path: 'projects', loadComponent: () => import('./pages/projects').then(m => m.ProjectsPage) },
  { path: 'projects/:id', loadComponent: () => import('./pages/project-detail').then(m => m.ProjectDetailPage) },
  { path: 'schedule', loadComponent: () => import('./pages/schedule').then(m => m.SchedulePage) },
  { path: 'warranty', loadComponent: () => import('./pages/warranty').then(m => m.WarrantyPage) },
  { path: 'invoices', loadComponent: () => import('./pages/invoices').then(m => m.InvoicesPage) },
  { path: 'invoices/:id/print', loadComponent: () => import('./pages/invoice-print').then(m => m.InvoicePrintPage) },
  { path: 'payments/:id/print', loadComponent: () => import('./pages/payment-print').then(m => m.PaymentPrintPage) },
  { path: 'reports', loadComponent: () => import('./pages/reports').then(m => m.ReportsPage) },
  { path: 'settings', loadComponent: () => import('./pages/settings').then(m => m.SettingsPage) },
  { path: '**', redirectTo: 'dashboard' },
];
