import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { StoreService } from '../../core/store/store.service';

@Component({
  standalone: true,
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})
export class DashboardComponent {
  auth = inject(AuthService);
  private store = inject(StoreService);

  favoritesCount$ = this.store.favorites$.pipe(
    map(items => items.length)
  );

  cartCount$ = this.store.cart$.pipe(
    map(items => items.length)
  );

  cartTotal$ = this.store.cart$.pipe(
    map(items => items.reduce((sum, item) => sum + item.price, 0))
  );
}