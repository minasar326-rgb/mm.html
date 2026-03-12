// Main script
loadData();

// Login functions
const ADMIN_USER = 'admin';
const ADMIN_PASS = '123456';

function checkLogin() {
  const isLoggedIn = sessionStorage.getItem('isLoggedIn') === 'true';
  const mainContent = document.getElementById('main-content');
  const loginSection = document.getElementById('login-section');
  
  if (isLoggedIn) {
    mainContent.classList.remove('hidden');
    loginSection.classList.add('hidden');
    showSection('dashboard');
    updateDashboard();
  } else {
    mainContent.classList.add('hidden');
    loginSection.classList.remove('hidden');
  }
}

function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;
  
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    sessionStorage.setItem('isLoggedIn', 'true');
    checkLogin();
  } else {
    alert('اسم المستخدم أو كلمة السر غير صحيحة!');
  }
}

function logout() {
  if (confirm('هل تريد تسجيل الخروج؟')) {
    sessionStorage.removeItem('isLoggedIn');
    checkLogin();
  }
}

// Init
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  checkLogin();
  setupEventListeners();
});


function initApp() {
  showSection('dashboard');
  updateDashboard();
  setupEventListeners();
  updateStudentsList();
}

function setupEventListeners() {
  // Login
  document.getElementById('login-form').addEventListener('submit', handleLogin);
  
  // Add student
  document.getElementById('add-student-form').addEventListener('submit', addStudent);

  
  // Attendance
  document.getElementById('attendance-form').addEventListener('submit', registerAttendance);
  
  // Students management search
  document.getElementById('students-search').addEventListener('input', handleStudentsSearch);
  
  // Search
  document.getElementById('search-input').addEventListener('input', handleSearch);
  
  // Mobile sidebar
  document.querySelectorAll('button[onclick^="showSection"]').forEach(btn => {
    btn.addEventListener('click', toggleSidebar);
  });
}


function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('overlay');
  sidebar.classList.toggle('translate-x-full');
  overlay.classList.toggle('invisible');
  overlay.classList.toggle('opacity-0');
}

function showSection(sectionName) {
  if (sessionStorage.getItem('isLoggedIn') !== 'true') {
    alert('يرجى تسجيل الدخول أولاً!');
    return;
  }
  
  document.querySelectorAll('.section:not(#login-section)').forEach(s => s.classList.add('hidden'));
  const targetSection = document.getElementById(`${sectionName}-section`);
  if (targetSection) {
    targetSection.classList.remove('hidden');
  }
  toggleSidebar(); // Close on mobile
  
  if (sectionName === 'attendance') checkDayStatus();
  if (sectionName === 'dashboard') updateDashboard();
  if (sectionName === 'students-management') updateStudentsManagementList();
  if (sectionName === 'reports') updateWeekSelect();
}



function addStudent(e) {
  e.preventDefault();
  const name = document.getElementById('student-name').value.trim();
  const code = parseInt(document.getElementById('student-code').value);
  
  if (!name || isNaN(code) || students.find(s => s.code === code)) {
    alert('خطأ: اسم أو كود غير صالح أو كود موجود!');
    return;
  }
  
  students.push({
    id: generateId(),
    name,
    code
  });
  
  saveData();
  updateStudentsList();
  updateStudentsManagementList();
  e.target.reset();
  alert('تم إضافة الطالب بنجاح!');
}


function updateStudentsList() {
  const list = document.getElementById('students-list');
  list.innerHTML = students.map(s => `
    <div class="bg-white/20 backdrop-blur-lg rounded-2xl p-6 shadow-xl text-center">
      <h4 class="text-xl font-bold mb-2">${s.name}</h4>
      <p class="text-2xl font-black text-blue-300">كود: ${s.code}</p>
    </div>
  `).join('');
}

let selectedPart = null;

function checkDayStatus() {
  const {dayName, dayNum, allowed} = getCurrentDay();
  document.getElementById('current-day').textContent = dayName;
  
  const allowedEl = document.getElementById('attendance-allowed');
  const blockedEl = document.getElementById('attendance-blocked');
  const partSelector = document.getElementById('part-selector');
  const form = document.getElementById('attendance-form');
  
  if (allowed) {
    allowedEl.classList.remove('hidden');
    blockedEl.classList.add('hidden');
    partSelector.classList.remove('hidden');
    form.classList.add('hidden');
  } else {
    allowedEl.classList.add('hidden');
    blockedEl.classList.remove('hidden');
    partSelector.classList.add('hidden');
    form.classList.add('hidden');
  }
}

function selectPart(part) {
  selectedPart = part;
  document.getElementById('part1-btn').classList.remove('bg-green-600');
  document.getElementById('part2-btn').classList.remove('bg-green-600');
  document.getElementById(`part${part}-btn`).classList.add('bg-green-600');
  document.getElementById('attendance-form').classList.remove('hidden');
}

