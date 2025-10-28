// Supabase Configuration
const SUPABASE_URL = "https://psqhsnysxayxxxpxejyc.supabase.co";
const SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBzcWhzbnlzeGF5eHh4cHhlanljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA0Njg4NjAsImV4cCI6MjA3NjA0NDg2MH0.ZeLUP3H8JvaMzulkZeBfVNrDviDljJ0VmChZTUl4vHQ";

// Global variables
let allStudentsData = [];
let filteredStudents = [];

// Initialize when page loads
document.addEventListener("DOMContentLoaded", function () {
  loadStudents();
});

// Load student data from Supabase
async function loadStudents() {
  showStudentsLoading(true);

  try {
    console.log("Loading student data...");

    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/fingerprint_students?select=*&order=created_at.desc`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Response error:", errorText);
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log("Raw student data:", data);

    allStudentsData = data;
    filteredStudents = [...data];

    displayStudentsData();
    updateStudentStatistics();
    showStudentsLoading(false);
  } catch (error) {
    console.error("Error loading student data:", error);
    showStudentsError(
      "Failed to load student data. Please check console for details."
    );
    showStudentsLoading(false);
  }
}

// Display student data in the table
function displayStudentsData() {
  const tbody = document.getElementById("studentsBody");
  console.log("Displaying student data, count:", filteredStudents.length);

  if (filteredStudents.length === 0) {
    tbody.innerHTML = `
            <tr>
                <td colspan="7" class="no-data">
                    No student records found.
                </td>
            </tr>
        `;
    return;
  }

  tbody.innerHTML = filteredStudents
    .map((student, index) => {
      console.log(`Student ${index}:`, student);

      return `
                <tr>
                    <td>${student.fingerprint_id}</td>
                    <td>${student.student_id}</td>
                    <td>${student.name}</td>
                    <td>${student.department || "-"}</td>
                    <td>${student.batch || "-"}</td>
                    <td>${formatDateTime(student.created_at)}</td>
                    <td>${formatDateTime(student.updated_at)}</td>
                </tr>
            `;
    })
    .join("");
}

// Update student statistics
function updateStudentStatistics() {
  document.getElementById("totalStudents").textContent = allStudentsData.length;
  document.getElementById("enrolledFingerprints").textContent =
    allStudentsData.length;

  // Count unique departments
  const departments = new Set(
    allStudentsData
      .filter((student) => student.department)
      .map((student) => student.department)
  ).size;
  document.getElementById("totalDepartments").textContent = departments;

  // Get latest enrollment date
  const latestEnrollment =
    allStudentsData.length > 0
      ? formatDate(allStudentsData[0].created_at)
      : "-";
  document.getElementById("latestEnrollment").textContent = latestEnrollment;
}

// Search students
function searchStudents() {
  const searchTerm = document.getElementById("searchInput").value.toLowerCase();

  if (!searchTerm) {
    filteredStudents = [...allStudentsData];
  } else {
    filteredStudents = allStudentsData.filter(
      (student) =>
        student.name.toLowerCase().includes(searchTerm) ||
        student.student_id.toLowerCase().includes(searchTerm) ||
        (student.department &&
          student.department.toLowerCase().includes(searchTerm)) ||
        (student.batch && student.batch.toLowerCase().includes(searchTerm))
    );
  }

  displayStudentsData();
}

// Export students to CSV
function exportStudentsToCSV() {
  if (filteredStudents.length === 0) {
    alert("No student data to export!");
    return;
  }

  const headers = [
    "Fingerprint ID",
    "Student ID",
    "Student Name",
    "Department",
    "Batch",
    "Enrollment Date",
    "Last Updated",
  ];

  const csvData = filteredStudents.map((student) => [
    student.fingerprint_id,
    student.student_id,
    student.name,
    student.department || "-",
    student.batch || "-",
    formatDateTime(student.created_at),
    formatDateTime(student.updated_at),
  ]);

  const csvContent = [
    headers.join(","),
    ...csvData.map((row) => row.map((field) => `"${field}"`).join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.setAttribute("hidden", "");
  a.setAttribute("href", url);
  a.setAttribute(
    "download",
    `fingerprint_students_${new Date().toISOString().split("T")[0]}.csv`
  );
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// Format date and time
function formatDateTime(timestamp) {
  if (!timestamp) return "-";

  const date = new Date(timestamp);

  return date.toLocaleString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

// Format date only
function formatDate(timestamp) {
  if (!timestamp) return "-";

  const date = new Date(timestamp);

  return date.toLocaleDateString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Show/hide loading indicator
function showStudentsLoading(show) {
  document.getElementById("loadingStudents").style.display = show
    ? "block"
    : "none";
}

// Show error message
function showStudentsError(message) {
  const tbody = document.getElementById("studentsBody");
  tbody.innerHTML = `
        <tr>
            <td colspan="7" style="text-align: center; color: #e74c3c; padding: 40px;">
                ❌ ${message}
            </td>
        </tr>
    `;
}

// Auto-refresh every 60 seconds
setInterval(loadStudents, 60000);
