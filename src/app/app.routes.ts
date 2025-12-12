import { Routes } from "@angular/router";
import { HomeComponent } from "./pages/home/home.component";
import { LoginComponent } from "./pages/login/login.component";
import { SignupComponent } from "./pages/signup/signup.component";
import { ProfileComponent } from "./pages/profile/profile.component";
import { authGuard } from "./core/auth/auth.guard";

import { ProductsComponent } from "./pages/products/products.component";
import { ProductDetailsComponent } from "./pages/product-details/product-details.component";
import { FavoritesComponent } from "./pages/favorites/favorites.component";
import { CartComponent } from "./pages/cart/cart.component";
import { DashboardComponent } from "./pages/dashboard/dashboard.component";

export const routes: Routes = [
  { path: "", component: HomeComponent },
  // Auth
  { path: "login", component: LoginComponent },
  { path: "signup", component: SignupComponent },
  // Protected pages
  { path: "profile", component: ProfileComponent, canActivate: [authGuard] },
  { path: "dashboard", component: DashboardComponent, canActivate: [authGuard] },
  // Store
  { path: "products", component: ProductsComponent },
  { path: "products/:slug", component: ProductDetailsComponent },
  { path: "favorites", component: FavoritesComponent, canActivate: [authGuard] },
{ path: "cart", component: CartComponent, canActivate: [authGuard] },

  { path: "**", redirectTo: "" },
];
