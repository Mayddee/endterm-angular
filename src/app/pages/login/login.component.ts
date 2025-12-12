import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  standalone: true,
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  
  error = '';
  loading = false;
  
  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  async submit() {
    this.error = '';
    this.loading = true;
    
    if (this.form.invalid) {
      this.error = 'Please fill all fields correctly';
      this.loading = false;
      return;
    }

    try {
      await this.auth.login(
        this.form.value.email!,
        this.form.value.password!
      );
      await this.router.navigateByUrl('/profile');
    } catch (e: any) {
      console.error('Login error:', e);
      this.error = e?.message ?? 'Login failed. Please check your credentials.';
    } finally {
      this.loading = false;
    }
  }
}