async function registerAttendance(e) {
  e.preventDefault();
  if (!selectedPart) return;
  
  const code = parseInt(document.getElementById('attendance-code').value);
  const student = students.find(s => s.code === code);
  if (!student) {
    showResult('لا يوجد طالب بهذا الكود!', 'error');
    return;
  }
  
  const today = getCurrentDay();
  const weekNum = getWeekNumber();
  const dayPartKey = `${weekNum}-${today.dayNum}-${selectedPart}`;
  const duplicate = attendance.some(r => 
    r.studentId === student.id && 
    `${r.weekNum}-${r.day}-${r.part}` === dayPartKey
  );
  
  if (duplicate) {
    showResult('تم تسجيل حضور هذا الطالب بالفعل!', 'error');
    return;
  }
  
  // Add record
  attendance.push({
    id: generateId(),
    studentId: student.id,
    weekNum,
    day: today.dayNum,
    part: selectedPart,
    date: new Date().toISOString().split('T')[0],
    time: new Date().toLocaleTimeString('ar-SA'),
    status: 'present'
  });
  
  saveData();
  playSuccessSound();
  showResult(`تم تسجيل حضور ${student.name} بنجاح!`, 'success');
  e.target.reset();
  updateDashboard();
}

function showResult(message, type) {
  const result = document.getElementById('attendance-result');
  const msgEl = document.getElementById('result-message');
  msgEl.textContent = message;
  msgEl.className = `text-2xl font-bold ${type === 'success' ? 'text-green-300' : 'text-red-300'}`;
  result.classList.remove('hidden');
  setTimeout(() => result.classList.add('hidden'), 5000);
}

function playSuccessSound() {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  oscillator.frequency.value = 800;
  oscillator.type = 'sine';
  
  gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
  
  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + 0.5);
}

function updateDashboard() {
  document.getElementById('total-students').textContent = students.length;
  const todayStats = getTodayStats();
  document.getElementById('today-present').textContent = todayStats.present;
  document.getElementById('today-absent').textContent = todayStats.absent;
  const top = getTopAbsentee();
  document.getElementById('top-absentee').textContent = top.name || '--';
  
  // Recent attendance
  const recent = attendance
    .slice(-10)
    .reverse()
    .map(r => {
      const student = students.find(s => s.id === r.studentId);
      return `
        <div class="flex justify-between items-center p-4 bg-white/10 rounded-xl">
          <span>${student ? student.name : 'غير معروف'}</span>
          <span class="text-sm opacity-75">${r.time} - ${r.part === 1 ? 'الجزء 1' : 'الجزء 2'}</span>
        </div>
      `;
    }).join('');
  document.getElementById('recent-attendance').innerHTML = recent || '<p class="text-center opacity-75">لا توجد سجلات</p>';
}

function handleSearch(e) {
  const query = e.target.value.toLowerCase();
  const results = students.filter(s => 
    s.name.toLowerCase().includes(query) || s.code.toString().includes(query)
  );
  
  const resultEl = document.getElementById('search-result');
  if (results.length === 0) {
    resultEl.innerHTML = '<p class="text-center text-xl py-12 opacity-75">لا توجد نتائج</p>';
    return;
  }
  
  if (results.length === 1) {
    showStudentDetails(results[0]);
  } else {
    resultEl.innerHTML = results.map(s => {
      const stats = getStudentStats(s.id);
      return `
        <div class="bg-white/20 backdrop-blur-lg rounded-2xl p-6 mb-4 shadow-xl cursor-pointer hover:scale-105 transition-all" onclick="showStudentDetails(${JSON.stringify(s).replace(/"/g, '"')})">
          <h3 class="text-2xl font-bold mb-2">${s.name}</h3>
          <p class="text-xl mb-2">كود: ${s.code}</p>
          <p>الحضور: ${stats.percentage}% (${stats.present}/${stats.totalDays})</p>
        </div>
      `;
    }).join('');
  }
}

