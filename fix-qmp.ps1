$file = "c:\Users\spkav\OneDrive\Attachments\Documents\LearnLift\client\src\pages\QuestionManagementPage.jsx"
$allLines = Get-Content $file
# Keep only clean lines 1-527 (0-indexed: 0..526)
$head = $allLines[0..526] -join "`r`n"

$tail = @'

      {activeTab === "skills" && (
        <div className="row g-4">
          <div className="col-12 col-lg-4">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <h6 className="fw-bold mb-3">Add Skill</h6>
                <form onSubmit={addSkill}>
                  <div className="mb-3">
                    <label className="form-label">Skill Name</label>
                    <input className="form-control" value={skillForm.name} onChange={(e) => setSkillForm((prev) => ({ ...prev, name: e.target.value }))} required />
                  </div>
                  <div className="mb-4">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={skillForm.category} onChange={(e) => setSkillForm((prev) => ({ ...prev, category: e.target.value }))}>
                      {SKILL_CATEGORIES.map((category) => (
                        <option key={category.value} value={category.value}>{category.label}</option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="btn btn-ll w-100">Create Skill</button>
                </form>
              </div>
            </div>
          </div>
          <div className="col-12 col-lg-8">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <h6 className="fw-bold mb-0">Skill Control ({filteredSkills.length} / {skills.length})</h6>
                  <div className="d-flex align-items-center gap-2">
                    <select
                      className="form-select form-select-sm"
                      style={{ maxWidth: 260 }}
                      value={skillCategoryFilter}
                      onChange={(e) => setSkillCategoryFilter(e.target.value)}
                    >
                      {skillCategoryOptions.map((category) => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                    {skillCategoryFilter !== "All" && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setSkillCategoryFilter("All")}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
                <p className="small text-muted mb-3">
                  Showing category: <strong>{skillCategoryFilter}</strong>
                  <span className="ms-2 text-muted" style={{ fontSize: "0.75rem" }}>
                    Badges: <span className="badge bg-success">L#:N</span> adequate &nbsp;
                    <span className="badge bg-warning text-dark">L#:N</span> partial &nbsp;
                    <span className="badge bg-light text-secondary border">L#:0</span> none
                  </span>
                </p>
                <div className="row g-3">
                  {filteredSkills.map((skill) => (
                    <div key={skill._id} className="col-12">
                      <div className="border rounded-3 p-3 d-flex flex-column gap-2">
                        <div className="d-flex justify-content-between align-items-start gap-3">
                          <div>
                            <h6 className="fw-semibold mb-1">{skill.name}</h6>
                            <span className="badge bg-primary">{formatCategory(skill.category)}</span>
                          </div>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => deleteSkill(skill._id)}>Delete</button>
                        </div>
                        <div className="d-flex flex-wrap gap-1">
                          {Array.from({ length: 10 }, (_, i) => i + 1).map((lv) => {
                            const cnt = (levelCountBySkill[skill.name] || {})[lv] || 0;
                            return (
                              <span
                                key={lv}
                                className={`badge ${cnt >= FIXED_QUESTION_COUNT ? "bg-success" : cnt > 0 ? "bg-warning text-dark" : "bg-light text-secondary border"}`}
                                title={`Level ${lv}: ${cnt} question${cnt !== 1 ? "s" : ""}`}
                              >
                                L{lv}: {cnt}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "assessments" && (
        <div className="row g-4">
          <div className="col-12 col-xl-5">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <h6 className="fw-bold mb-3">Create / Update Assessment</h6>
                <form onSubmit={createAssessment}>
                  <div className="mb-3">
                    <label className="form-label">Skill</label>
                    <select className="form-select" value={assessmentForm.skill} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, skill: e.target.value }))} required>
                      <option value="">Select a skill</option>
                      {skills.map((skill) => <option key={skill._id} value={skill._id}>{skill.name}</option>)}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Assessment Title</label>
                    <input className="form-control" value={assessmentForm.title} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, title: e.target.value }))} required />
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-md-4">
                      <label className="form-label">Level</label>
                      <select className="form-select" value={assessmentForm.level} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, level: e.target.value }))}>
                        {Array.from({ length: 10 }, (_, index) => index + 1).map((level) => <option key={level} value={level}>Level {level}</option>)}
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Type</label>
                      <select className="form-select" value={assessmentForm.assessmentType} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, assessmentType: e.target.value, questionIds: [] }))}>
                        <option value="mcq">MCQ</option>
                        <option value="programming">Programming</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Pass %</label>
                      <input type="number" min={50} max={100} className="form-control" value={assessmentForm.passPercentage} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, passPercentage: e.target.value }))} />
                    </div>
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-md-6">
                      <label className="form-label">Question Count</label>
                      <input type="number" className="form-control" value={FIXED_QUESTION_COUNT} disabled readOnly />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Time Limit (minutes)</label>
                      <input type="number" min={1} max={180} className="form-control" value={assessmentForm.timeLimitMinutes} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, timeLimitMinutes: e.target.value }))} />
                    </div>
                  </div>
                  <div className="form-check form-switch mb-4">
                    <input className="form-check-input" type="checkbox" role="switch" checked={assessmentForm.isActive} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, isActive: e.target.checked }))} />
                    <label className="form-check-label">Assessment visible to students</label>
                  </div>
                  <button type="submit" className="btn btn-ll w-100">Save Assessment</button>
                </form>
              </div>
            </div>
          </div>

          <div className="col-12 col-xl-7">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">Question Pool</h6>
                  <div className="d-flex align-items-center gap-2">
                    <span className="small text-muted">Select {FIXED_QUESTION_COUNT} questions (fixed)</span>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      onClick={autoPickAssessmentQuestions}
                      disabled={filteredAssessmentQuestions.length === 0}
                    >
                      Auto-pick for this level
                    </button>
                  </div>
                </div>
                <div className={`small mb-2 rounded-2 px-3 py-2 ${filteredAssessmentQuestions.length >= FIXED_QUESTION_COUNT ? "bg-success bg-opacity-10 text-success" : filteredAssessmentQuestions.length > 0 ? "bg-warning bg-opacity-10 text-warning-emphasis" : "bg-danger bg-opacity-10 text-danger"}`}>
                  Level {assessmentForm.level} · {assessmentForm.assessmentType.toUpperCase()} — <strong>{filteredAssessmentQuestions.length}</strong> question{filteredAssessmentQuestions.length !== 1 ? "s" : ""} available
                  {filteredAssessmentQuestions.length === 0 && <span className="ms-1">— add questions to this level first</span>}
                  {filteredAssessmentQuestions.length > 0 && filteredAssessmentQuestions.length < FIXED_QUESTION_COUNT && (
                    <span className="ms-1">(need {FIXED_QUESTION_COUNT - filteredAssessmentQuestions.length} more for full shuffle)</span>
                  )}
                  {filteredAssessmentQuestions.length >= FIXED_QUESTION_COUNT && <span className="ms-1">✓ ready for shuffle</span>}
                </div>
                <div style={{ maxHeight: 640, overflowY: "auto" }}>
                  {filteredAssessmentQuestions.length === 0 ? (
                    <p className="text-muted">No {assessmentForm.assessmentType} questions are available yet.</p>
                  ) : filteredAssessmentQuestions.map((question) => (
                    <label key={question._id} className="border rounded-3 p-3 mb-2 d-block" style={{ cursor: "pointer", background: assessmentForm.questionIds.includes(question._id) ? "rgba(15,118,110,.08)" : "#fff" }}>
                      <div className="d-flex align-items-start gap-2">
                        <input type="checkbox" className="form-check-input mt-1" checked={assessmentForm.questionIds.includes(question._id)} onChange={() => toggleAssessmentQuestion(question._id)} />
                        <div>
                          <div className="d-flex flex-wrap gap-2 mb-1">
                            <span className="badge bg-secondary text-capitalize">{question.section?.replaceAll("_", " ")}</span>
                            <span className="badge bg-light text-dark text-capitalize">{question.topic}</span>
                            <span className="badge bg-info text-dark text-capitalize">{question.language?.replaceAll("_", " ")}</span>
                            <span className="badge bg-primary">Level {Number(question.level) || 1}</span>
                          </div>
                          <p className="fw-semibold mb-1">{question.question}</p>
                          <p className="small text-muted mb-0">ID: {question._id}</p>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default QuestionManagementPage;
'@

$content = $head + "`r`n" + $tail
[System.IO.File]::WriteAllText($file, $content, [System.Text.Encoding]::UTF8)
Write-Host "Done. Lines written: $(($content -split "`n").Count)"
