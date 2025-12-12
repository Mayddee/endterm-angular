import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';

import { StoreApiService } from '../../core/api/store-api.service';
import { StoreService } from '../../core/store/store.service';
import { Product } from '../../core/api/models';

interface ProductDetailsVM {
  product: Product | null;
  error?: string;
}

@Component({
  standalone: true,
  selector: 'app-product-details',
  imports: [CommonModule, RouterLink],
  templateUrl: './product-details.component.html',
  styleUrls: ['./product-details.component.css'],
})
export class ProductDetailsComponent {
  private route = inject(ActivatedRoute);
  private api = inject(StoreApiService);
  private store = inject(StoreService);

  vm$ = this.route.paramMap.pipe(
    map(p => p.get('slug') ?? ''),
    switchMap(slug =>
      this.api.getProductBySlug(slug).pipe(
        map(product => ({ product }) as ProductDetailsVM),
        catchError(err => of({
          product: null,
          error: err?.message ?? 'Failed to load product',
        } as ProductDetailsVM))
      )
    )
  );

  toggleFav(p: Product) { this.store.toggleFavorite(p); }
  addCart(p: Product) { this.store.addToCart(p); }
  isFav(id: number) { return this.store.isFavorite(id); }
}
