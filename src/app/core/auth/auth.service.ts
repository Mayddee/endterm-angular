// import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
// import { isPlatformBrowser } from '@angular/common';
// import { Router } from '@angular/router';
// import { BehaviorSubject } from 'rxjs';

// import {
//   getAuth,
//   onAuthStateChanged,
//   createUserWithEmailAndPassword,
//   signInWithEmailAndPassword,
//   signOut,
//   User,
//   Auth,
// } from 'firebase/auth';

// @Injectable({ providedIn: 'root' })
// export class AuthService {
//   private auth: Auth | null = null;
//   private userSubject = new BehaviorSubject<User | null>(null);
//   user$ = this.userSubject.asObservable();

//   constructor(
//     private router: Router,
//     @Inject(PLATFORM_ID) platformId: Object
//   ) {
//     if (isPlatformBrowser(platformId)) {
//       this.auth = getAuth();

//       onAuthStateChanged(this.auth, user => {
//         this.userSubject.next(user);
//       });
//     }
//   }

//   signup(email: string, password: string) {
//     if (!this.auth) return Promise.reject('Auth not initialized');
//     return createUserWithEmailAndPassword(this.auth, email, password);
//   }

//   login(email: string, password: string) {
//     if (!this.auth) return Promise.reject('Auth not initialized');
//     return signInWithEmailAndPassword(this.auth, email, password);
//   }

//   async logout() {
//     if (!this.auth) return;
//     await signOut(this.auth);
//     await this.router.navigateByUrl('/login');
//   }
// }



// import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
// import { isPlatformBrowser } from '@angular/common';
// import { Router } from '@angular/router';
// import { BehaviorSubject, Observable } from 'rxjs';

// // Only import types, not functions
// import type { Auth, User } from 'firebase/auth';

// @Injectable({ providedIn: 'root' })
// export class AuthService {
//   private auth: Auth | null = null;
//   private userSubject = new BehaviorSubject<User | null>(null);
//   user$: Observable<User | null> = this.userSubject.asObservable();
//   private isBrowser: boolean;

//   constructor(
//     private router: Router,
//     @Inject(PLATFORM_ID) platformId: Object
//   ) {
//     this.isBrowser = isPlatformBrowser(platformId);

//     // Initialize Firebase Auth ONLY in browser
//     if (this.isBrowser) {
//       this.initializeAuth();
//     }
//   }

//   private async initializeAuth() {
//     try {
//       // Dynamic import to prevent SSR issues
//       const { getAuth, onAuthStateChanged } = await import('firebase/auth');
//       this.auth = getAuth();
      
//       onAuthStateChanged(this.auth, (user) => {
//         this.userSubject.next(user);
//       });
//     } catch (error) {
//       console.error('Failed to initialize Firebase Auth:', error);
//     }
//   }

//   async login(email: string, password: string) {
//     if (!this.isBrowser || !this.auth) {
//       throw new Error('Auth not available');
//     }
    
//     const { signInWithEmailAndPassword } = await import('firebase/auth');
//     return signInWithEmailAndPassword(this.auth, email, password);
//   }

//   async signup(email: string, password: string) {
//     if (!this.isBrowser || !this.auth) {
//       throw new Error('Auth not available');
//     }
    
//     const { createUserWithEmailAndPassword } = await import('firebase/auth');
//     return createUserWithEmailAndPassword(this.auth, email, password);
//   }

//   async logout() {
//     if (!this.isBrowser || !this.auth) return;
    
//     const { signOut } = await import('firebase/auth');
//     await signOut(this.auth);
//     this.userSubject.next(null);
//     await this.router.navigateByUrl('/login');
//   }
// }


import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable } from 'rxjs';
import type { Auth, User } from 'firebase/auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth: Auth | null = null;
  private userSubject = new BehaviorSubject<User | null>(null);
  user$: Observable<User | null> = this.userSubject.asObservable();
  private isBrowser: boolean;
  private authInitialized = false;
  private initPromise: Promise<void> | null = null;

  constructor(
    private router: Router,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);

    if (this.isBrowser) {
      this.initPromise = this.initializeAuth();
    }
  }

  private async initializeAuth(): Promise<void> {
    if (this.authInitialized) return;
    
    try {
      const { getAuth, onAuthStateChanged } = await import('firebase/auth');
      const { initializeApp } = await import('firebase/app');
      const { environment } = await import('../../../environments/environment');
      
      // Initialize Firebase App first
      const app = initializeApp(environment.firebase);
      this.auth = getAuth(app);
      this.authInitialized = true;
      
      onAuthStateChanged(this.auth, (user) => {
        this.userSubject.next(user);
      });
    } catch (error) {
      console.error('Failed to initialize Firebase Auth:', error);
      throw error;
    }
  }

  private async ensureAuth(): Promise<void> {
    if (!this.isBrowser) {
      throw new Error('Auth not available on server');
    }
    
    if (this.initPromise) {
      await this.initPromise;
    }
    
    if (!this.auth) {
      throw new Error('Auth initialization failed');
    }
  }

  async login(email: string, password: string) {
    await this.ensureAuth();
    
    const { signInWithEmailAndPassword } = await import('firebase/auth');
    return signInWithEmailAndPassword(this.auth!, email, password);
  }

  async signup(email: string, password: string) {
    await this.ensureAuth();
    
    const { createUserWithEmailAndPassword } = await import('firebase/auth');
    return createUserWithEmailAndPassword(this.auth!, email, password);
  }

  async logout() {
    await this.ensureAuth();
    
    const { signOut } = await import('firebase/auth');
    await signOut(this.auth!);
    this.userSubject.next(null);
    await this.router.navigateByUrl('/login');
  }
}