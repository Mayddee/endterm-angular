import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, fromEvent, merge } from 'rxjs';
import { map, startWith, distinctUntilChanged } from 'rxjs/operators';

type OfflineQueuedAction = { timestamp: number; [key: string]: any };

@Injectable({ providedIn: 'root' })
export class OfflineService {
  private readonly isBrowser: boolean;

  private onlineSubject = new BehaviorSubject<boolean>(true);
  online$ = this.onlineSubject.asObservable().pipe(distinctUntilChanged());

  private offlineQueueSubject = new BehaviorSubject<OfflineQueuedAction[]>([]);
  offlineQueue$ = this.offlineQueueSubject.asObservable();

  constructor(@Inject(PLATFORM_ID) platformId: Object) {
    this.isBrowser = isPlatformBrowser(platformId);

    // SSR / prerender: никаких window/navigator/localStorage
    if (!this.isBrowser) {
      this.onlineSubject.next(true);
      return;
    }

    // Browser-side
    this.onlineSubject.next(navigator.onLine);

    merge(
      fromEvent(window, 'online').pipe(map(() => true)),
      fromEvent(window, 'offline').pipe(map(() => false))
    )
      .pipe(startWith(navigator.onLine))
      .subscribe((isOnline) => {
        this.onlineSubject.next(isOnline);
        if (isOnline) this.processOfflineQueue();
      });

    this.loadOfflineQueue();
  }

  addToOfflineQueue(action: Record<string, any>) {
    if (!this.isBrowser) return;

    const nextQueue = [
      ...this.offlineQueueSubject.value,
      { ...action, timestamp: Date.now() } as OfflineQueuedAction
    ];

    this.offlineQueueSubject.next(nextQueue);
    this.saveOfflineQueue();
  }

  isOnline(): boolean {
    return this.onlineSubject.value;
  }

  private loadOfflineQueue() {
    if (!this.isBrowser) return;

    try {
      const raw = localStorage.getItem('offlineQueue');
      if (!raw) return;
      this.offlineQueueSubject.next(JSON.parse(raw));
    } catch (e) {
      console.error('Failed to load offline queue', e);
      this.offlineQueueSubject.next([]);
    }
  }

  private saveOfflineQueue() {
    if (!this.isBrowser) return;

    try {
      localStorage.setItem('offlineQueue', JSON.stringify(this.offlineQueueSubject.value));
    } catch (e) {
      console.error('Failed to save offline queue', e);
    }
  }

  private processOfflineQueue() {
    if (!this.isBrowser) return;

    const queue = this.offlineQueueSubject.value;
    if (queue.length === 0) return;

    console.log('Processing offline queue...', queue);


    this.offlineQueueSubject.next([]);
    this.saveOfflineQueue();
  }
}
