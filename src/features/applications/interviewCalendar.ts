type InterviewEvent = { id: number; scheduledStart: string; title: string; details?: string | null };

const textValue = (value: string) => value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n')
  .replace(/;/g, '\\;').replace(/,/g, '\\,');

const dateValue = (value: Date) => value.toISOString().replace(/[-:]|\.\d{3}/g, '');

function foldLine(line: string): string {
  const encoder = new TextEncoder();
  let result = '';
  let length = 0;
  for (const character of line) {
    const bytes = encoder.encode(character).length;
    if (length + bytes > 75) {
      result += '\r\n ';
      length = 1;
    }
    result += character;
    length += bytes;
  }
  return result;
}

export function buildInterviewCalendar(event: InterviewEvent, now = new Date()): string | null {
  const start = new Date(event.scheduledStart);
  if (!Number.isFinite(start.getTime())) return null;
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CareerConnect//Recruiting//EN', 'BEGIN:VEVENT',
    `UID:interview-${event.id}@careerconnect`,
    `DTSTAMP:${dateValue(now)}`,
    `DTSTART:${dateValue(start)}`,
    `SUMMARY:${textValue(event.title)}`,
    ...(event.details ? [`DESCRIPTION:${textValue(event.details)}`] : []),
    'END:VEVENT', 'END:VCALENDAR', '',
  ];
  return lines.map(foldLine).join('\r\n');
}

export function downloadInterviewCalendar(event: InterviewEvent) {
  const contents = buildInterviewCalendar(event);
  if (!contents) return;
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `careerconnect-interview-${event.id}.ics`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
