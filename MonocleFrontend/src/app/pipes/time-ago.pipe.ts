import { Pipe, PipeTransform } from '@angular/core';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

@Pipe({ name: 'timeAgo' })
export class TimeAgoPipe implements PipeTransform {
    transform(value: Date | string | number): string {
        if (!value) return '';

        try {
            const normalizedValue = typeof value === 'string' && !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)
                ? `${value}Z`
                : value;
            const date = typeof normalizedValue === 'string' || typeof normalizedValue === 'number'
                ? new Date(normalizedValue)
                : normalizedValue;

            return formatDistanceToNow(date, { addSuffix: true, locale: ptBR });
        } catch (error) {
            return '';
        }
    }
}
