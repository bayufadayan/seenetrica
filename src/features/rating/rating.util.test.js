import { describe, expect, it } from "vitest";
import { formatRating } from "../../utils/formatters";
import { calculateSuggestedRating, gradeForRating, RATING_GRADES, RATING_QUESTIONS } from "./rating.util";

describe("rating display and grades", () => {
  it("rounds down without changing the original value, including zero", () => {
    expect(formatRating(9.7, "detail")).toBe("9.7");
    expect(formatRating(9.7, "half")).toBe("9.5");
    expect(formatRating(9.9, "half")).toBe("9.5");
    expect(formatRating(9.9, "whole")).toBe("9");
    expect(formatRating(10, "whole")).toBe("10");
    expect(formatRating(0, "half")).toBe("0");
    expect(formatRating(null, "whole")).toBe("N/A");
  });
  it("maps each named option back to the same grade and respects the 9.5 boundary", () => {
    RATING_GRADES.forEach((grade) => expect(gradeForRating(grade.score)?.label).toBe(grade.label));
    expect(gradeForRating(9.49)?.label).toBe("Great");
    expect(gradeForRating(9.5)?.label).toBe("Absolute Cinema");
    expect(gradeForRating(7.99)?.label).toBe("Enjoyable");
    expect(gradeForRating(null)).toBeNull();
    expect(gradeForRating(-1)).toBeNull();
  });
});

describe("rating questionnaire", () => {
  it("waits for all five answers and gives the full 0–10 range", () => {
    expect(calculateSuggestedRating({})).toBeNull();
    const best = Object.fromEntries(RATING_QUESTIONS.map((q) => [q.id, 0]));
    const worst = Object.fromEntries(RATING_QUESTIONS.map((q) => [q.id, 4]));
    expect(calculateSuggestedRating(best)).toBe(10);
    expect(calculateSuggestedRating(worst)).toBe(0);
    expect(calculateSuggestedRating({ ...best, enjoyment: 4 })).toBe(7);
    expect(calculateSuggestedRating({ ...best, rewatch: 4 })).toBe(9);
  });
});
