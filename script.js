// Главная структура данных (Синхронизация с LocalStorage)
let appData = {
    car: JSON.parse(localStorage.getItem('autologix_car')) || null,
    expenses: JSON.parse(localStorage.getItem('autologix_expenses')) || [],
    tasks: JSON.parse(localStorage.getItem('autologix_tasks')) || []
};

let expensesChart = null;

// МАКСИМАЛЬНО РАСШИРЕННАЯ БАЗА ДЕТАЛЕЙ АВТОМОБИЛЯ
const carDetailsDatabase = {
    "Двигатель": [
        "Ремень ГРМ", "Цепь ГРМ", "Натяжной ролик ГРМ", "Свечи зажигания", "Катушка зажигания",
        "Воздушный фильтр", "Топливный фильтр тонкой очистки", "Масляный фильтр", "Фильтр грубой очистки (сетка бензонасоса)",
        "Прокладка клапанной крышки", "Прокладка ГБЦ", "Маслосъемные колпачки", "Поршневые кольца",
        "Поликлиновый ремень навесного оборудования", "Ролик генератора", "Помпа (водяной насос)", "Термостат",
        "Радиатор охлаждения", "Антифриз (Охлаждающая жидкость)", "Датчик массового расхода воздуха (ДМРВ)",
        "Датчик положения коленвала", "Лямбда-зонд (Датчик кислорода)", "Опора двигателя (Подушка)",
        "Ремень компрессора кондиционера", "Сцепление в сборе (диск, корзина, выжимной)", "Масло в МКПП/АКПП"
    ],
    "Тормозная система": [
        "Передние тормозные колодки", "Задние тормозные колодки", "Передние тормозные диски", "Задние тормозные диски",
        "Тормозные барабаны", "Колодки стояночного тормоза (ручника)", "Трос ручного тормоза",
        "Тормозная жидкость", "Главный тормозной цилиндр", "Рабочий тормозной цилиндр", "Тормозные шланги гибкие",
        "Тормозные трубки магистральные", "Суппорт передний в сборе", "Суппорт задний в сборе",
        "Направляющие суппортов (ремкомплект)", "Датчик ABS"
    ],
    "Ходовая часть": [
        "Передние амортизаторы", "Задние амортизаторы", "Опорные подшипники амортизаторов", "Пружины подвески передние",
        "Пружины подвески задние", "Передние сайлентблоки рычагов", "Задние сайлентблоки", "Рычаги подвески в сборе",
        "Шаровые опоры", "Рулевые наконечники", "Рулевые тяги", "Рулевая рейка", "Пыльники рулевой рейки",
        "Жидкость ГУР (гидроусилителя)", "Стойки стабилизатора передние", "Стойки стабилизатора задние",
        "Втулки стабилизатора передние", "Втулки стабилизатора задние", "Передний ступичный подшипник",
        "Задний ступичный подшипник", "ШРУС наружный (граната)", "ШРУС внутренний", "Пыльник ШРУСа",
        "Карданный вал (подвесной подшипник/крестовина)", "Сальник привода"
    ]
};

document.addEventListener("DOMContentLoaded", () => {
    initNavigation();
    initForms();
    renderAllData();
});

// Навигационная панель
function initNavigation() {
    document.querySelectorAll(".nav-link").forEach(link => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const targetPage = link.getAttribute("data-target");
            navigateTo(targetPage);
        });
    });
}

function navigateTo(pageId) {
    document.querySelectorAll(".page-section").forEach(p => p.classList.remove("active"));
    const activePage = document.getElementById(pageId);
    if (activePage) activePage.classList.add("active");

    document.querySelectorAll(".nav-link").forEach(link => {
        if (link.getAttribute("data-target") === pageId) {
            link.classList.add("active-link");
        } else {
            link.classList.remove("active-link");
        }
    });

    // Перерисовка графиков при открытии вкладки расходов
    if (pageId === 'expenses-page') {
        initChart();
    }
}

