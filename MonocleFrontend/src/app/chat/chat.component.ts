import { Component, Input, OnInit } from '@angular/core';
import { PlayerMessage } from '../types/models';
import { MatCard, MatCardTitle, MatCardContent } from '@angular/material/card';
import { MatList, MatListItem } from '@angular/material/list';
import { DatePipe } from '@angular/common';

@Component({
    selector: 'app-chat',
    templateUrl: './chat.component.html',
    styleUrls: ['./chat.component.scss'],
    imports: [MatCard, MatCardTitle, MatCardContent, MatList, MatListItem, DatePipe]
})
export class ChatComponent implements OnInit {
  @Input() messages!: PlayerMessage[]

  constructor() { }
  ngOnInit(): void { }
}
