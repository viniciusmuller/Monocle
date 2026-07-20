import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';

import { environment } from '../../environments/environment';
import { AuthenticationRequest } from '../types/requests';

@Component({
  selector: 'app-login-component',
  imports: [ReactiveFormsModule, MatIcon],
  templateUrl: './login-component.component.html',
  styleUrl: './login-component.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponentComponent {
  private readonly formBuilder = inject(FormBuilder);

  readonly isConnecting = input(false);
  readonly errorMessage = input<string | null>(null);
  readonly onSubmit = output<AuthenticationRequest>();
  readonly passwordVisible = signal(false);

  readonly loginForm = this.formBuilder.nonNullable.group({
    host: [environment.defaultHost, Validators.required],
    port: [environment.defaultPort, [Validators.required, Validators.min(1), Validators.max(65535)]],
    username: ['', Validators.required],
    password: ['', Validators.required],
    ssl: [environment.defaultSsl],
  });

  submit(): void {
    if (this.loginForm.invalid || this.isConnecting()) {
      this.loginForm.markAllAsTouched();
      return;
    }
    this.onSubmit.emit(this.loginForm.getRawValue());
  }
}
