import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AuthenticationRequest } from '../types/requests';
import { environment } from 'src/environments/environment';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatButton } from '@angular/material/button';

@Component({
    selector: 'app-login-component',
    templateUrl: './login-component.component.html',
    styleUrls: ['./login-component.component.scss'],
    imports: [FormsModule, ReactiveFormsModule, MatFormField, MatLabel, MatInput, MatCheckbox, MatButton]
})
export class LoginComponentComponent implements OnInit {
  loginForm!: FormGroup;

  @Output() onSubmit = new EventEmitter<AuthenticationRequest>();

  constructor(private formBuilder: FormBuilder) { }

  ngOnInit(): void {
    // Connection fields default from environment config; credentials always start empty
    // so no secret is ever baked into the shipped bundle.
    this.loginForm = this.formBuilder.group({
      host: [environment.defaultHost, [Validators.required]],
      port: [environment.defaultPort, [Validators.required]],
      username: ['', [Validators.required]],
      password: ['', [Validators.required]],
      ssl: environment.defaultSsl,
    })
  }

  submit() {
    if (!this.loginForm.valid) {
      return;
    }

    this.onSubmit.emit(this.loginForm.value);
  }
}
