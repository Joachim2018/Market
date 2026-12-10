export default function SuccessPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 text-center">
      <div className="max-w-md rounded-[4px] bg-paper-100 p-10 text-ink-900">
        <div className="mb-4 font-display text-2xl font-semibold">Payment received</div>
        <p className="text-[14px] leading-relaxed text-ink-700">
          Check your email for your download links. If nothing arrives in a few
          minutes, check spam, or reply to the confirmation email for help.
        </p>
        <a
          href="/"
          className="mt-6 inline-block rounded-[3px] bg-ink-900 px-5 py-2.5 text-sm font-semibold text-paper-100"
        >
          Back to TableiT
        </a>
      </div>
    </main>
  );
}
