
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { map, take } from 'rxjs';
import { StoreService } from '../../core/store/store.service';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  standalone: true,
  selector: 'app-cart',
  imports: [CommonModule, RouterLink],
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css'],
})
export class CartComponent {
  private store = inject(StoreService);
  private auth = inject(AuthService);
  private router = inject(Router);

  cart$ = this.store.cart$;
  total$ = this.cart$.pipe(
    map(items => items.reduce((s, x) => s + x.price, 0))
  );

  constructor() {
    this.auth.user$.pipe(take(1)).subscribe(user => {
      if (!user) {
        this.router.navigate(['/login']);
      }
    });
  }

  remove(id: number) {
    this.store.removeFromCart(id);
  }

  clear() {
    this.store.clearCart();
  }
}
