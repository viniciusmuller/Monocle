import { Component, Input, OnInit } from '@angular/core';
import { ServerInfo } from '../types/models';
import { WebsocketService } from '../services/websocket.service';
import { MatCard, MatCardTitle } from '@angular/material/card';

import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatIcon } from '@angular/material/icon';
import { MatButton, MatIconButton } from '@angular/material/button';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-server-details',
    templateUrl: './server-details.component.html',
    styleUrls: ['./server-details.component.scss'],
    imports: [MatCard, MatCardTitle, MatProgressSpinner, MatIcon, MatButton, FormsModule, MatIconButton]
})
export class ServerDetailsComponent implements OnInit {
  @Input() totalPlayers: number = 0;
  @Input() serverInfo?: ServerInfo;

  padTimeUnit(unit: number): string {
    return unit.toString().padStart(2, '0');
  }

  constructor(private websocketService: WebsocketService) { }
  ngOnInit(): void { }

  customTimeString: string = '12:00';

  setDawn() {
    this.websocketService.setServerTime(360); // 6:00 AM
  }

  setNoon() {
    this.websocketService.setServerTime(720); // 12:00 PM
  }

  setDusk() {
    this.websocketService.setServerTime(1080); // 6:00 PM
  }

  setMidnight() {
    this.websocketService.setServerTime(0); // 12:00 AM
  }

  setCustomTime() {
    // Parse HH:MM format
    const parts = this.customTimeString.split(':');
    if (parts.length === 2) {
      const hours = parseInt(parts[0], 10);
      const minutes = parseInt(parts[1], 10);
      if (!isNaN(hours) && !isNaN(minutes) && hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60) {
        const timeInMinutes = (hours * 60) + minutes;
        this.websocketService.setServerTime(timeInMinutes);
      }
    }
  }

  getTimeIcon(): string {
    if (!this.serverInfo?.gameTime) return 'schedule';
    const hours = this.serverInfo.gameTime.hours;

    if (hours >= 6 && hours < 12) return 'wb_sunny'; // Morning
    if (hours >= 12 && hours < 18) return 'wb_sunny'; // Afternoon
    if (hours >= 18 && hours < 21) return 'wb_twilight'; // Evening
    return 'nightlight'; // Night
  }
}
