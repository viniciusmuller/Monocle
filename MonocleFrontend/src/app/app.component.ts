import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ServerDashboardComponent } from './server-dashboard/server-dashboard.component';

@Component({
  selector: 'app-root',
  imports: [ServerDashboardComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  title = 'MonocleFrontend';
}
