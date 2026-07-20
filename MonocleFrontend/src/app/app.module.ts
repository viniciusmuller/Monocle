import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

// Material Modules
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatListModule } from '@angular/material/list';
import { MatCardModule } from '@angular/material/card';
import { MatDialogModule } from '@angular/material/dialog';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';

// Components
import { ServerDashboardComponent } from './server-dashboard/server-dashboard.component';
import { LoginComponentComponent } from './login-component/login-component.component';
import { PlayersDisplayComponent } from './players-display/players-display.component';
import { ServerDetailsComponent } from './server-details/server-details.component';
import { PlayerComponent } from './player/player.component';
import { ChatComponent } from './chat/chat.component';
import { EventLogComponent } from './event-log/event-log.component';
import { PlayerInventoryComponent } from './player-inventory/player-inventory.component';
import { ItemComponent } from './item/item.component';
import { PlayerEquipmentComponent } from './player-equipment/player-equipment.component';
import { MapComponent } from './map/map.component';
import { VehicleComponent } from './vehicle/vehicle.component';
import { BaseComponent } from './base/base.component';
import { BarricadeComponent } from './barricade/barricade.component';
import { StructureComponent } from './structure/structure.component';
import { ScreenshotDialogComponent } from './screenshot-dialog/screenshot-dialog.component';
import { ConfirmDialogComponent } from './confirm-dialog/confirm-dialog.component';
import { GiftItemsDialogComponent } from './components/gift-items-dialog/gift-items-dialog.component';
import { TeleportDialogComponent } from './components/teleport-dialog/teleport-dialog.component';
import { BroadcastDialogComponent } from './components/broadcast-dialog/broadcast-dialog.component';
import { SpawnVehicleDialogComponent } from './components/spawn-vehicle-dialog/spawn-vehicle-dialog.component';
import { AuditLogDialogComponent } from './components/audit-log-dialog/audit-log-dialog.component';
import { CombatLogDialogComponent } from './components/combat-log-dialog/combat-log-dialog.component';
import { EconomyDialogComponent } from './components/economy-dialog/economy-dialog.component';

// Pipes
import { TimeAgoPipe } from './pipes/time-ago.pipe';

// Services
import { WebsocketService } from './services/websocket.service';

@NgModule({
  declarations: [
    AppComponent,
    ServerDashboardComponent,
    LoginComponentComponent,
    PlayersDisplayComponent,
    ServerDetailsComponent,
    PlayerComponent,
    ChatComponent,
    EventLogComponent,
    PlayerInventoryComponent,
    ItemComponent,
    PlayerEquipmentComponent,
    MapComponent,
    VehicleComponent,
    BaseComponent,
    BarricadeComponent,
    StructureComponent,
    ScreenshotDialogComponent,
    ConfirmDialogComponent,
    GiftItemsDialogComponent,
    TeleportDialogComponent,
    BroadcastDialogComponent,
    SpawnVehicleDialogComponent,
    AuditLogDialogComponent,
    CombatLogDialogComponent,
    EconomyDialogComponent,
    TimeAgoPipe,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    BrowserAnimationsModule,
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatExpansionModule,
    MatListModule,
    MatCardModule,
    MatCheckboxModule,
    MatDialogModule,
    MatSnackBarModule,
    MatRadioModule,
    MatSelectModule,
    MatIconModule,
  ],
  providers: [WebsocketService],
  bootstrap: [AppComponent]
})
export class AppModule { }