// Управление формами
function initForms() {
    // 1. Форма регистрации -> Редирект на "Мое Авто"
    document.getElementById("register-form").addEventListener("submit", (e) => {
        e.preventDefault();
        alert("Регистрация успешна!");
        navigateTo("car-page");
    });

    // 2. Сохранение автомобиля и расчет параметров
    document.getElementById("car-data-form").addEventListener("submit", (e) => {
        e.preventDefault();
        
        const carObj = {
            brand: document.getElementById("car-brand").value,
            mileage: parseFloat(document.getElementById("car-mileage").value),
            insuranceStart: document.getElementById("insurance-start-date").value,
            inspectionStart: document.getElementById("inspection-start-date").value,
            oilDate: document.getElementById("oil-change-date").value,
            oilMileage: parseFloat(document.getElementById("oil-change-mileage").value)
        };

        appData.car = carObj;
        localStorage.setItem('autologix_car', JSON.stringify(carObj));
        
        alert("Параметры автомобиля успешно обновлены!");
        updateCarStatus();
        renderUserTasks(); // Обновляем остаток километров в планах
    });

    // 3. Форма добавления расходов
    document.getElementById("expense-form").addEventListener("submit", (e) => {
        e.preventDefault();
        
        const expense = {
            category: document.getElementById("expense-category").value,
            amount: parseFloat(document.getElementById("expense-amount").value),
            date: new Date().toLocaleDateString()
        };

        appData.expenses.push(expense);
        localStorage.setItem('autologix_expenses', JSON.stringify(appData.expenses));
        
        document.getElementById("expense-amount").value = "";
        renderExpensesList();
        initChart();
    });

    // 4. Форма создания кастомного плана ТО
    document.getElementById("custom-task-form").addEventListener("submit", (e) => {
        e.preventDefault();
        
        const category = document.getElementById("task-category").value;
        const detail = document.getElementById("task-detail").value;
        const targetMileage = parseFloat(document.getElementById("task-mileage").value);

        if (!category || !detail || !targetMileage) {
            alert("Пожалуйста, заполните все поля плана!");
            return;
        }

        const newTask = {
            id: Date.now(),
            category: category,
            detail: detail,
            targetMileage: targetMileage
        };

        appData.tasks.push(newTask);
        localStorage.setItem('autologix_tasks', JSON.stringify(appData.tasks));
        
        document.getElementById("custom-task-form").reset();
        document.getElementById("task-detail").disabled = true;
        
        alert("Задача успешно спланирована!");
        renderUserTasks();
    });
}

// Заполнение полей из кэша
function renderAllData() {
    if (appData.car) {
        document.getElementById("car-brand").value = appData.car.brand || "";
        document.getElementById("car-mileage").value = appData.car.mileage || "";
        document.getElementById("insurance-start-date").value = appData.car.insuranceStart || "";
        document.getElementById("inspection-start-date").value = appData.car.inspectionStart || "";
        document.getElementById("oil-change-date").value = appData.car.oilDate || "";
        document.getElementById("oil-change-mileage").value = appData.car.oilMileage || "";
        updateCarStatus();
    }
    renderExpensesList();
    renderUserTasks();
}

// РАСЧЕТ ОСТАВШИХСЯ ДНЕЙ И МАСЛА (+1 ГОД ДЛЯ ДОКУМЕНТОВ)
function updateCarStatus() {
    if (!appData.car) return;

    document.getElementById("display-car-name").innerText = appData.car.brand;
    document.getElementById("display-car-mileage").innerText = appData.car.mileage;

    const today = new Date();
    today.setHours(0,0,0,0);

    const calculateDaysLeft = (startDateStr) => {
        if (!startDateStr) return 0;
        const startDate = new Date(startDateStr);
        const expirationDate = new Date(startDate.setFullYear(startDate.getFullYear() + 1));
        expirationDate.setHours(0,0,0,0);
        
        const diff = expirationDate - today;
        return Math.ceil(diff / (1000 * 60 * 60 * 24));
    };

    const insDays = calculateDaysLeft(appData.car.insuranceStart);
    const inspDays = calculateDaysLeft(appData.car.inspectionStart);

    // Алерт страховки
    const insAlert = document.getElementById("insurance-alert");
    if (insDays < 0) {
        insAlert.className = "alert-box alert-danger";
        insAlert.innerText = `❌ Срок действия страховки истек ${Math.abs(insDays)} дн. назад!`;
    } else if (insDays <= 14) {
        insAlert.className = "alert-box alert-warning";
        insAlert.innerText = `⚠️ Предупреждение: Страховка истекает через ${insDays} дн.!`;
    } else {
        insAlert.className = "alert-box alert-good";
        insAlert.innerText = `✅ Страховка активна. До конца осталось: ${insDays} дн.`;
    }

    // Алерт техосмотра
    const inspAlert = document.getElementById("inspection-alert");
    if (inspDays < 0) {
        inspAlert.className = "alert-box alert-danger";
        inspAlert.innerText = `❌ Техосмотр просрочен на ${Math.abs(inspDays)} дн.!`;
    } else if (inspDays <= 14) {
        inspAlert.className = "alert-box alert-warning";
        inspAlert.innerText = `⚠️ Предупреждение: Срок техосмотра истекает через ${inspDays} дн.!`;
    } else {
        inspAlert.className = "alert-box alert-good";
        inspAlert.innerText = `✅ Техосмотр пройден. Активных дней осталось: ${inspDays} дн.`;
    }

    // Расчет масла (интервал 8000 км)
    const oilAlert = document.getElementById("oil-alert");
    const targetInterval = 8000;
    const kmDriven = appData.car.mileage - appData.car.oilMileage;
    const kmLeft = targetInterval - kmDriven;

    if (kmLeft <= 0) {
        oilAlert.className = "alert-box alert-danger";
        oilAlert.innerText = `❌ Срочно замените масло! Превышение регламента на ${Math.abs(kmLeft)} км.`;
    } else if (kmLeft <= 1000) {
        oilAlert.className = "alert-box alert-warning";
        oilAlert.innerText = `⚠️ Предупреждение: До замены моторного масла осталось всего ${kmLeft} км!`;
    } else {
        oilAlert.className = "alert-box alert-good";
        oilAlert.innerText = `✅ Моторное масло в норме. Ресурс: еще ${kmLeft} км.`;
    }

    document.getElementById("to-expenses-btn").style.display = "block";
}

