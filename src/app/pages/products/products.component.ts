import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { StoreApiService } from '../../core/api/store-api.service';
import { StoreService } from '../../core/store/store.service';
import { Category, Product } from '../../core/api/models';

interface ProductsVM {
  items: Product[];
  offset: number;
  hasPrev: boolean;
  hasNext: boolean;
  title: string;
  categoryId: number;
  priceMin: number;
  priceMax: number;
  limit: number;
  page: number;
  error?: string;
}

@Component({
  standalone: true,
  selector: 'app-products',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, RouterLinkActive],
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.css'],
})
export class ProductsComponent {
  private api = inject(StoreApiService);
  private store = inject(StoreService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  categories$ = this.api.getCategories().pipe(
    catchError(() => of([] as Category[]))
  );

  form = this.fb.nonNullable.group({
    title: [''],
    categoryId: [0],
    priceMin: [0],
    priceMax: [0],
    limit: [10],
  });

  vm$ = this.route.queryParamMap.pipe(
    map(q => ({
      title: q.get('title') ?? '',
      categoryId: Number(q.get('categoryId') ?? '0'),
      priceMin: Number(q.get('priceMin') ?? '0'),
      priceMax: Number(q.get('priceMax') ?? '0'),
      limit: Number(q.get('limit') ?? '10'),
      page: Number(q.get('page') ?? '1'),
    })),
    switchMap(state => {
      const offset = (state.page - 1) * state.limit;
      return this.api.getProducts({
        title: state.title || undefined,
        categoryId: state.categoryId || undefined,
        priceMin: state.priceMin || undefined,
        priceMax: state.priceMax || undefined,
        limit: state.limit,
        offset,
      }).pipe(
        map(items => ({
          items,
          offset,
          hasPrev: state.page > 1,
          hasNext: items.length === state.limit,
          ...state,
        }) as ProductsVM),
        catchError(err => of({
          items: [],
          offset,
          hasPrev: state.page > 1,
          hasNext: false,
          ...state,
          error: err?.message ?? 'Failed to load products',
        } as ProductsVM))
      );
    })
  );

  ngOnInit() {
    this.form.valueChanges.pipe(
      debounceTime(400),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      switchMap(val => this.router.navigate([], {
        relativeTo: this.route,
        queryParams: {
          title: val.title || null,
          categoryId: val.categoryId || null,
          priceMin: val.priceMin || null,
          priceMax: val.priceMax || null,
          limit: val.limit,
          page: 1,
        },
        queryParamsHandling: 'merge',
      }) as any)
    ).subscribe();

    const q = this.route.snapshot.queryParamMap;
    this.form.patchValue({
      title: q.get('title') ?? '',
      categoryId: Number(q.get('categoryId') ?? '0'),
      priceMin: Number(q.get('priceMin') ?? '0'),
      priceMax: Number(q.get('priceMax') ?? '0'),
      limit: Number(q.get('limit') ?? '10'),
    }, { emitEvent: false });
  }

  goPage(page: number) {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page },
      queryParamsHandling: 'merge',
    });
  }

  toggleFav(p: Product) { this.store.toggleFavorite(p); }
  addCart(p: Product) { this.store.addToCart(p); }
  isFav(id: number) { return this.store.isFavorite(id); }
}