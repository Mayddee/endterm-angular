import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  standalone: true,
  selector: 'app-signup',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.css'],
})
export class SignupComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  
  error = '';
  loading = false;
  
  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    repeat: ['', Validators.required],
  });

  async submit() {
    this.error = '';
    this.loading = true;
    
    if (this.form.invalid) {
      this.error = 'Please fill all fields correctly';
      this.loading = false;
      return;
    }
    
    if (this.form.value.password !== this.form.value.repeat) {
      this.error = 'Passwords do not match';
      this.loading = false;
      return;
    }

    try {
      await this.auth.signup(
        this.form.value.email!,
        this.form.value.password!
      );
      await this.router.navigateByUrl('/profile');
    } catch (e: any) {
      console.error('Signup error:', e);
      this.error = e?.message ?? 'Signup failed. Please try again.';
    } finally {
      this.loading = false;
    }
  }
}