// Списки расходов + Расчет Итоговой Суммы расходов
function renderExpensesList() {
    const listContainer = document.getElementById("expenses-list");
    listContainer.innerHTML = "";
    let totalAmount = 0;

    appData.expenses.slice().reverse().forEach(exp => {
        totalAmount += exp.amount;
        const li = document.createElement("li");
        li.innerHTML = `<span>${exp.category} (${exp.date})</span> <strong>${exp.amount} ₸</strong>`;
        listContainer.appendChild(li);
    });

    document.getElementById("total-amount-display").innerText = totalAmount.toLocaleString();
}

// Динамические выпадающие списки деталей в планировщике (ОБШИРНЫЙ СПИСОК)
function updateDetailOptions() {
    const categorySelect = document.getElementById("task-category");
    const detailSelect = document.getElementById("task-detail");
    const selectedCategory = categorySelect.value;

    detailSelect.innerHTML = '<option value="">-- Выберите конкретную деталь --</option>';

    if (selectedCategory && carDetailsDatabase[selectedCategory]) {
        detailSelect.disabled = false;
        // Сортируем детали по алфавиту для удобства пользователя
        const sortedDetails = [...carDetailsDatabase[selectedCategory]].sort();
        
        sortedDetails.forEach(detail => {
            const option = document.createElement("option");
            option.value = detail;
            option.textContent = detail;
            detailSelect.appendChild(option);
        });
    } else {
        detailSelect.disabled = true;
    }
}

// Отрисовка интерактивных планов замен деталей пользователей
function renderUserTasks() {
    const listContainer = document.getElementById("user-tasks-list");
    if (!listContainer) return;
    listContainer.innerHTML = "";

    const currentMileage = appData.car ? appData.car.mileage : 0;

    if (appData.tasks.length === 0) {
        listContainer.innerHTML = "<li style='color: #94a3b8;'>У вас пока нет запланированных замен.</li>";
        return;
    }

    appData.tasks.forEach(task => {
        const li = document.createElement("li");
        li.className = "task-pending";
        
        const kmLeft = task.targetMileage - currentMileage;
        let kmStatusText = "";

        if (kmLeft <= 0) {
            kmStatusText = `<span style="color: #ef4444; font-weight: bold;">(Пора заменить! Просрочено на ${Math.abs(kmLeft)} км)</span>`;
        } else {
            kmStatusText = `<span style="color: #fbbf24;">(Осталось: ${kmLeft} км)</span>`;
        }

        li.innerHTML = `
            <div>
                <strong>${task.detail}</strong> [${task.category}]<br>
                <small>План на: ${task.targetMileage} км — ${kmStatusText}</small>
            </div>
            <button type="button" class="btn-delete" onclick="deleteTask(${task.id})">Удалить</button>
        `;
        listContainer.appendChild(li);
    });
}

function deleteTask(taskId) {
    appData.tasks = appData.tasks.filter(t => t.id !== taskId);
    localStorage.setItem('autologix_tasks', JSON.stringify(appData.tasks));
    renderUserTasks();
}

// Переключение табов справочного регламента
function toggleMaintenanceCategory(categoryId, tabId) {
    document.querySelectorAll(".maintenance-details").forEach(el => el.style.display = "none");
    document.querySelectorAll(".tab-btn").forEach(btn => btn.classList.remove("active-tab"));
    
    document.getElementById(categoryId).style.display = "block";
    document.getElementById(tabId).classList.add("active-tab");
}

// Генерация PDF отчета
function exportToPDF() {
    const element = document.getElementById('pdf-content');
    const opt = {
        margin:       10,
        filename:     'AutologixPro_Report.pdf',
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, backgroundColor: '#0f172a' },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(element).save();
}

// Рендеринг столбчатой диаграммы Chart.js
function initChart() {
    const canvas = document.getElementById('expensesChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    const totals = { "Топливо": 0, "ТО и Ремонт": 0, "Страховка/Налоги": 0, "Мойка/Уход": 0 };
    appData.expenses.forEach(e => {
        if (totals[e.category] !== undefined) totals[e.category] += e.amount;
    });

    if (expensesChart) expensesChart.destroy();

    expensesChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: Object.keys(totals),
            datasets: [{
                label: 'Затраты (₸)',
                data: Object.values(totals),
                backgroundColor: ['#38bdf8', '#10b981', '#f59e0b', '#ef4444']
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { labels: { color: '#f8fafc' } } },
            scales: {
                x: { ticks: { color: '#94a3b8' }, grid: { color: '#334155' } },
                y: { ticks: { color: '#94a3b8' }, grid: { color: '#334155' } }
            }
        }
    });
}