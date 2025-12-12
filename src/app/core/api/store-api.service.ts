import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Category, Product } from './models';

@Injectable({ providedIn: 'root' })
export class StoreApiService {
  private baseUrl = 'https://api.escuelajs.co/api/v1';

  constructor(private http: HttpClient) {}

  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.baseUrl}/categories`);
  }

  getProducts(filters: {
    title?: string;
    categoryId?: number;
    priceMin?: number;
    priceMax?: number;
    limit: number;
    offset: number;
  }): Observable<Product[]> {
    let params = new HttpParams()
      .set('limit', String(filters.limit))
      .set('offset', String(filters.offset));

    if (filters.title) params = params.set('title', filters.title);
    if (filters.categoryId) params = params.set('categoryId', String(filters.categoryId));
    if (filters.priceMin != null) params = params.set('price_min', String(filters.priceMin));
    if (filters.priceMax != null) params = params.set('price_max', String(filters.priceMax));

    return this.http.get<Product[]>(`${this.baseUrl}/products`, { params });
  }

  getProductBySlug(slug: string): Observable<Product> {
    return this.http.get<Product>(`${this.baseUrl}/products/slug/${encodeURIComponent(slug)}`);
  }
}
