import { TestBed } from '@angular/core/testing';

import { Barricade, BaseType, Structure } from '../../../types/models';
import { BaseClusteringService } from './base-clustering.service';

describe('BaseClusteringService', () => {
  let service: BaseClusteringService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(BaseClusteringService);
  });

  it('groups nearby buildings into a valid small base', () => {
    const structures: Structure[] = Array.from({ length: 9 }, (_, index) => ({
      id: index,
      name: `Structure ${index}`,
      health: 100,
      position: { x: index, y: 0, z: index },
      groupId: 'group-a',
      ownerId: 'owner-a',
      instanceId: `structure-${index}`,
    }));
    const barricades: Barricade[] = Array.from({ length: 3 }, (_, index) => ({
      id: index,
      name: `Barricade ${index}`,
      health: 100,
      position: { x: index, y: 0, z: index },
      groupId: 'group-a',
      ownerId: 'owner-a',
      instanceId: `barricade-${index}`,
    }));

    const result = service.cluster(barricades, structures);

    expect(result.length).toBe(1);
    expect(result[0].type).toBe(BaseType.Small);
    expect(result[0].structures.length).toBe(9);
    expect(result[0].barricades.length).toBe(3);
  });

  it('does not surface clusters below the base threshold', () => {
    const structures: Structure[] = [{
      id: 1,
      name: 'Wall',
      health: 100,
      position: { x: 0, y: 0, z: 0 },
      groupId: 'group-a',
      ownerId: 'owner-a',
      instanceId: 'structure-1',
    }];

    expect(service.cluster([], structures)).toEqual([]);
  });
});
