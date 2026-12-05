import { describe, it, expect } from "vitest";
import { MockApiClient } from "@/lib/api/mock-api-client";
import { TRACKS, QUIZ_CONFIG } from "@/lib/data/mock-data";
import { QUIZ_BANKS } from "@devpulse/curriculum";

/**
 * The in-browser mock grading simulation (M3 contract, mock builds ONLY).
 *
 * Uses MockApiClient DIRECTLY — never the ambient `api` adapter — so these
 * tests exercise the MOCK engine deterministically regardless of the
 * NEXT_PUBLIC_API_MOCK environment that the test process inherits. Production
 * grading is server-side and covered by the backend integration suite; this
 * file exists purely to keep the mock build's simulation trustworthy.
 */
const api = new MockApiClient();

const gitModule = TRACKS.flatMap((t) => t.modules).find((m) => m.id === "mod-0-5")!;
const gitTrack = TRACKS.find((t) => t.modules.some((m) => m.id === "mod-0-5"))!;
const gitBank = QUIZ_BANKS["mod-0-5"];

describe("Quiz Scoring Engine & Server-Side Evaluation (M3 Contract)", () => {
  it("enforces the configurable 80% pass threshold", () => {
    expect(QUIZ_CONFIG.passPercentage).toBe(80);
    expect(QUIZ_CONFIG.questionsPerAttempt).toBe(8);
  });

  it("evaluates a passing quiz attempt and unlocks the next module", async () => {
    // Answer the FULL authored bank correctly. The backend grades against the
    // whole bank, not just the submitted answers, so a partial submission can
    // never score 100%.
    const answers = Object.fromEntries(
      gitBank!.map((question) => [question.id, question.correctOptionIndex])
    );

    const result = await api.submitQuiz({ moduleId: "mod-0-5", answers });

    expect(result.score).toBe(gitBank!.length);
    expect(result.totalQuestions).toBe(gitBank!.length);
    expect(result.percentage).toBe(100);
    expect(result.passed).toBe(true);
    expect(result.unlockedNextModuleId).toBe("mod-0-6");
    expect(result.missedTopics.length).toBe(0);
    expect(result.topicBreakdown.length).toBeGreaterThan(0);
  });

  it("evaluates a failing attempt, generates missed topics and does not unlock", async () => {
    // Exactly two correct answers out of the full authored bank. The
    // percentage must use the bank length as its denominator.
    const answers = Object.fromEntries(
      gitBank!.map((question, index) => [
        question.id,
        index < 2 ? question.correctOptionIndex : question.correctOptionIndex + 1,
      ])
    );

    const result = await api.submitQuiz({ moduleId: "mod-0-5", answers });

    expect(result.score).toBe(2);
    expect(result.totalQuestions).toBe(gitBank!.length);
    expect(result.percentage).toBe(
      Math.round((2 / gitBank!.length) * 100)
    );
    expect(result.passed).toBe(false);
    expect(result.unlockedNextModuleId).toBeNull();
    expect(result.missedTopics.length).toBe(gitBank!.length - 2);
  });

  it("strips grading truth when client requests quiz questions", async () => {
    const questions = await api.getQuizQuestions(gitTrack.slug, gitModule.slug);

    // Phase 4: the full authored bank is served (parity with the live API) —
    // no shuffle/slice sampling and no fallback banks.
    expect(gitBank).toBeTruthy();
    expect(questions.length).toBe(gitBank!.length);
    expect(questions.map((q) => q.id)).toEqual(gitBank!.map((q) => q.id));
    questions.forEach((q) => {
      // @ts-expect-error verifying that correctOptionIndex is not present
      expect(q.correctOptionIndex).toBeUndefined();
      // @ts-expect-error verifying that explanation is not present either
      expect(q.explanation).toBeUndefined();
      expect(q.hint).toBeDefined();
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.question).toBeDefined();
    });
  });

  it("returns an empty list for modules without an authored bank (no fallback fabricating)", async () => {
    const unbanked = TRACKS.flatMap((t) => t.modules).find((m) => !(m.id in QUIZ_BANKS))!;
    const track = TRACKS.find((t) => t.modules.some((m) => m.id === unbanked.id))!;
    expect(unbanked).toBeTruthy();

    const questions = await api.getQuizQuestions(track.slug, unbanked.slug);
    expect(questions).toEqual([]);
  });

  it("throws for a module that does not exist", async () => {
    await expect(
      api.getQuizQuestions("does-not-exist", "also-fake")
    ).rejects.toThrow("Module not found");
  });
});

