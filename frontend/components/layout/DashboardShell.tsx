'use client';

import { ReactNode } from 'react';
import { AdminShell, StudentShell, TeacherShell } from './RoleShells';

interface DashboardShellProps {
  role?: 'student' | 'teacher' | 'admin';
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function DashboardShell({
  role = 'teacher',
  title,
  subtitle,
  actions,
  children,
}: DashboardShellProps) {
  if (role === 'student') {
    return (
      <StudentShell title={title} subtitle={subtitle} actions={actions}>
        {children}
      </StudentShell>
    );
  }
  if (role === 'admin') {
    return (
      <AdminShell title={title} subtitle={subtitle} actions={actions}>
        {children}
      </AdminShell>
    );
  }
  return (
    <TeacherShell title={title} subtitle={subtitle} actions={actions}>
      {children}
    </TeacherShell>
  );
}
