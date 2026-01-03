// تحديد العناصر من DOM
const lectureForm = document.getElementById('lectureForm');
const courseNameInput = document.getElementById('courseName');
const doctorNameInput = document.getElementById('doctorName');
const clientNameInput = document.getElementById('clientName');
const studentCountInput = document.getElementById('studentCount');
const totalAmountInput = document.getElementById('totalAmount');
const paidAmountInput = document.getElementById('paidAmount');
const absenceInput = document.getElementById('absence');
const courseStatusInput = document.getElementById('courseStatus');
const courseTypeInput = document.getElementById('courseType');
const courseDurationInput = document.getElementById('courseDuration');
const tableBody = document.querySelector('#scheduleTable tbody');
const toastContainer = document.getElementById('toastContainer');

// تحميل البيانات عند فتح الصفحة
document.addEventListener('DOMContentLoaded', loadLectures);

// إضافة حدث عند إرسال النموذج
lectureForm.addEventListener('submit', addLecture);

function addLecture(e) {
    e.preventDefault(); // منع إعادة تحميل الصفحة

    // الحصول على البيانات من الحقول الثلاثة
    const d1 = document.getElementById('day1').value;
    const t1 = document.getElementById('time1').value;
    const d2 = document.getElementById('day2').value;
    const t2 = document.getElementById('time2').value;
    const d3 = document.getElementById('day3').value;
    const t3 = document.getElementById('time3').value;

    // تحديد مدة المحاضرة بناءً على النوع
    let duration = 1; // الافتراضي للعادي
    if (courseTypeInput.value === 'مكثف') {
        duration = 2;
    } else if (courseTypeInput.value === 'برايفيت') {
        duration = parseFloat(courseDurationInput.value) || 1;
    }

    // دالة مساعدة لحساب وقت الانتهاء
    const getEndTime = (time) => {
        if (!time) return '';
        let [h, m] = time.split(':').map(Number);
        let totalMinutes = h * 60 + m + (duration * 60);
        let endH = Math.floor(totalMinutes / 60) % 24;
        let endM = totalMinutes % 60;
        return `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`;
    };

    // التحقق من العميل المميز (إذا كان له حجوزات سابقة)
    const lectures = getLecturesFromLocal();
    const isDistinguished = lectures.some(l => l.clientName === clientNameInput.value);

    // إنشاء كائن المحاضرة
    const lecture = {
        id: Date.now(),
        name: courseNameInput.value,
        doctor: doctorNameInput.value,
        clientName: clientNameInput.value,
        isDistinguished: isDistinguished,
        // استخدام <br> لعرض كل يوم في سطر داخل الجدول
        day: `${d1}<br>${d2}<br>${d3}`,
        studentCount: studentCountInput.value,
        total: parseFloat(totalAmountInput.value) || 0,
        paid: parseFloat(paidAmountInput.value) || 0,
        absence: absenceInput.value,
        status: courseStatusInput.value,
        type: courseTypeInput.value,
        start: `${t1}<br>${t2}<br>${t3}`,
        end: `${getEndTime(t1)}<br>${getEndTime(t2)}<br>${getEndTime(t3)}`
    };

    // الحفظ في LocalStorage
    saveLectureToLocal(lecture);

    // الإضافة للجدول في الصفحة
    createRow(lecture);

    // تحديث الإحصائيات
    updateDashboard();

    // إظهار إشعار نجاح
    showNotification('تم إضافة المحاضرة بنجاح', 'success');

    // تفريغ الحقول
    lectureForm.reset();
}

function createRow(lecture) {
    const row = document.createElement('tr');
    row.setAttribute('data-id', lecture.id);
    
    const remaining = lecture.total - lecture.paid;
    const clientBadge = lecture.isDistinguished ? '<br><span class="badge-distinguished">⭐ عميل مميز</span>' : '';

    row.innerHTML = `
        <td>${lecture.name}</td>
        <td>${lecture.doctor}</td>
        <td>${lecture.clientName}${clientBadge}</td>
        <td>${lecture.day}</td>
        <td>${lecture.studentCount}</td>
        <td>${lecture.total}</td>
        <td>${lecture.paid}</td>
        <td>${remaining}</td>
        <td>${lecture.absence}</td>
        <td>${lecture.status}</td>
        <td>${lecture.type}</td>
        <td>${lecture.start}</td>
        <td>${lecture.end}</td>
        <td>
            <button class="delete-btn" onclick="deleteLecture(${lecture.id})">حذف</button>
        </td>
    `;
    
    // إضافة تأثير حركي بسيط عند الظهور
    row.style.opacity = '0';
    row.style.transform = 'translateY(10px)';
    tableBody.appendChild(row);
    
    // تفعيل الحركة
    setTimeout(() => {
        row.style.transition = 'all 0.3s ease';
        row.style.opacity = '1';
        row.style.transform = 'translateY(0)';
    }, 50);
}

function deleteLecture(id) {
    // الحذف من LocalStorage
    let lectures = getLecturesFromLocal();
    lectures = lectures.filter(lecture => lecture.id !== id);
    localStorage.setItem('lectures', JSON.stringify(lectures));
    
    // الحذف من الشاشة مع تأثير حركي
    const row = document.querySelector(`tr[data-id="${id}"]`);
    if(row) {
        row.style.transform = 'translateX(20px)';
        row.style.opacity = '0';
        setTimeout(() => row.remove(), 300);
    }
    
    updateDashboard(); // تحديث الإحصائيات بعد الحذف
    showNotification('تم حذف المحاضرة', 'error');
}

// دوال التعامل مع LocalStorage
function saveLectureToLocal(lecture) {
    let lectures = getLecturesFromLocal();
    lectures.push(lecture);
    localStorage.setItem('lectures', JSON.stringify(lectures));
}

function getLecturesFromLocal() {
    return localStorage.getItem('lectures') ? JSON.parse(localStorage.getItem('lectures')) : [];
}

function loadLectures() {
    const lectures = getLecturesFromLocal();
    lectures.forEach(lecture => createRow(lecture));
    updateDashboard();
}

function updateDashboard() {
    const lectures = getLecturesFromLocal();
    
    const total = lectures.reduce((sum, l) => sum + (parseFloat(l.total) || 0), 0);
    const paid = lectures.reduce((sum, l) => sum + (parseFloat(l.paid) || 0), 0);
    const remaining = total - paid;

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statPaid').textContent = paid;
    document.getElementById('statRemaining').textContent = remaining;
}

// دالة الإشعارات الضوئية (Toast)
function showNotification(message, type) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? '✔' : '✖';
    
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span class="toast-message">${message}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOutLeft 0.5s ease forwards';
        toast.addEventListener('animationend', () => toast.remove());
    }, 3000);
}