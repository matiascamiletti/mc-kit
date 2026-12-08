import {
  ApplicationConfig,
  importProvidersFrom,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideClientHydration, withNoIncrementalHydration } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { withFetch } from '@angular/common/http';

import { providePrimeNG } from 'primeng/config';
import Aura from '@primeuix/themes/aura';
import { authInterceptor, MC_AUTH_CONFIG } from '@mckit/auth';
import { provideMonacoEditor } from 'ngx-monaco-editor-v2';

import { provideSocketIo, SocketIoConfig } from 'ngx-socket-io';
import { provideGcloudStorage } from '../../../mckit/file/src/public-api';

//const socketConfig: SocketIoConfig = { url: 'http://localhost:3002', options: { autoConnect: false } };
const socketConfig: SocketIoConfig = { url: 'https://myback-sockets-556847136769.us-central1.run.app', options: { autoConnect: false } };

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideClientHydration(withNoIncrementalHydration()),
    importProvidersFrom(BrowserAnimationsModule),
    provideHttpClient(withFetch()),

    { provide: MC_AUTH_CONFIG, useValue: { baseUrl: 'http://localhost:3000/api' } },
    provideHttpClient(
      withFetch(),
      withInterceptors([authInterceptor])
    ),


    providePrimeNG({
      theme: {
        preset: Aura,
        options: {
          darkModeSelector: '.dark',
        },
      },
    }),

    provideMonacoEditor(),
    provideSocketIo(socketConfig),

    provideGcloudStorage({ bucket: 'faciletti-storage-public' })
  ],
};
