import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthenticationRequest } from '../types/requests';
import { environment } from 'src/environments/environment';

@Component({
  standalone: false,
  selector: 'app-login-component',
  templateUrl: './login-component.component.html',
  styleUrls: ['./login-component.component.scss']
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