function showStudentDetails(student) {
  const stats = getStudentStats(student.id);
  const records = attendance.filter(r => r.studentId === student.id)
    .sort((a,b) => new Date(b.date) - new Date(a.date));
  
  document.getElementById('search-result').innerHTML = `
    <div class="bg-white/20 backdrop-blur-lg rounded-2xl p-8 shadow-xl mb-8">
      <h3 class="text-3xl font-bold mb-4">${student.name}</h3>
      <p class="text-2xl mb-2">كود: ${student.code}</p>
      <div class="grid grid-cols-2 gap-4 text-xl">
        <span>الحضور: <span class="font-black text-green-300">${stats.present}</span></span>
        <span>الغياب: <span class="font-black text-red-300">${stats.absent}</span></span>
        <span>النسبة: <span class="font-black text-blue-300">${stats.percentage}%</span></span>
        <span>الأيام الكلية: <span class="font-black">${stats.totalDays}</span></span>
      </div>
    </div>
    <div class="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-xl overflow-x-auto">
      <h4 class="text-2xl font-bold mb-4">سجل الحضور</h4>
      <table>
        <thead>
          <tr>
            <th>التاريخ</th>
            <th>الوقت</th>
            <th>اليوم</th>
            <th>الجزء</th>
            <th>الحالة</th>
          </tr>
        </thead>
        <tbody>
          ${records.map(r => `
            <tr>
              <td>${r.date}</td>
              <td>${r.time}</td>
              <td>${r.day === 1 ? 'الخميس' : 'الجمعة'}</td>
              <td>${r.part === 1 ? 'الجزء 1' : 'الجزء 2'}</td>
              <td class="${r.status === 'present' ? 'text-green-300 font-bold' : 'text-red-300 font-bold'}">${r.status === 'present' ? 'حاضر' : 'غائب'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      ${records.length === 0 ? '<p class="text-center py-8 opacity-75">لا توجد سجلات</p>' : ''}
    </div>
  `;
}

function updateWeekSelect() {
  const weeks = [...new Set(attendance.map(r => r.weekNum))].sort((a,b) => b-a);
  const select = document.getElementById('report-week');
  select.innerHTML = '<option value="">جميع الأسابيع</option>' + 
    weeks.map(w => `<option value="${w}">الأسبوع ${w}</option>`).join('');
}

async function generateStudentReport() {
  const code = parseInt(document.getElementById('report-code').value);
  const student = students.find(s => s.code === code);
  if (!student) {
    alert('لا يوجد طالب بهذا الكود!');
    return;
  }
  
  const records = attendance.filter(r => r.studentId === student.id);
  await createPdfReport(student, records, `تقرير_${student.name.replace(/\\s/g, '_')}`);
}

async function generateAllReport() {
  const weekFilter = document.getElementById('report-week').value;
  const filteredAttendance = weekFilter 
    ? attendance.filter(r => r.weekNum == weekFilter)
    : attendance;
  
  for (const student of students) {
    const records = filteredAttendance.filter(r => r.studentId === student.id);
    await createPdfReport(student, records, `تقرير_${student.name.replace(/\\s/g, '_')}_${weekFilter || 'كامل'}`);
  }
  alert('تم تصدير جميع PDF!');
}


async function createPdfReport(student, records, filename) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  
  // Title
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text(`تقرير حضور الطالب: ${student.name}`, 14, 25);
  
  doc.setFontSize(14);
  doc.setFont('helvetica', 'normal');
  doc.text(`كود الطالب: ${student.code}`, 14, 35);
  
  const stats = getStudentStats(student.id);
  doc.text(`الحضور: ${stats.present} | الغياب: ${stats.absent} | النسبة: ${stats.percentage}%`, 14, 45);
  
  // Table headers
  const headers = [['التاريخ', 'الوقت', 'اليوم', 'الجزء', 'الحالة']];
  const data = records.map(r => [
    r.date,
    r.time,
    r.day === 1 ? 'الخميس' : 'الجمعة',
    r.part === 1 ? 'الجزء 1' : 'الجزء 2',
    r.status === 'present' ? '✅ حاضر' : '❌ غائب'
  ]);
  
  doc.autoTable({
    head: headers,
    body: data.slice(0, 20), // Limit rows
    startY: 55,
    theme: 'grid',
    styles: { fontSize: 10, cellPadding: 3, halign: 'center' },
    headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: 'bold' },
    margin: { left: 14, right: 14 },
    didDrawPage: function(data) {
      // Page footer
      doc.setFontSize(8);
      doc.text(`صفحة ${doc.internal.getNumberOfPages()}`, 190, 285, { align: 'right' });
    }
  });
  
  if (records.length > 20) {
    doc.setFontSize(12);
    doc.text('... و باقي السجلات', 14, doc.lastAutoTable.finalY + 10);
  }
  
  doc.save(filename.replace('.docx', '.pdf'));
}


// Students Management Functions
let studentsSearchQuery = '';

function updateStudentsManagementList() {
  const list = document.getElementById('students-management-list');
  const searchInput = document.getElementById('students-search').value.toLowerCase();
  studentsSearchQuery = searchInput;
  
  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchInput) || 
    s.code.toString().includes(searchInput)
  );
  
  if (filteredStudents.length === 0) {
    list.innerHTML = '<p class="col-span-full text-center text-2xl py-12 opacity-75">لا توجد طلاب مطابقة للبحث</p>';
    return;
  }
  
  list.innerHTML = filteredStudents.map(s => {
    const stats = getStudentStats(s.id);
    const percentageClass = stats.percentage > 80 ? 'text-green-400' : stats.percentage > 50 ? 'text-yellow-400' : 'text-red-400';
    return `
      <div class="bg-white/20 backdrop-blur-lg rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-[1.02] border border-white/20 group">
        <h4 class="text-2xl font-bold mb-2 text-center">${s.name}</h4>
        <p class="text-xl mb-4 text-center font-black text-blue-300">كود: ${s.code}</p>
        <div class="space-y-3 mb-6">
          <div class="flex justify-between text-lg">
            <span>الحضور:</span>
            <span class="font-black ${percentageClass}">${stats.percentage}%</span>
          </div>
          <div class="flex justify-between text-lg">
            <span>الأيام:</span>
            <span class="font-bold">${stats.present}/${stats.totalDays}</span>
          </div>
        </div>
        <div class="flex gap-3 pt-4 border-t border-white/20">
          <button onclick="showStudentModal('${s.id}')" class="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-6 rounded-xl shadow-lg transition-all duration-200 text-sm">👁️ تفاصيل</button>
          <button onclick="deleteStudent('${s.id}')" class="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-6 rounded-xl shadow-lg transition-all duration-200 text-sm">🗑️ حذف</button>
        </div>
      </div>
    `;
  }).join('');
}

function handleStudentsSearch(e) {
  updateStudentsManagementList();
}

function showStudentModal(studentId) {
  const student = students.find(s => s.id === studentId);
  if (!student) return;
  
  document.getElementById('modal-student-name').textContent = student.name;
  const stats = getStudentStats(student.id);
  const records = attendance.filter(r => r.studentId === student.id)
    .sort((a,b) => new Date(b.date) - new Date(a.date));
  
  document.getElementById('modal-student-content').innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 p-6 bg-white/10 rounded-2xl">
      <div>
        <p class="text-xl mb-2"><strong>الكود:</strong> ${student.code}</p>
        <p class="text-xl mb-4"><strong>إجمالي الأيام:</strong> ${stats.totalDays}</p>
      </div>
      <div class="space-y-2">
        <p><strong>الحضور:</strong> <span class="text-2xl font-black text-green-400">${stats.present}</span></p>
        <p><strong>الغياب:</strong> <span class="text-2xl font-black text-red-400">${stats.absent}</span></p>
        <p><strong>النسبة:</strong> <span class="text-2xl font-black ${stats.percentage > 80 ? 'text-green-400' : stats.percentage > 50 ? 'text-yellow-400' : 'text-red-400'}">${stats.percentage}%</span></p>
      </div>
    </div>
    <div class="overflow-x-auto">
      <table class="w-full bg-white/10 rounded-2xl overflow-hidden">
        <thead>
          <tr class="bg-white/20">
            <th class="p-4 text-right">التاريخ</th>
            <th class="p-4 text-right">الوقت</th>
            <th class="p-4 text-right">اليوم</th>
            <th class="p-4 text-right">الجزء</th>
            <th class="p-4 text-right">الحالة</th>
          </tr>
        </thead>
        <tbody>
          ${records.slice(0, 20).map(r => `
            <tr class="hover:bg-white/10 transition-colors border-b border-white/10">
              <td class="p-4">${r.date}</td>
              <td class="p-4">${r.time}</td>
              <td class="p-4">${r.day === 1 ? 'الخميس' : 'الجمعة'}</td>
              <td class="p-4">${r.part === 1 ? 'الجزء 1' : 'الجزء 2'}</td>
              <td class="p-4 font-bold ${r.status === 'present' ? 'text-green-400' : 'text-red-400'}">${r.status === 'present' ? '✅ حاضر' : '❌ غائب'}</td>
            </tr>
          `).join('')}
          ${records.length === 0 ? '<tr><td colspan="5" class="p-12 text-center text-xl opacity-75">لا توجد سجلات حضور</td></tr>' : records.length > 20 ? '<tr><td colspan="5" class="p-4 text-center text-sm opacity-75 bg-white/10">... و ${records.length - 20} سجل آخر</td></tr>' : ''}
        </tbody>
      </table>
    </div>
  `;
  
  document.getElementById('student-modal').classList.remove('hidden');
}

function closeStudentModal() {
  document.getElementById('student-modal').classList.add('hidden');
}

function deleteStudent(studentId) {
  if (!confirm('هل أنت متأكد من حذف هذا الطالب؟\\nالسجلات ستظل محفوظة.')) return;
  
  students = students.filter(s => s.id !== studentId);
  saveData();
  updateStudentsManagementList();
  updateStudentsList();
  updateDashboard();
  alert('تم حذف الطالب بنجاح!');
}

// Service Worker for PWA (optional beneficial feature)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}


