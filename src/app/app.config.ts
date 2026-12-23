import { ApplicationConfig, ErrorHandler, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import { routes } from './app.routes';
import { AppErrorHandler } from './core/error-log';
import { enterDemoIfRequested } from './core/demo';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useClass: AppErrorHandler },
    provideZonelessChangeDetection(),
    // #/demo أو ?demo=1 لازم يتقروا قبل ما النظام يفتح، عشان يفتح على بيانات الديمو
    provideAppInitializer(() => enterDemoIfRequested()),
    provideRouter(routes, withHashLocation()),
  ],
};
