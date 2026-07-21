import { TimeAgoPipe } from './time-ago.pipe';

describe('TimeAgoPipe', () => {
  const pipe = new TimeAgoPipe();

  it('formats relative dates in Portuguese', () => {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    expect(pipe.transform(oneHourAgo)).toContain('há cerca de 1 hora');
  });

  it('treats ISO timestamps without an offset as UTC', () => {
    const utcDate = new Date(Date.now() - 5 * 60 * 1000);
    const utcWithoutSuffix = utcDate.toISOString().replace(/Z$/, '');

    expect(pipe.transform(utcWithoutSuffix)).toContain('há');
  });
});
