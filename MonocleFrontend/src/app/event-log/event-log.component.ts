import { Component, Input, OnInit } from '@angular/core';
import { MonocleEvent } from '../types/models';
import { MatCard, MatCardTitle, MatCardContent } from '@angular/material/card';
import { MatList, MatListItem } from '@angular/material/list';
import { DatePipe } from '@angular/common';

@Component({
    selector: 'app-event-log',
    templateUrl: './event-log.component.html',
    styleUrls: ['./event-log.component.scss'],
    imports: [MatCard, MatCardTitle, MatCardContent, MatList, MatListItem, DatePipe]
})
export class EventLogComponent implements OnInit {
  @Input() events!: MonocleEvent[];

  constructor() { }
  ngOnInit(): void { }
}
