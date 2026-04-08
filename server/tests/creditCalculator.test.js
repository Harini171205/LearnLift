import test from "node:test";
import assert from "node:assert/strict";
import {
  getAssessmentCredits,
  getCertificationCredits,
  getInternshipCredits
} from "../src/utils/creditCalculator.js";

test("assessment credits follow eligibility and levels", () => {
  assert.equal(getAssessmentCredits(1, true), 10);
  assert.equal(getAssessmentCredits(5, true), 50);
  assert.equal(getAssessmentCredits(4, false), 0);
});

test("certification credits mapping", () => {
  assert.equal(getCertificationCredits("basic"), 40);
  assert.equal(getCertificationCredits("advanced"), 60);
});

test("internship credits fixed", () => {
  assert.equal(getInternshipCredits(), 100);
});
