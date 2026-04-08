const JUDGE0_BASE_URL = process.env.JUDGE0_BASE_URL || "https://ce.judge0.com";

const LANGUAGE_ID_MAP = {
  c: 50,
  cpp: 54,
  java: 62,
  python: 71
};

const normalizeText = (value) => String(value ?? "").replace(/\r\n/g, "\n").trim();

const buildExecutionMessage = (execution) => {
  if (execution?.compile_output) return execution.compile_output;
  if (execution?.stderr) return execution.stderr;
  if (execution?.message) return execution.message;
  return "";
};

const executeSingleCase = async ({ language, sourceCode, input, expectedOutput }) => {
  const languageId = LANGUAGE_ID_MAP[language];
  if (!languageId) {
    throw new Error("Unsupported language selected.");
  }

  const response = await fetch(`${JUDGE0_BASE_URL}/submissions?base64_encoded=false&wait=true`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      language_id: languageId,
      source_code: sourceCode,
      stdin: input || ""
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Code execution service failed (${response.status}): ${errorText}`);
  }

  const execution = await response.json();
  const statusId = Number(execution?.status?.id || 0);
  const userOutput = normalizeText(execution?.stdout);
  const expected = normalizeText(expectedOutput);
  const passed = statusId === 3 && userOutput === expected;

  return {
    input: input || "",
    expectedOutput: expectedOutput || "",
    userOutput: execution?.stdout || "",
    status: execution?.status?.description || "Unknown",
    passed,
    executionError: statusId === 3 ? "" : buildExecutionMessage(execution)
  };
};

export const executeAgainstTestCases = async ({ language, sourceCode, testCases = [] }) => {
  const results = [];

  for (const testCase of testCases) {
    const input = typeof testCase?.input === "string" ? testCase.input : "";
    const expectedOutput = typeof testCase?.output === "string" ? testCase.output : "";
    const result = await executeSingleCase({ language, sourceCode, input, expectedOutput });
    results.push(result);
  }

  const passedCount = results.filter((item) => item.passed).length;

  return {
    results,
    passedCount,
    totalCount: results.length
  };
};

export const isSupportedProgrammingLanguage = (language) => Boolean(LANGUAGE_ID_MAP[language]);
