// โลโก้รูป "ป้าย tag" (เหมือน git tag / ป้ายพัสดุ) สื่อถึงการ release
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden
      className={className}
    >
      <path
        d="M4 9.5A3.5 3.5 0 0 1 7.5 6h11.1c.9 0 1.8.4 2.5 1l7.1 7.1a3.5 3.5 0 0 1 0 4.9l-7.1 7.1c-.7.6-1.6 1-2.5 1H7.5A3.5 3.5 0 0 1 4 23.5z"
        fill="var(--color-marigold)"
      />
      <circle cx="21" cy="16.5" r="2.4" fill="var(--color-ink)" />
      <path d="M9 13h7M9 17h5M9 21h7" stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
