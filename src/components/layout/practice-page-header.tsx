export default function PracticePageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-[#062349] via-[#154b88] to-[#2166c2] px-6 py-7 text-white shadow-sm sm:px-8 sm:py-8">
      <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200">
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-teal-300" />
        {eyebrow}
      </p>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-200 sm:text-base">{description}</p>
    </header>
  );
}
