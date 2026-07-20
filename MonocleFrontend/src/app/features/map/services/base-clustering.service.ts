import { Injectable } from '@angular/core';
import { v4 as createId } from 'uuid';

import { Barricade, Base, BaseType, Structure } from '../../../types/models';

interface Bounds {
  topRightX: number;
  topRightY: number;
  bottomLeftX: number;
  bottomLeftY: number;
}

@Injectable({ providedIn: 'root' })
export class BaseClusteringService {
  private readonly minimumDistance = 35;
  private readonly noGroupId = '0';

  cluster(barricades: Barricade[], structures: Structure[]): Base[] {
    const buildingsByGroup = this.groupBuildingsByGroup(barricades, structures);
    const bases = buildingsByGroup.flatMap(group => this.clusterGroup(group));

    return bases
      .map(base => ({ ...base, type: this.getBaseType(base) }))
      .filter(base => base.type !== BaseType.Invalid);
  }

  private groupBuildingsByGroup(barricades: Barricade[], structures: Structure[]): Base[] {
    const groups = new Map<string, Base>();

    const ensureGroup = (groupId: string): Base => {
      const current = groups.get(groupId);
      if (current) return current;

      const group: Base = {
        groupId,
        structures: [],
        barricades: [],
        position: { x: 0, y: 0, z: 0 },
        trackId: createId(),
      };
      groups.set(groupId, group);
      return group;
    };

    barricades.forEach(item => ensureGroup(item.groupId).barricades.push(item));
    structures.forEach(item => ensureGroup(item.groupId).structures.push(item));
    return [...groups.values()];
  }

  private clusterGroup(group: Base): Base[] {
    const clusters = new Map<Bounds, Base>();

    for (const structure of group.structures) {
      const point = { x: structure.position.z, y: structure.position.x };
      const matchingBounds = [...clusters.keys()].find(bounds => this.withinBounds(point, bounds));

      if (matchingBounds) {
        clusters.get(matchingBounds)?.structures.push(structure);
        continue;
      }

      const bounds: Bounds = {
        topRightX: point.x + this.minimumDistance,
        topRightY: point.y + this.minimumDistance,
        bottomLeftX: point.x - this.minimumDistance,
        bottomLeftY: point.y - this.minimumDistance,
      };
      const base: Base = {
        position: {
          x: (bounds.topRightY + bounds.bottomLeftY) / 2,
          y: structure.position.y,
          z: (bounds.topRightX + bounds.bottomLeftX) / 2,
        },
        structures: [structure],
        barricades: [],
        trackId: createId(),
        ...(structure.groupId === this.noGroupId
          ? { ownerId: structure.ownerId }
          : { groupId: structure.groupId }),
      };
      clusters.set(bounds, base);
    }

    for (const barricade of group.barricades) {
      const point = { x: barricade.position.z, y: barricade.position.x };
      const matchingBounds = [...clusters.keys()].find(bounds => this.withinBounds(point, bounds));
      if (matchingBounds) clusters.get(matchingBounds)?.barricades.push(barricade);
    }

    return [...clusters.values()];
  }

  private getBaseType(base: Base): BaseType {
    if (base.barricades.length <= 2 || base.structures.length <= 8) return BaseType.Invalid;
    if (base.barricades.length <= 10 && base.structures.length <= 25) return BaseType.Small;
    return BaseType.Large;
  }

  private withinBounds(point: { x: number; y: number }, bounds: Bounds): boolean {
    return point.x > bounds.bottomLeftX && point.x < bounds.topRightX
      && point.y > bounds.bottomLeftY && point.y < bounds.topRightY;
  }
}
