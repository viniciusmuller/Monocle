import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogTitle, MatDialogContent, MatDialogActions } from '@angular/material/dialog';
import { WebsocketService } from 'src/app/services/websocket.service';
import { Player, VehicleAssetInfo } from 'src/app/types/models';
import { CdkScrollable } from '@angular/cdk/scrolling';

import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatSelect, MatOption } from '@angular/material/select';
import { FormsModule } from '@angular/forms';
import { MatInput } from '@angular/material/input';
import { MatIcon } from '@angular/material/icon';
import { MatButton } from '@angular/material/button';

export interface SpawnVehicleDialogData {
    player: Player;
    allPlayers: Player[];
}

@Component({
    selector: 'app-spawn-vehicle-dialog',
    templateUrl: './spawn-vehicle-dialog.component.html',
    styleUrls: ['./spawn-vehicle-dialog.component.scss'],
    imports: [MatDialogTitle, CdkScrollable, MatDialogContent, MatProgressSpinner, MatFormField, MatLabel, MatSelect, FormsModule, MatOption, MatInput, MatIcon, MatSuffix, MatDialogActions, MatButton]
})
export class SpawnVehicleDialogComponent implements OnInit {
    vehicleId: number = 0;
    allVehicles: VehicleAssetInfo[] = [];
    filteredVehicles: VehicleAssetInfo[] = [];
    searchText: string = '';
    selectedVehicle: VehicleAssetInfo | null = null;
    targetPlayerId: string = '';
    loading: boolean = true;

    constructor(
        public dialogRef: MatDialogRef<SpawnVehicleDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: SpawnVehicleDialogData,
        private websocketService: WebsocketService
    ) { }

    ngOnInit(): void {
        // Set default target to current player
        this.targetPlayerId = this.data.player.id;

        // Fetch vehicle list from backend
        this.websocketService.getAllVehicles();
        this.websocketService.onGetAllVehicles.subscribe(vehicles => {
            this.allVehicles = vehicles;
            this.filteredVehicles = vehicles;
            this.loading = false;
        });
    }

    filterVehicles(): void {
        const search = this.searchText.toLowerCase().trim();
        if (!search) {
            this.filteredVehicles = this.allVehicles;
        } else {
            this.filteredVehicles = this.allVehicles.filter(vehicle =>
                vehicle.vehicleName.toLowerCase().includes(search) ||
                vehicle.name.toLowerCase().includes(search) ||
                vehicle.id.toString().includes(search)
            );
        }
    }

    selectVehicle(vehicle: VehicleAssetInfo): void {
        this.selectedVehicle = vehicle;
        this.vehicleId = vehicle.id;
    }

    onNoClick(): void {
        this.dialogRef.close();
    }

    spawnVehicle(): void {
        if (this.vehicleId > 0 && this.targetPlayerId) {
            this.websocketService.spawnVehicle(this.targetPlayerId, this.vehicleId);
            this.dialogRef.close();
        }
    }
}
