import { Component, inject, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser, AsyncPipe, NgIf } from '@angular/common';
import { AuthService } from '../../core/auth/auth.service';
import { take } from 'rxjs/operators';

@Component({
  standalone: true,
  selector: 'app-profile',
  imports: [AsyncPipe, NgIf],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css'],
})
export class ProfileComponent {
  auth = inject(AuthService);
  user$ = this.auth.user$;
  photoUrl: string | null = null;
  private isBrowser: boolean;
  uploading = false;
  uploadProgress = 0;

  constructor(@Inject(PLATFORM_ID) platformId: Object) {
    this.isBrowser = isPlatformBrowser(platformId);
    
    if (this.isBrowser) {
      this.loadUserPhoto();
    }
  }

  private async loadUserPhoto() {
    try {
      const { getFirestore, doc, getDoc } = await import('firebase/firestore');
      
      this.auth.user$.pipe(take(1)).subscribe(async user => {
        if (!user) return;
        
        const firestore = getFirestore();
        const ref = doc(firestore, `users/${user.uid}`);
        const snap = await getDoc(ref);
        
        if (snap.exists()) {
          this.photoUrl = snap.data()['photoUrl'] ?? null;
        }
      });
    } catch (error) {
      console.error('Failed to load user photo:', error);
    }
  }

  async onFileChange(event: Event) {
    if (!this.isBrowser) return;
    
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    
    const file = input.files[0];
    
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB');
      return;
    }

    this.uploading = true;
    this.uploadProgress = 0;

    try {
      const compressedBlob = await this.compressImage(file);
      
      this.uploadProgress = 50;

      const base64 = await this.blobToBase64(compressedBlob);
      
      this.uploadProgress = 75;

      // Save to Firestore
      const user = await this.auth.user$.pipe(take(1)).toPromise();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const { getFirestore, doc, setDoc } = await import('firebase/firestore');
      const firestore = getFirestore();
      
      await setDoc(
        doc(firestore, `users/${user.uid}`),
        { photoUrl: base64 },
        { merge: true }
      );
      
      this.photoUrl = base64;
      this.uploadProgress = 100;
      
      setTimeout(() => {
        this.uploading = false;
        this.uploadProgress = 0;
      }, 500);
      
    } catch (error) {
      console.error('Failed to upload photo:', error);
      alert('Failed to upload photo. Please try again.');
      this.uploading = false;
      this.uploadProgress = 0;
    }
  }

  private compressImage(file: File): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const img = new Image();
        img.src = e.target?.result as string;
        
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          
          if (!ctx) {
            reject(new Error('Failed to get canvas context'));
            return;
          }

          // Calculate new dimensions (max 800x800)
          let width = img.width;
          let height = img.height;
          const maxSize = 800;

          if (width > height) {
            if (width > maxSize) {
              height = (height * maxSize) / width;
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = (width * maxSize) / height;
              height = maxSize;
            }
          }

          canvas.width = width;
          canvas.height = height;

          // Draw and compress
          ctx.drawImage(img, 0, 0, width, height);
          
          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error('Failed to compress image'));
              }
            },
            'image/jpeg',
            0.8 // 80% quality
          );
        };
        
        img.onerror = () => reject(new Error('Failed to load image'));
      };
      
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  private blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
}