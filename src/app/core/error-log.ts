import { ErrorHandler, Injectable, inject } from '@angular/core';
import { Db } from './db';
import { Auth } from './auth';

/**
 * Every uncaught error in the app is written to the store's own error log. It is the
 * cheapest way to answer "what happened on the client's machine?" without a paid service.
 */
@Injectable()
export class AppErrorHandler implements ErrorHandler {
  private db = inject(Db);
  private auth = inject(Auth);

  handleError(error: any): void {
    const message = error?.message || String(error);
    const stack = error?.stack || '';
    const who = this.auth.user()?.username || '';
    console.error(error);
    void this.db.logError(message, stack, who);
  }
}
