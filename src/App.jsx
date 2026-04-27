import { useEffect, useState } from "react";

const blankTask = { title: "", description: "", dueDate: "" };
const blankRegistration = { name: "", email: "", password: "", gradeLevel: "" };
const defaultTeacherLogin = { email: "", password: "" };
const defaultStudentLogin = { email: "", password: "" };
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const buildApiUrl = (path) => `${apiBaseUrl}${path}`;

const apiRequest = async (url, options = {}) => {
  const response = await fetch(buildApiUrl(url), options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};

const formatDate = (value) => {
  const hasTime = typeof value === "string" && value.includes("T");
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: hasTime ? "short" : undefined
  }).format(new Date(value));
};

const buildFileUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return buildApiUrl(path);
};

function App() {
  const [portal, setPortal] = useState("teacher");
  const [teacherLogin, setTeacherLogin] = useState(defaultTeacherLogin);
  const [studentLogin, setStudentLogin] = useState(defaultStudentLogin);
  const handleLogout = () => {
  setTeacherUser(null);
  setStudentUser(null);
  setPortal("teacher");
  setMessage("Logged out successfully.");
  setError("");
};
  const [studentRegistration, setStudentRegistration] = useState(blankRegistration);
  const [teacherUser, setTeacherUser] = useState(null);
  const [studentUser, setStudentUser] = useState(null);
  const [teacherDashboard, setTeacherDashboard] = useState({ students: [], tasks: [], submissions: [] });
  const [studentDashboard, setStudentDashboard] = useState({ tasks: [], submissions: [] });
  const [taskForm, setTaskForm] = useState(blankTask);
  const [gradeForms, setGradeForms] = useState({});
  const [submissionForm, setSubmissionForm] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const clearNotices = () => {
    setMessage("");
    setError("");
  };
  const handleDeleteSubmission = async (id) => {
  if (!window.confirm("Delete submission?")) return;

  try {
    await apiRequest(`/api/submissions/${id}`, {
      method: "DELETE",
    });

    await loadStudentDashboard(studentUser.id);
    setMessage("Submission deleted successfully.");
  } catch (err) {
    setError(err.message);
  }
};

  const loadTeacherDashboard = async () => {
    const data = await apiRequest("/api/dashboard/teacher");
    setTeacherDashboard(data);
    setGradeForms((current) => {
      const next = { ...current };
      data.submissions.forEach((submission) => {
        next[submission.id] = next[submission.id] || {
          grade: submission.grade || "",
          feedback: submission.feedback || "",
          verified: submission.verified || false
        };
      });
      return next;
    });
  };

  const loadStudentDashboard = async (studentId) => {
    const data = await apiRequest(`/api/dashboard/student/${studentId}`);
    setStudentDashboard(data);
  };

  useEffect(() => {
    if (teacherUser) {
      loadTeacherDashboard().catch((err) => setError(err.message));
    }
  }, [teacherUser]);

  useEffect(() => {
    if (studentUser) {
      loadStudentDashboard(studentUser.id).catch((err) => setError(err.message));
    }
  }, [studentUser]);

  const handleTeacherLogin = async (event) => {
    event.preventDefault();
    clearNotices();

    try {
      const data = await apiRequest("/api/auth/teacher/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(teacherLogin)
      });
      setTeacherUser(data.user);
      setStudentUser(null);
      setMessage("Teacher login successful.");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStudentLogin = async (event) => {
    event.preventDefault();
    clearNotices();

    try {
      const data = await apiRequest("/api/auth/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(studentLogin)
      });
      setStudentUser(data.user);
      setTeacherUser(null);
      setMessage("Student login successful.");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStudentRegistration = async (event) => {
    event.preventDefault();
    clearNotices();

    try {
      const data = await apiRequest("/api/students/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(studentRegistration)
      });
      setTeacherUser(null);
      setStudentRegistration(blankRegistration);
      setMessage("Student registered successfully.");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTaskCreate = async (event) => {
    event.preventDefault();
    clearNotices();

    try {
      await apiRequest("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(taskForm)
      });
      setTaskForm(blankTask);
      await loadTeacherDashboard();
      setMessage("New assignment published.");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmission = async (event, taskId) => {
    event.preventDefault();
    clearNotices();

    const current = submissionForm[taskId];
    if (!current?.file) {
      setError("Please attach a file before submitting.");
      return;
    }

    const formData = new FormData();
    formData.append("taskId", taskId);
    formData.append("studentId", studentUser.id);
    formData.append("comment", current.comment || "");
    formData.append("file", current.file);

    try {
      await apiRequest("/api/submissions", { method: "POST", body: formData });
      setSubmissionForm((prev) => ({ ...prev, [taskId]: { comment: "", file: null } }));
      await loadStudentDashboard(studentUser.id);
      setMessage("Assignment submitted successfully.");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGradeSave = async (submissionId) => {
    clearNotices();
    const handleGradeSave = async (submissionId) => {
  clearNotices();

  try {
    await apiRequest(`/api/submissions/${submissionId}/grade`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(gradeForms[submissionId])
    });
    await loadTeacherDashboard();
    setMessage("Submission reviewed and graded.");
  } catch (err) {
    setError(err.message);
  }
};

// ✅ ADD HERE (OUTSIDE, NOT INSIDE)

// DELETE submission (student)
const handleDeleteSubmission = async (submissionId) => {
  if (!window.confirm("Delete this submission?")) return;

  try {
    await apiRequest(`/api/submissions/${submissionId}`, {
      method: "DELETE",
    });

    await loadStudentDashboard(studentUser.id);
    setMessage("Submission deleted.");
  } catch (err) {
    setError(err.message);
  }
};

// DELETE assignment (teacher)
const handleDeleteAssignment = async (taskId) => {
  if (!window.confirm("Delete this assignment?")) return;

  try {
    await apiRequest(`/api/tasks/${taskId}`, {
      method: "DELETE",
    });

    await loadTeacherDashboard();
    setMessage("Assignment deleted.");
  } catch (err) {
    setError(err.message);
  }
};

    try {
      await apiRequest(`/api/submissions/${submissionId}/grade`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(gradeForms[submissionId])
      });
      await loadTeacherDashboard();
      setMessage("Submission reviewed and graded.");
    } catch (err) {
      setError(err.message);
    }
  };

  const getSubmissionForTask = (taskId) =>
    studentDashboard.submissions.find((submission) => submission.taskId === taskId);

  return (
    <div className="app-shell">
      <section className="hero">
        <div>
          <h1>Online assignment submission and grading system</h1>
          <p className="hero-copy">
            A JavaScript frontend where teachers post assignments and students upload work.
            The backend handles authentication, tasks, file submissions, grading, and feedback.
          </p>
        </div>
        <div className="credentials-card">
          <h3>Demo credentials</h3>
          <p>Student: rahul@student.com / student123</p>
        </div>
      </section>

      <div className="toggle-row">
        <button
          className={portal === "teacher" ? "toggle active" : "toggle"}
          onClick={() => setPortal("teacher")}
        >
          Teacher portal
        </button>
        <button
          className={portal === "student" ? "toggle active" : "toggle"}
          onClick={() => setPortal("student")}
        >
          Student portal
        </button>
      </div>

      {message ? <div className="notice success">{message}</div> : null}
      {error ? <div className="notice error">{error}</div> : null}

      {portal === "teacher" ? (
        <div className="portal-grid">
          <section className="panel">
            <h2>Teacher login</h2>
            <form className="form-grid" onSubmit={handleTeacherLogin}>
              <label>
                Email
                <input
                  value={teacherLogin.email}
                  onChange={(event) =>
                    setTeacherLogin((prev) => ({ ...prev, email: event.target.value }))
                  }
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  value={teacherLogin.password}
                  onChange={(event) =>
                    setTeacherLogin((prev) => ({ ...prev, password: event.target.value }))
                  }
                />
              </label>
              <button className="primary-button" type="submit">
                Login as teacher
              </button>
            </form>
          </section>

          <section className="panel wide">
            <h2>Teacher dashboard</h2>
            {teacherUser && (
  <button onClick={handleLogout}>Logout</button>
)}
            {teacherUser ? (
              <>
                <div className="stats-grid">
                  <article className="stat-card">
                    <span>{teacherDashboard.students.length}</span>
                    <p>Registered students</p>
                  </article>
                  <article className="stat-card">
                    <span>{teacherDashboard.tasks.length}</span>
                    <p>Assignments created</p>
                  </article>
                  <article className="stat-card">
                    <span>{teacherDashboard.submissions.length}</span>
                    <p>Submissions received</p>
                  </article>
                </div>

                <div className="content-grid">
  {/* 🔹 ADD NEW TASK */}
  <div className="sub-panel">
    <h3>Add new task</h3>
    <form className="form-grid" onSubmit={handleTaskCreate}>
      <label>
        Title
        <input
          value={taskForm.title}
          onChange={(event) =>
            setTaskForm((prev) => ({ ...prev, title: event.target.value }))
          }
        />
      </label>

      <label>
        Description
        <textarea
          rows="4"
          value={taskForm.description}
          onChange={(event) =>
            setTaskForm((prev) => ({
              ...prev,
              description: event.target.value
            }))
          }
        />
      </label>

      <label>
        Due date
        <input
          type="date"
          value={taskForm.dueDate}
          onChange={(event) =>
            setTaskForm((prev) => ({
              ...prev,
              dueDate: event.target.value
            }))
          }
        />
      </label>

      <button className="primary-button" type="submit">
        Publish assignment
      </button>
    </form>
  </div>

  {/* 🔹 NEW: ASSIGNMENTS LIST WITH DELETE */}
  <div className="sub-panel">
    <h3>Assignments</h3>
    <div className="list-stack">
      {teacherDashboard.tasks.length === 0 ? (
        <p>No assignments yet.</p>
      ) : (
        teacherDashboard.tasks.map((task) => (
          <article key={task.id} className="list-card">
            <strong>{task.title}</strong>
            <p>{task.description}</p>
            <p>Due: {formatDate(task.dueDate)}</p>

            <button
              onClick={() => handleDeleteAssignment(task.id)}
            >
              Delete Assignment
            </button>
          </article>
        ))
      )}
    </div>
  </div>

  {/* 🔹 REGISTERED STUDENTS */}
  <div className="sub-panel">
    <h3>Registered students</h3>
    <div className="list-stack">
      {teacherDashboard.students.map((student) => (
        <article key={student.id} className="list-card">
          <strong>{student.name}</strong>
          <p>{student.email}</p>
          <p>{student.gradeLevel}</p>
        </article>
      ))}
    </div>
  </div>
</div>
                <div className="sub-panel submission-panel">
                  <h3>Student submissions</h3>
                  <div className="list-stack">
                    {teacherDashboard.submissions.length === 0 ? (
                      <p>No submissions yet.</p>
                    ) : (
                      teacherDashboard.submissions.map((submission) => (
                        <article key={submission.id} className="submission-card">
                          <div className="submission-meta">
                            <div>
                              <strong>{submission.taskTitle}</strong>
                              <p>{submission.studentName}</p>
                              <p>{submission.studentEmail}</p>
                            </div>
                            <div>
                              <p>Status: {submission.status}</p>
                              <p>Submitted: {formatDate(submission.submittedAt)}</p>
                              <a
                                href={buildFileUrl(submission.fileUrl)}
                                target="_blank"
                                rel="noreferrer"
                              >
                                View file
                              </a>
                            </div>
                          </div>

                          <p className="submission-comment">
                            Student note: {submission.comment || "No comment provided."}
                          </p>

                          <div className="grade-grid">
                            <label>
                              Grade
                              <input
                                value={gradeForms[submission.id]?.grade || ""}
                                onChange={(event) =>
                                  setGradeForms((prev) => ({
                                    ...prev,
                                    [submission.id]: {
                                      ...prev[submission.id],
                                      grade: event.target.value
                                    }
                                  }))
                                }
                              />
                            </label>
                            <label>
                              Feedback
                              <textarea
                                rows="3"
                                value={gradeForms[submission.id]?.feedback || ""}
                                onChange={(event) =>
                                  setGradeForms((prev) => ({
                                    ...prev,
                                    [submission.id]: {
                                      ...prev[submission.id],
                                      feedback: event.target.value
                                    }
                                  }))
                                }
                              />
                            </label>
                            <label className="checkbox-row">
                              <input
                                type="checkbox"
                                checked={gradeForms[submission.id]?.verified || false}
                                onChange={(event) =>
                                  setGradeForms((prev) => ({
                                    ...prev,
                                    [submission.id]: {
                                      ...prev[submission.id],
                                      verified: event.target.checked
                                    }
                                  }))
                                }
                              />
                              Mark as verified
                            </label>
                            <button
                              className="primary-button"
                              type="button"
                              onClick={() => handleGradeSave(submission.id)}
                            >
                              Save review
                            </button>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </div>
              </>
            ) : (
              <p className="placeholder-text">
                Log in as the teacher to create assignments, check uploaded files,
                verify submissions, and grade student work.
              </p>
            )}
          </section>
        </div>
      ) : (
        <div className="portal-grid">
          <section className="panel">
            <h2>Student login</h2>
            <form className="form-grid" onSubmit={handleStudentLogin}>
              <label>
                Email
                <input
                  value={studentLogin.email}
                  onChange={(event) =>
                    setStudentLogin((prev) => ({ ...prev, email: event.target.value }))
                  }
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  value={studentLogin.password}
                  onChange={(event) =>
                    setStudentLogin((prev) => ({ ...prev, password: event.target.value }))
                  }
                />
              </label>
              <button className="primary-button" type="submit">
                Login as student
              </button>
            </form>

            <div className="divider" />

            <h2>Create student account</h2>
            <form className="form-grid" onSubmit={handleStudentRegistration}>
              <label>
                Full name
                <input
                  value={studentRegistration.name}
                  onChange={(event) =>
                    setStudentRegistration((prev) => ({ ...prev, name: event.target.value }))
                  }
                />
              </label>
              <label>
                Email
                <input
                  value={studentRegistration.email}
                  onChange={(event) =>
                    setStudentRegistration((prev) => ({ ...prev, email: event.target.value }))
                  }
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  value={studentRegistration.password}
                  onChange={(event) =>
                    setStudentRegistration((prev) => ({
                      ...prev,
                      password: event.target.value
                    }))
                  }
                />
              </label>
              <label>
                Class / grade
                <input
                  value={studentRegistration.gradeLevel}
                  onChange={(event) =>
                    setStudentRegistration((prev) => ({
                      ...prev,
                      gradeLevel: event.target.value
                    }))
                  }
                />
              </label>
              <button className="primary-button" type="submit">
                Register student
              </button>
            </form>
          </section>

          <section className="panel wide">
            <h2>Student dashboard</h2>
            {studentUser && (
  <button onClick={handleLogout}>Logout</button>
)}
            {studentUser ? (
              <>
                <div className="student-header">
                  <div>
                    <h3>{studentUser.name}</h3>
                    <p>{studentUser.email}</p>
                  </div>
                  <span>{studentUser.gradeLevel}</span>
                </div>

                <div className="list-stack">
                  {studentDashboard.tasks.map((task) => {
                    const submission = getSubmissionForTask(task.id);

                    return (
                      <article key={task.id} className="task-card">
                        <div className="task-meta">
                          <div>
                            <h3>{task.title}</h3>
                            <p>{task.description}</p>
                          </div>
                          <div>
                            <p>Due: {formatDate(task.dueDate)}</p>
                            <p>Status: {submission ? submission.status : "Not submitted"}</p>
                          </div>
                        </div>

                        {submission ? (
                          <div className="submission-summary">
                            <p>Submitted file: {submission.fileName}</p>
                            <p>Grade: {submission.grade || "Awaiting review"}</p>
                            <p>Feedback: {submission.feedback || "No feedback yet."}</p>
                            <p>Verified: {submission.verified ? "Yes" : "Not yet reviewed"}</p>
                            <button onClick={() => handleDeleteSubmission(submission.id)}>
  Delete Submission
</button>
                            <a
                              href={buildFileUrl(submission.fileUrl)}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Open submitted file
                            </a>
                          </div>
                        ) : null}

                        <form
                          className="form-grid upload-form"
                          onSubmit={(event) => handleSubmission(event, task.id)}
                        >
                          <label>
                            Submission note
                            <textarea
                              rows="3"
                              value={submissionForm[task.id]?.comment || ""}
                              onChange={(event) =>
                                setSubmissionForm((prev) => ({
                                  ...prev,
                                  [task.id]: {
                                    ...prev[task.id],
                                    comment: event.target.value
                                  }
                                }))
                              }
                            />
                          </label>
                          <label>
                            Upload file
                            <input
                              type="file"
                              onChange={(event) =>
                                setSubmissionForm((prev) => ({
                                  ...prev,
                                  [task.id]: {
                                    ...prev[task.id],
                                    file: event.target.files?.[0] || null
                                  }
                                }))
                              }
                            />
                          </label>
                          <button className="primary-button" type="submit">
                            {submission ? "Resubmit assignment" : "Submit assignment"}
                          </button>
                        </form>
                      </article>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="placeholder-text">
                Create a student account or log in to see assignments, upload files,
                and check grades and feedback from the teacher.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
