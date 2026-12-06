export default function TrophyIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M19 14H9v7c0 7 5 11 12 12M45 14h10v7c0 7-5 11-12 12" stroke="#1b1b1f" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 9h26v12c0 9-5.8 16-13 16s-13-7-13-16V9Z" fill="#ffd23f" stroke="#1b1b1f" strokeWidth="4" strokeLinejoin="round" />
      <path d="m32 16 2 4h4l-3 3 1 4-4-2-4 2 1-4-3-3h4l2-4Z" fill="#ff5a5f" stroke="#1b1b1f" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M28 37v10h8V37M22 47h20l4 7H18l4-7Z" fill="#ff5a5f" stroke="#1b1b1f" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}
