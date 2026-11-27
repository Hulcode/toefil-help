type Option = { id: string; text: string };

export default function MultipleChoiceOptions({
  options,
  name,
  selectedOptionId,
  onChange,
  legend,
  disabled = false,
  variant = "practice",
  spacing = "standard",
}: {
  options: Option[];
  name: string;
  selectedOptionId: string;
  onChange: (optionId: string) => void;
  legend: string;
  disabled?: boolean;
  variant?: "practice" | "exam";
  spacing?: "compact" | "standard";
}) {
  const isExam = variant === "exam";

  return (
    <fieldset
      className={
        isExam
          ? "mt-5 space-y-2.5"
          : spacing === "compact"
            ? "mt-3 grid gap-2"
            : "mt-4 grid gap-2"
      }
      disabled={disabled}
    >
      <legend className="sr-only">{legend}</legend>
      {options.map((option, index) => {
        const selected = selectedOptionId === option.id;
        const optionClassName = isExam
          ? selected
            ? "border-blue-600 bg-blue-50"
            : "border-slate-200 hover:bg-slate-50"
          : selected
            ? "border-blue-500 bg-blue-50 text-slate-900"
            : "border-slate-200 text-slate-700 hover:border-blue-200 hover:bg-slate-50";

        return (
          <label
            className={`flex cursor-pointer items-start gap-3 border p-3.5 ${
              isExam
                ? `rounded-lg transition-colors ${optionClassName}`
                : `rounded-xl text-sm leading-5 transition ${optionClassName}`
            }`}
            key={option.id}
          >
            <input
              checked={selected}
              className={`mt-1${isExam ? "" : " accent-blue-600"}`}
              name={name}
              onChange={() => onChange(option.id)}
              type="radio"
              value={option.id}
            />
            <span>
              <span className={`mr-2 font-semibold ${isExam ? "" : "text-slate-400"}`}>
                {String.fromCharCode(65 + index)}.
              </span>
              {option.text}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
