import { Pipe, PipeTransform } from '@angular/core';
import { formatDistanceToNow } from 'date-fns';

@Pipe({
  standalone: false,
    name: 'timeAgo'
})
export class TimeAgoPipe implements PipeTransform {
    transform(value: Date | string | number): string {
        if (!value) return '';

        try {
            const date = typeof value === 'string' || typeof value === 'number'
                ? new Date(value)
                : value;

            return formatDistanceToNow(date, { addSuffix: true });
        } catch (error) {
            return '';
        }
    }
}
