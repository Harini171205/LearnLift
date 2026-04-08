import { useState, useEffect } from "react";
import { creditsService } from "../services/creditsService";

const EditStudentModal = ({ student, isOpen, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    registerNumber: "",
    department: "",
    year: 1,
    cgpa: 0,
    attendance: 0
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && student) {
      setFormData({
        name: student.name || "",
        email: student.email || "",
        registerNumber: student.registerNumber || "",
        department: student.department || "",
        year: student.year || 1,
        cgpa: student.cgpa || 0,
        attendance: student.attendance || 0
      });
      setError("");
    }
  }, [isOpen, student]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === "number" ? Number(value) : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Validate inputs
      if (!formData.department.trim()) {
        setError("Department is required");
        setLoading(false);
        return;
      }
      if (formData.year < 1 || formData.year > 4) {
        setError("Year must be between 1 and 4");
        setLoading(false);
        return;
      }
      if (formData.cgpa < 0 || formData.cgpa > 10) {
        setError("CGPA must be between 0 and 10");
        setLoading(false);
        return;
      }
      if (formData.attendance < 0 || formData.attendance > 100) {
        setError("Attendance must be between 0 and 100");
        setLoading(false);
        return;
      }

      await creditsService.updateStudentAcademicInfo(student.id, {
        registerNumber: formData.registerNumber?.trim(),
        department: formData.department.trim(),
        year: formData.year,
        cgpa: formData.cgpa,
        attendance: formData.attendance
      });

      onSave?.();
      onClose();
    } catch (err) {
      setError(err.message || "Failed to update student information");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header bg-light">
            <h5 className="modal-title">✏️ Edit Student Details</h5>
            <button 
              type="button" 
              className="btn-close" 
              onClick={onClose}
              disabled={loading}
            />
          </div>

          <div className="modal-body">
            {error && (
              <div className="alert alert-danger alert-dismissible fade show" role="alert">
                {error}
                <button type="button" className="btn-close" onClick={() => setError("")}></button>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* Student Info - Read Only */}
              <div className="row mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.name}
                    disabled
                  />
                  <small className="text-muted">Read-only</small>
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={formData.email}
                    disabled
                  />
                  <small className="text-muted">Read-only</small>
                </div>
              </div>

              <div className="row mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Register Number</label>
                  <input
                    type="text"
                    name="registerNumber"
                    className="form-control"
                    value={formData.registerNumber}
                    onChange={handleChange}
                    placeholder="Enter register number"
                    disabled={loading}
                  />
                  <small className="text-muted">Editable</small>
                </div>
              </div>

              {/* Editable Fields */}
              <div className="row mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Department <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    name="department"
                    className="form-control"
                    value={formData.department}
                    onChange={handleChange}
                    placeholder="e.g., CSE, ECE, ME"
                    disabled={loading}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Year <span className="text-danger">*</span>
                  </label>
                  <select
                    name="year"
                    className="form-select"
                    value={formData.year}
                    onChange={handleChange}
                    disabled={loading}
                  >
                    <option value={1}>1st Year</option>
                    <option value={2}>2nd Year</option>
                    <option value={3}>3rd Year</option>
                    <option value={4}>4th Year</option>
                  </select>
                </div>
              </div>

              <div className="row mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    CGPA <span className="text-danger">*</span>
                  </label>
                  <div className="input-group">
                    <input
                      type="number"
                      name="cgpa"
                      className="form-control"
                      value={formData.cgpa}
                      onChange={handleChange}
                      min="0"
                      max="10"
                      step="0.01"
                      disabled={loading}
                    />
                    <span className="input-group-text">/10</span>
                  </div>
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Attendance <span className="text-danger">*</span>
                  </label>
                  <div className="input-group">
                    <input
                      type="number"
                      name="attendance"
                      className="form-control"
                      value={formData.attendance}
                      onChange={handleChange}
                      min="0"
                      max="100"
                      step="0.5"
                      disabled={loading}
                    />
                    <span className="input-group-text">%</span>
                  </div>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="d-flex gap-2 justify-content-end pt-3 border-top">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onClose}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditStudentModal;
