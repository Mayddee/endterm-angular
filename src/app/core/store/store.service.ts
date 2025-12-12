import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject, combineLatest } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { Product } from '../api/models';
import { AuthService } from '../auth/auth.service';
import { take } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class StoreService {
  private readonly FAVORITES_KEY = 'favorites';
  private readonly CART_KEY = 'cart';
  private isBrowser: boolean;
  private syncedToFirestore = false;

  private favoritesSubject = new BehaviorSubject<Product[]>([]);
  favorites$ = this.favoritesSubject.asObservable();

  private cartSubject = new BehaviorSubject<Product[]>([]);
  cart$ = this.cartSubject.asObservable();

  constructor(
    @Inject(PLATFORM_ID) platformId: Object,
    private auth: AuthService
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    
    if (this.isBrowser) {
      this.loadFromStorage();
      this.watchAuthState();
    }
  }

  private watchAuthState() {
    this.auth.user$.subscribe(async user => {
      if (user && !this.syncedToFirestore) {
        await this.syncWithFirestore(user.uid);
        this.syncedToFirestore = true;
      } else if (!user) {
        this.syncedToFirestore = false;
      }
    });
  }

  private async syncWithFirestore(uid: string) {
    try {
      const { getFirestore, doc, getDoc, setDoc } = await import('firebase/firestore');
      const firestore = getFirestore();
      
      // Load from Firestore
      const favRef = doc(firestore, `users/${uid}/data/favorites`);
      const cartRef = doc(firestore, `users/${uid}/data/cart`);
      
      const [favSnap, cartSnap] = await Promise.all([
        getDoc(favRef),
        getDoc(cartRef)
      ]);

      const localFavorites = this.favoritesSubject.value;
      const localCart = this.cartSubject.value;
      
      let firestoreFavorites: Product[] = [];
      let firestoreCart: Product[] = [];

      if (favSnap.exists()) {
        firestoreFavorites = favSnap.data()['items'] || [];
      }
      
      if (cartSnap.exists()) {
        firestoreCart = cartSnap.data()['items'] || [];
      }

      // Merge local and Firestore data (remove duplicates)
      const mergedFavorites = this.mergeProducts(localFavorites, firestoreFavorites);
      const mergedCart = this.mergeProducts(localCart, firestoreCart);

      // Update local state
      this.favoritesSubject.next(mergedFavorites);
      this.cartSubject.next(mergedCart);

      // Save merged data to Firestore
      await Promise.all([
        setDoc(favRef, { items: mergedFavorites }),
        setDoc(cartRef, { items: mergedCart })
      ]);

      this.saveFavorites(mergedFavorites);
      this.saveCart(mergedCart);

      console.log('Synced with Firestore successfully');
    } catch (error) {
      console.error('Failed to sync with Firestore:', error);
    }
  }

  private mergeProducts(local: Product[], remote: Product[]): Product[] {
    const merged = [...remote];
    
    local.forEach(localItem => {
      if (!merged.find(item => item.id === localItem.id)) {
        merged.push(localItem);
      }
    });
    
    return merged;
  }

  private loadFromStorage() {
    try {
      const fav = localStorage.getItem(this.FAVORITES_KEY);
      const cart = localStorage.getItem(this.CART_KEY);
      this.favoritesSubject.next(fav ? JSON.parse(fav) : []);
      this.cartSubject.next(cart ? JSON.parse(cart) : []);
    } catch (e) {
      console.error('Failed to load from storage', e);
    }
  }

  private saveFavorites(items: Product[]) {
    if (this.isBrowser) {
      localStorage.setItem(this.FAVORITES_KEY, JSON.stringify(items));
      this.saveToFirestore('favorites', items);
    }
  }

  private saveCart(items: Product[]) {
    if (this.isBrowser) {
      localStorage.setItem(this.CART_KEY, JSON.stringify(items));
      this.saveToFirestore('cart', items);
    }
  }

  private async saveToFirestore(type: 'favorites' | 'cart', items: Product[]) {
    try {
      const user = await this.auth.user$.pipe(take(1)).toPromise();
      if (!user) return;

      const { getFirestore, doc, setDoc } = await import('firebase/firestore');
      const firestore = getFirestore();
      const ref = doc(firestore, `users/${user.uid}/data/${type}`);
      
      await setDoc(ref, { items });
    } catch (error) {
      console.error(`Failed to save ${type} to Firestore:`, error);
    }
  }

  toggleFavorite(product: Product) {
    const items = this.favoritesSubject.value;
    const exists = items.find(p => p.id === product.id);
    const updated = exists
      ? items.filter(p => p.id !== product.id)
      : [...items, product];
    
    this.favoritesSubject.next(updated);
    this.saveFavorites(updated);
  }

  isFavorite(id: number): boolean {
    return this.favoritesSubject.value.some(p => p.id === id);
  }

  removeFavorite(id: number) {
    const updated = this.favoritesSubject.value.filter(p => p.id !== id);
    this.favoritesSubject.next(updated);
    this.saveFavorites(updated);
  }

  addToCart(product: Product) {
    const updated = [...this.cartSubject.value, product];
    this.cartSubject.next(updated);
    this.saveCart(updated);
  }

  removeFromCart(id: number) {
    const updated = this.cartSubject.value.filter(p => p.id !== id);
    this.cartSubject.next(updated);
    this.saveCart(updated);
  }

  clearCart() {
    this.cartSubject.next([]);
    if (this.isBrowser) {
      localStorage.removeItem(this.CART_KEY);
    }
    this.saveToFirestore('cart', []);
  }
}