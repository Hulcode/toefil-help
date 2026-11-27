import { getAssessmentPercentage } from "@/services/scoring/assessment-mark";

export default function AssessmentMark({
  score,
  maxScore,
  label = "Your mark",
}: {
  score: number;
  maxScore: number;
  label?: string;
}) {
  const percentage = getAssessmentPercentage(score, maxScore);

  return (
    <div aria-label={label} className="rounded-xl border border-white/15 bg-white/10 p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-cyan-100">{label}</p>
      {percentage === null ? (
        <p className="mt-2 text-sm text-slate-200">No automatically scored questions in this section.</p>
      ) : (
        <>
          <p className="mt-1 text-2xl font-extrabold text-white">
            {score} / {maxScore}
            <span className="ml-2 text-lg font-bold text-cyan-100">({percentage}%)</span>
          </p>
          <div
            aria-label={`${percentage}%`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={percentage}
            className="mt-3 h-2 overflow-hidden rounded-full bg-white/20"
            role="progressbar"
          >
            <div className="h-full rounded-full bg-cyan-300" style={{ width: `${percentage}%` }} />
          </div>
        </>
      )}
    </div>
  );
}
