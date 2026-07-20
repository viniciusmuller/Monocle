import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  NgZone,
  OnDestroy,
  ViewEncapsulation,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import * as L from 'leaflet';

import { ActivityEvent } from '../features/incidents/models/activity-event';
import { Base, BaseType, Player, PlayerId, Position, ServerInfo, Vehicle } from '../types/models';
import { VehicleType } from '../types/enums';

type MarkerKind = 'players' | 'vehicles' | 'bases' | 'incidents';

@Component({
  selector: 'app-map',
  templateUrl: './map.component.html',
  styleUrl: './map.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapComponent implements AfterViewInit, OnDestroy {
  private readonly zone = inject(NgZone);

  readonly players = input<Player[] | undefined>([]);
  readonly vehicles = input<Vehicle[] | undefined>([]);
  readonly bases = input<Base[] | undefined>([]);
  readonly incidents = input<ActivityEvent[]>([]);
  readonly serverInfo = input<ServerInfo | null | undefined>(null);
  readonly mapImageUrl = input<string | null | undefined>(null);
  readonly selectedEntityId = input<string | null>(null);

  readonly onPlayerSelected = output<PlayerId>();
  readonly onVehicleSelected = output<string>();
  readonly onBaseSelected = output<string>();

  readonly visibility = signal<Record<MarkerKind, boolean>>({
    players: true,
    vehicles: true,
    bases: true,
    incidents: true,
  });
  readonly mapReady = signal(false);

  private map?: L.Map;
  private overlay?: L.ImageOverlay;
  private readonly markers: L.Marker[] = [];
  private meter = 1;

  constructor() {
    effect(() => {
      const ready = this.mapReady();
      const server = this.serverInfo();
      const imageUrl = this.mapImageUrl();
      if (ready && server && imageUrl) this.renderMap(server, imageUrl);
    });

    effect(() => {
      const ready = this.mapReady();
      const players = this.players() ?? [];
      const vehicles = this.vehicles() ?? [];
      const bases = this.bases() ?? [];
      const incidents = this.incidents();
      const visibility = this.visibility();
      const selected = this.selectedEntityId();
      if (ready) this.renderMarkers(players, vehicles, bases, incidents, visibility, selected);
    });
  }

  ngAfterViewInit(): void {
    this.map = L.map('monocle-game-map', {
      center: [0, 0],
      zoom: 1,
      minZoom: -1,
      maxZoom: 4,
      crs: L.CRS.Simple,
      attributionControl: false,
      zoomControl: true,
    });
    this.mapReady.set(true);
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  toggle(kind: MarkerKind): void {
    this.visibility.update(current => ({ ...current, [kind]: !current[kind] }));
  }

  private renderMap(server: ServerInfo, imageUrl: string): void {
    if (!this.map) return;
    this.overlay?.remove();
    const half = server.worldSize / 2;
    const bounds = L.latLngBounds([-half, -half], [half, half]);
    this.overlay = L.imageOverlay(imageUrl, bounds).addTo(this.map);
    this.meter = ((server.worldSize - server.borderSize) / server.worldSize) / 0.908;
    this.map.fitBounds(bounds, { animate: false });
  }

  private renderMarkers(
    players: Player[],
    vehicles: Vehicle[],
    bases: Base[],
    incidents: ActivityEvent[],
    visibility: Record<MarkerKind, boolean>,
    selectedId: string | null,
  ): void {
    if (!this.map) return;
    this.markers.splice(0).forEach(marker => marker.remove());

    if (visibility.players) {
      players.forEach(player => this.addMarker(
        player.position,
        this.createIcon('player', 'person', player.id === selectedId, player.health === 0),
        player.name,
        () => this.onPlayerSelected.emit(player.id),
      ));
    }

    if (visibility.vehicles) {
      vehicles.forEach(vehicle => this.addMarker(
        vehicle.position,
        this.createIcon('vehicle', this.vehicleGlyph(vehicle.type), vehicle.instanceId === selectedId),
        vehicle.name,
        () => this.onVehicleSelected.emit(vehicle.instanceId),
      ));
    }

    if (visibility.bases) {
      bases.forEach(base => this.addMarker(
        base.position,
        this.createIcon(base.type === BaseType.Large ? 'base-large' : 'base', 'home_work', base.trackId === selectedId),
        base.groupId ? `Base do grupo ${base.groupId}` : 'Base individual',
        () => this.onBaseSelected.emit(base.trackId),
      ));
    }

    if (visibility.incidents) {
      incidents.filter(event => event.position).forEach(event => this.addMarker(
        event.position!,
        this.createIcon('incident', 'crisis_alert', false),
        event.title,
      ));
    }
  }

  private addMarker(position: Position, icon: L.DivIcon, label: string, onClick?: () => void): void {
    if (!this.map) return;
    const [latitude, longitude] = this.positionToMapPosition(position);
    const marker = L.marker([latitude, longitude], {
      icon,
      title: label,
      alt: label,
      keyboard: true,
      riseOnHover: true,
    }).addTo(this.map);
    if (onClick) {
      marker.getElement()?.addEventListener('click', () => this.zone.run(onClick));
    }
    this.markers.push(marker);
  }

  private createIcon(kind: string, glyph: string, selected: boolean, muted = false): L.DivIcon {
    const className = ['map-entity-marker', `map-entity-marker--${kind}`, selected ? 'is-selected' : '', muted ? 'is-muted' : '']
      .filter(Boolean)
      .join(' ');
    return L.divIcon({
      className: 'map-entity-marker-container',
      html: `<span class="${className}"><span class="material-symbols-outlined" aria-hidden="true">${glyph}</span></span>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
  }

  private vehicleGlyph(type: VehicleType): string {
    switch (type) {
      case VehicleType.Boat: return 'sailing';
      case VehicleType.Helicopter: return 'helicopter';
      case VehicleType.Blimp: return 'air';
      case VehicleType.Plane: return 'flight';
      case VehicleType.Train: return 'train';
      default: return 'directions_car';
    }
  }

  private positionToMapPosition(position: Position): [number, number] {
    return [position.z * this.meter, position.x * this.meter];
  }
}
