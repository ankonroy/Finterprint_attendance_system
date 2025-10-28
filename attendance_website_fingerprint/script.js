// Supabase Configuration
const SUPABASE_URL = "https://psqhsnysxayxxxpxejyc.supabase.co";
const SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBzcWhzbnlzeGF5eHh4cHhlanljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA0Njg4NjAsImV4cCI6MjA3NjA0NDg2MH0.ZeLUP3H8JvaMzulkZeBfVNrDviDljJ0VmChZTUl4vHQ";

// Global variables
let allAttendanceData = [];
let filteredData = [];

// Initialize when page loads
document.addEventListener("DOMContentLoaded", function () {
  // Set today's date as default filter
  const today = new Date().toISOString().split("T")[0];
  document.getElementById("dateFilter").value = today;

  loadAttendance();
});

// Load fingerprint attendance data from Supabase
async function loadAttendance() {
  showLoading(true);

  try {
    console.log("Loading fingerprint attendance data...");

    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/fingerprint_attendance?select=*&order=timestamp.desc`,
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
    console.log("Raw fingerprint attendance data:", data);
    allAttendanceData = data;

    // Load student data and merge
    await loadAndMergeStudentData();

    // Apply current date filter
    filterByDate();
    updateStatistics();
    showLoading(false);
  } catch (error) {
    console.error("Error loading attendance data:", error);
    showError(
      "Failed to load attendance data. Please check console for details."
    );
    showLoading(false);
  }
}

// Load student data separately and merge with attendance
async function loadAndMergeStudentData() {
  try {
    console.log("Loading fingerprint student data...");

    const studentResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/fingerprint_students?select=*`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
      }
    );

    if (studentResponse.ok) {
      const students = await studentResponse.json();
      console.log("Raw fingerprint student data:", students);

      // Create a lookup map for students
      const studentMap = {};
      students.forEach((student) => {
        studentMap[student.fingerprint_id] = student;
      });

      console.log("Student map:", studentMap);

      // Merge student data with attendance records
      allAttendanceData = allAttendanceData.map((record) => {
        console.log("Processing record:", record);

        const studentInfo = studentMap[record.fingerprint_id] || {};

        console.log("Found student info:", studentInfo);

        return {
          ...record,
          students: studentInfo,
        };
      });

      console.log("Merged data:", allAttendanceData);
    } else {
      console.warn("Could not load student data, continuing without it");
    }
  } catch (error) {
    console.error("Error loading student data:", error);
    // Continue with attendance data only
  }
}

// Filter data by selected date
function filterByDate() {
  const selectedDate = document.getElementById("dateFilter").value;
  console.log("Filtering by date:", selectedDate);

  if (!selectedDate) {
    filteredData = allAttendanceData;
  } else {
    filteredData = allAttendanceData.filter((record) => {
      const recordDate = new Date(record.timestamp).toISOString().split("T")[0];
      return recordDate === selectedDate;
    });
  }

  console.log("Filtered data:", filteredData);
  displayAttendanceData();
  updateStatistics();
}

// Display data in the table
function displayAttendanceData() {
  const tbody = document.getElementById("attendanceBody");
  console.log("Displaying data, count:", filteredData.length);

  if (filteredData.length === 0) {
    tbody.innerHTML = `
            <tr>
                <td colspan="8" class="no-data">
                    No fingerprint attendance records found for the selected date.
                </td>
            </tr>
        `;
    return;
  }

  tbody.innerHTML = filteredData
    .map((record, index) => {
      console.log(`Record ${index}:`, record);

      // Safely handle student data
      const studentName = record.students?.name || "Not Registered";
      const department = record.students?.department || "-";
      const batch = record.students?.batch || "-";
      const studentId =
        record.students?.student_id || record.student_id || "Unknown";

      // Determine confidence class
      const confidenceClass = getConfidenceClass(record.confidence);

      return `
                <tr>
                    <td>${formatDateTime(record.timestamp)}</td>
                    <td>${record.fingerprint_id}</td>
                    <td>${studentId}</td>
                    <td>${studentName}</td>
                    <td class="${confidenceClass}">${
        record.confidence || 0
      }%</td>
                    <td>${record.device_id || "-"}</td>
                    <td>${department}</td>
                    <td>${batch}</td>
                </tr>
            `;
    })
    .join("");
}

// Get CSS class for confidence level
function getConfidenceClass(confidence) {
  if (confidence > 100) return "confidence-excellent";
  if (confidence > 80) return "confidence-good";
  if (confidence > 60) return "confidence-fair";
  return "confidence-poor";
}

// Update statistics
function updateStatistics() {
  document.getElementById("totalRecords").textContent =
    allAttendanceData.length;
  document.getElementById("todayRecords").textContent = filteredData.length;

  // Count unique students
  const uniqueStudents = new Set(
    allAttendanceData
      .filter((record) => record.students?.student_id)
      .map((record) => record.students.student_id)
  ).size;
  document.getElementById("uniqueStudents").textContent = uniqueStudents;

  // Calculate average confidence
  const totalConfidence = filteredData.reduce(
    (sum, record) => sum + (record.confidence || 0),
    0
  );
  const avgConfidence =
    filteredData.length > 0
      ? Math.round(totalConfidence / filteredData.length)
      : 0;
  document.getElementById("avgConfidence").textContent = avgConfidence + "%";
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

// Export to CSV
function exportToCSV() {
  if (filteredData.length === 0) {
    alert("No data to export!");
    return;
  }

  const headers = [
    "Date & Time",
    "Fingerprint ID",
    "Student ID",
    "Student Name",
    "Confidence",
    "Device ID",
    "Department",
    "Batch",
  ];

  const csvData = filteredData.map((record) => [
    formatDateTime(record.timestamp),
    record.fingerprint_id,
    record.students?.student_id || record.student_id || "Unknown",
    record.students?.name || "Not Registered",
    record.confidence || 0,
    record.device_id || "-",
    record.students?.department || "-",
    record.students?.batch || "-",
  ]);

  const csvContent = [
    headers.join(","),
    ...csvData.map((row) => row.map((field) => `"${field}"`).join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  const date = document.getElementById("dateFilter").value || "all";

  a.setAttribute("hidden", "");
  a.setAttribute("href", url);
  a.setAttribute("download", `fingerprint_attendance_${date}.csv`);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// Show/hide loading indicator
function showLoading(show) {
  document.getElementById("loading").style.display = show ? "block" : "none";
}

// Show error message
function showError(message) {
  const tbody = document.getElementById("attendanceBody");
  tbody.innerHTML = `
        <tr>
            <td colspan="8" style="text-align: center; color: #e74c3c; padding: 40px;">
                ❌ ${message}
            </td>
        </tr>
    `;
}

// Auto-refresh every 30 seconds
setInterval(loadAttendance, 30000);
