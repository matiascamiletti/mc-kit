import { InjectionToken } from "@angular/core";

export const MC_AUTH_CONFIG = new InjectionToken<MCAuthConfig>('mc.auth');
export const MC_AUTH_SKIP_INTERCEPTOR = 'skip-interceptor';

export class MCAuthConfig {
  baseUrl: string = '';
  unauthorizedRedirectUrl?: string;
}
