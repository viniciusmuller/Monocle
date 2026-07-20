import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { Vehicle } from '../types/models';

import { MatCard, MatCardTitle, MatCardSubtitle, MatCardContent } from '@angular/material/card';
import { MatButton } from '@angular/material/button';

@Component({
    selector: 'app-vehicle',
    templateUrl: './vehicle.component.html',
    styleUrls: ['./vehicle.component.scss'],
    imports: [MatCard, MatCardTitle, MatCardSubtitle, MatCardContent, MatButton]
})
export class VehicleComponent implements OnInit {
  @Input() vehicle?: Vehicle;
  @Input() userCanAdminister?: boolean;
  @Output() onEmitDestroy = new EventEmitter<Vehicle>();

  round(number: number): number {
    return Math.round(number)
  }

  emitDestroy() {
    this.onEmitDestroy.emit(this.vehicle);
  }

  constructor() { }
  ngOnInit(): void { }
}
