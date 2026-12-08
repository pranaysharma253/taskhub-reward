/** Admin-only view of a submission's proof screenshot (the API route enforces admin access). */
export function ScreenshotThumb({ submissionId }: { submissionId: string }) {
  const src = `/api/admin/submissions/${submissionId}/screenshot`;
  return <a href={src} target="_blank" rel="noreferrer" className="mt-3 inline-block">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={src} alt="Submitted proof screenshot" loading="lazy" className="max-h-64 w-auto max-w-full rounded-lg border border-slate-700"/>
    <span className="mt-1 block text-xs text-violet-300 underline">Open full size</span>
  </a>;
}
