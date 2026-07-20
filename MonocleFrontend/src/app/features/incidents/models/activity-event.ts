import { Position } from '../../../types/models';

export type ActivityKind = 'raid' | 'combat' | 'death' | 'join' | 'leave';
export type ActivitySeverity = 'critical' | 'warning' | 'info' | 'success';

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  severity: ActivitySeverity;
  title: string;
  detail: string;
  occurredAt: Date;
  position?: Position;
}
