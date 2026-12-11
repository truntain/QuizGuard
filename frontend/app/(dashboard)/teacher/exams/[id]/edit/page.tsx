'use client';

import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { ExamEditor } from '@/components/exams/ExamEditor';

export default function EditExamPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <EditExamPageContent />
    </Suspense>
  );
}

function EditExamPageContent() {
  const params = useParams<{ id: string }>();
  const examId = Number(params.id);
  return <ExamEditor examId={examId} />;
}
