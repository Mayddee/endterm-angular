import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NgIf, AsyncPipe } from '@angular/common';
import { HeaderComponent } from './shared/header/header.component';
import { OfflineService } from './core/offline/offline.service';

@Component({
  standalone: true,
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, NgIf, AsyncPipe],
  template: `
    <div class="offline-banner" *ngIf="!(online$ | async)">
      <div class="offline-content">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M1 1l22 22" stroke-width="2"/>
          <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" stroke-width="2"/>
          <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" stroke-width="2"/>
          <path d="M10.71 5.05A16 16 0 0 1 22.58 9" stroke-width="2"/>
          <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" stroke-width="2"/>
          <path d="M8.53 16.11a6 6 0 0 1 6.95 0" stroke-width="2"/>
          <line x1="12" y1="20" x2="12.01" y2="20" stroke-width="2"/>
        </svg>

        <div>
          <strong>You're Offline</strong>
          <p>Don't worry! You can still browse cached content. Your changes will sync when you're back online.</p>
        </div>
      </div>
    </div>

    <app-header></app-header>
    <router-outlet></router-outlet>
  `,
  styles: [`
    .offline-banner {
      background: linear-gradient(135deg, #f59e0b, #d97706);
      color: white;
      padding: 20px;
      position: sticky;
      top: 0;
      z-index: 1001;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      animation: slideDown 0.4s ease;
    }

    @keyframes slideDown {
      from { transform: translateY(-100%); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    .offline-content {
      max-width: 1200px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      gap: 20px;
    }

    .offline-content svg { flex-shrink: 0; }

    .offline-content strong {
      font-size: 18px;
      font-weight: 700;
      display: block;
      margin-bottom: 4px;
    }

    .offline-content p {
      font-size: 14px;
      opacity: 0.95;
      margin: 0;
    }
  `]
})
export class AppComponent {
  private offline = inject(OfflineService);
  online$ = this.offline.online$;
}
