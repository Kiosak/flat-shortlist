import { redirect } from 'next/navigation';
import { CalendarPlanner } from '@/features/calendar/components/CalendarPlanner';
import { adminAuthService } from '@/server/auth/admin';
import { calendarRepository } from '@/server/db/calendar.repository';
import { apartmentService } from '@/server/services/apartment.service';

export default async function CalendarPage() {
  if (!(await adminAuthService.isAdmin())) {
    redirect('/');
  }
  const [events, apartments] = await Promise.all([
    calendarRepository.findAll(),
    apartmentService.listSummaries(),
  ]);
  return <CalendarPlanner initialEvents={events} apartments={apartments} />;
}
