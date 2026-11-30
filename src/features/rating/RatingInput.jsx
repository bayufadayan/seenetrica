import { useId, useState } from "react";
import { calculateSuggestedRating, gradeForRating, RATING_GRADES, RATING_QUESTIONS } from "./rating.util";
import "./rating.css";

export function RatingInput({ value, onChange, label = "Your rating", hint, disabled = false }) {
  const id = useId();
  const [method, setMethod] = useState("number");
  const [answers, setAnswers] = useState({});
  const [step, setStep] = useState(0);
  const suggested = calculateSuggestedRating(answers);
  const question = RATING_QUESTIONS[step];
  const currentValue = value ?? "";
  const grade = gradeForRating(currentValue);
  const matchingGrade = RATING_GRADES.find((item) => String(item.score) === String(currentValue));

  return <div className="rating-input is-full">
    <fieldset className="rating-method" disabled={disabled}>
      <legend>{label} <span>(optional, 0–10)</span></legend>
      {[["number", "By number"], ["grade", "By name"], ["questions", "Help me rate"]].map(([key, name]) => <label className={`rating-method-option ${method === key ? "is-selected" : ""}`} key={key}>
        <input type="radio" name={`${id}-method`} value={key} checked={method === key} onChange={() => setMethod(key)} />{name}
      </label>)}
    </fieldset>
    {hint && <p className="rating-input-hint">{hint}</p>}
    {method === "number" && <label className="form-field rating-number-field"><span>Rating (0–10)</span><input type="number" min="0" max="10" step="0.1" value={currentValue} disabled={disabled} onChange={(event) => onChange(event.target.value)} placeholder="e.g. 8.5" /></label>}
    {method === "grade" && <div className="rating-grade-field">
      <label className="form-field"><span>How did it feel?</span><select value={matchingGrade ? String(matchingGrade.score) : ""} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
        <option value="">Choose a rating</option>{RATING_GRADES.map((item) => <option key={item.label} value={item.score}>{item.label} · {item.score}/10</option>)}
      </select></label>
      {currentValue !== "" && !matchingGrade && <p className="rating-input-hint">Current rating: {currentValue}/10{grade ? ` · ${grade.label}` : ""}. Choose a name to change it.</p>}
    </div>}
    {method === "questions" && <div className="rating-questionnaire">
      <div className="rating-question-header"><span>QUESTION {step + 1} / {RATING_QUESTIONS.length}</span><span>About your experience</span></div>
      <fieldset disabled={disabled} className="rating-question-options"><legend>{question.label}</legend>
        {question.options.map((option, index) => <label key={option} className={answers[question.id] === index ? "is-selected" : ""}><input type="radio" name={`${id}-${question.id}`} checked={answers[question.id] === index} onChange={() => setAnswers((current) => ({ ...current, [question.id]: index }))} />{option}</label>)}
      </fieldset>
      <div className="rating-question-actions"><button type="button" className="text-button" disabled={disabled || step === 0} onClick={() => setStep(step - 1)}>Previous</button><button type="button" className="secondary-button" disabled={disabled || step === RATING_QUESTIONS.length - 1 || answers[question.id] === undefined} onClick={() => setStep(step + 1)}>Next</button></div>
      {suggested !== null && <div className="rating-suggestion" role="status"><div><span>YOUR SUGGESTED RATING</span><strong>{suggested} <small>/ 10</small></strong><p>{gradeForRating(suggested)?.label}</p></div><button type="button" className="primary-button" disabled={disabled} onClick={() => { onChange(String(suggested)); setMethod("number"); }}>Use this rating</button></div>}
      <p className="rating-input-hint">Your current rating {currentValue === "" ? "is empty" : `is ${currentValue}/10`}. Apply the suggestion to change it.</p>
    </div>}
    {currentValue !== "" && <button type="button" className="text-button rating-clear" disabled={disabled} onClick={() => onChange("")}>Clear rating</button>}
  </div>;
}
