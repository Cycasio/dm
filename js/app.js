/* ============================================
   糖尿病風險預測系統 - 應用程式邏輯
   參考標準：FINDRISC (Finnish Diabetes Risk Score)
   ============================================ */

// ---- 表單步驟控制 ----

let currentStep = 1;
const totalSteps = 3;

function updateProgress() {
    const fill = document.getElementById('progressFill');
    const steps = document.querySelectorAll('.progress-steps .step');

    fill.style.width = `${(currentStep / totalSteps) * 100}%`;

    steps.forEach((step, index) => {
        step.classList.remove('active', 'completed');
        if (index + 1 < currentStep) {
            step.classList.add('completed');
        } else if (index + 1 === currentStep) {
            step.classList.add('active');
        }
    });
}

function showStep(step) {
    document.querySelectorAll('.form-step').forEach(el => el.classList.remove('active'));
    document.getElementById(`step${step}`).classList.add('active');
    currentStep = step;
    updateProgress();
}

function validateStep(step) {
    const stepEl = document.getElementById(`step${step}`);
    const required = stepEl.querySelectorAll('[required]');
    let valid = true;

    required.forEach(input => {
        if (input.type === 'radio') {
            const name = input.name;
            const checked = stepEl.querySelector(`input[name="${name}"]:checked`);
            if (!checked) {
                valid = false;
                highlightRadioGroup(name, stepEl);
            }
        } else if (!input.value) {
            valid = false;
            input.classList.add('input-error');
            setTimeout(() => input.classList.remove('input-error'), 2000);
        }
    });

    if (!valid) {
        showNotification('請填寫所有必填欄位', 'warning');
    }

    return valid;
}

function highlightRadioGroup(name, container) {
    const cards = container.querySelectorAll(`input[name="${name}"]`);
    cards.forEach(input => {
        const content = input.nextElementSibling;
        if (content) {
            content.classList.add('input-error');
            setTimeout(() => content.classList.remove('input-error'), 2000);
        }
    });
}

function nextStep(current) {
    if (!validateStep(current)) return;
    if (current < totalSteps) {
        showStep(current + 1);
        window.scrollTo({ top: document.getElementById('assessment').offsetTop - 80, behavior: 'smooth' });
    }
}

function prevStep(current) {
    if (current > 1) {
        showStep(current - 1);
        window.scrollTo({ top: document.getElementById('assessment').offsetTop - 80, behavior: 'smooth' });
    }
}

// ---- BMI 即時計算 ----

function calculateBMI() {
    const height = parseFloat(document.getElementById('height').value);
    const weight = parseFloat(document.getElementById('weight').value);
    const display = document.getElementById('bmiDisplay');
    const valueEl = document.getElementById('bmiValue');
    const categoryEl = document.getElementById('bmiCategory');

    if (height && weight && height > 0) {
        const heightM = height / 100;
        const bmi = weight / (heightM * heightM);
        const bmiRounded = bmi.toFixed(1);

        valueEl.textContent = bmiRounded;
        display.style.display = 'flex';

        categoryEl.className = 'bmi-category';
        if (bmi < 18.5) {
            categoryEl.textContent = '體重過輕';
            categoryEl.classList.add('bmi-underweight');
        } else if (bmi < 24) {
            categoryEl.textContent = '正常範圍';
            categoryEl.classList.add('bmi-normal');
        } else if (bmi < 27) {
            categoryEl.textContent = '過重';
            categoryEl.classList.add('bmi-overweight');
        } else {
            categoryEl.textContent = '肥胖';
            categoryEl.classList.add('bmi-obese');
        }
    } else {
        display.style.display = 'none';
    }
}

document.getElementById('height').addEventListener('input', calculateBMI);
document.getElementById('weight').addEventListener('input', calculateBMI);

// ---- 風險計算引擎 ----

function calculateRiskScore(data) {
    let score = 0;
    const breakdown = [];

    // 1. 年齡評分 (0-5 分)
    const ageScore = parseInt(data.age);
    score += ageScore;
    breakdown.push({
        label: '年齡',
        score: ageScore,
        maxScore: 5,
        risk: ageScore <= 1 ? 'low' : ageScore <= 3 ? 'medium' : 'high'
    });

    // 2. BMI 評分 (0-3 分)
    const heightM = data.height / 100;
    const bmi = data.weight / (heightM * heightM);
    let bmiScore = 0;
    if (bmi >= 30) bmiScore = 3;
    else if (bmi >= 27) bmiScore = 2;
    else if (bmi >= 24) bmiScore = 1;
    score += bmiScore;
    breakdown.push({
        label: `BMI（${bmi.toFixed(1)}）`,
        score: bmiScore,
        maxScore: 3,
        risk: bmiScore === 0 ? 'low' : bmiScore <= 1 ? 'medium' : 'high'
    });

    // 3. 腰圍評分 (0-3 分)
    const waist = data.waist;
    const isMale = data.gender === 'male';
    let waistScore = 0;
    if (isMale) {
        if (waist >= 102) waistScore = 3;
        else if (waist >= 94) waistScore = 2;
        else if (waist >= 90) waistScore = 1;
    } else {
        if (waist >= 88) waistScore = 3;
        else if (waist >= 80) waistScore = 2;
        else if (waist >= 70) waistScore = 1;
    }
    score += waistScore;
    breakdown.push({
        label: `腰圍（${waist} cm）`,
        score: waistScore,
        maxScore: 3,
        risk: waistScore === 0 ? 'low' : waistScore <= 1 ? 'medium' : 'high'
    });

    // 4. 運動評分 (0-2 分)
    const exerciseScore = data.exercise === '1' ? 0 : 2;
    score += exerciseScore;
    breakdown.push({
        label: '體能活動',
        score: exerciseScore,
        maxScore: 2,
        risk: exerciseScore === 0 ? 'low' : 'high'
    });

    // 5. 飲食評分 (0-1 分)
    const dietScore = data.diet === '1' ? 0 : 1;
    score += dietScore;
    breakdown.push({
        label: '蔬果攝取',
        score: dietScore,
        maxScore: 1,
        risk: dietScore === 0 ? 'low' : 'medium'
    });

    // 6. 吸菸 (0-1 分)
    const smokingScore = parseInt(data.smoking);
    score += smokingScore;
    breakdown.push({
        label: '吸菸狀態',
        score: smokingScore,
        maxScore: 1,
        risk: smokingScore === 0 ? 'low' : 'high'
    });

    // 7. 睡眠 (0-2 分)
    const sleepScore = parseInt(data.sleep);
    score += sleepScore;
    breakdown.push({
        label: '睡眠品質',
        score: sleepScore,
        maxScore: 2,
        risk: sleepScore === 0 ? 'low' : sleepScore === 1 ? 'medium' : 'high'
    });

    // 8. 高血壓 (0-2 分)
    const hypertensionScore = parseInt(data.hypertension) * 2;
    score += hypertensionScore;
    breakdown.push({
        label: '高血壓病史',
        score: hypertensionScore,
        maxScore: 2,
        risk: hypertensionScore === 0 ? 'low' : 'high'
    });

    // 9. 高血糖 (0-2 分)
    const glucoseScore = parseInt(data.highGlucose) * 2;
    score += glucoseScore;
    breakdown.push({
        label: '血糖偏高紀錄',
        score: glucoseScore,
        maxScore: 2,
        risk: glucoseScore === 0 ? 'low' : 'high'
    });

    // 10. 家族史 (0-3 分)
    const familyMap = { '0': 0, '1': 1, '2': 3 };
    const familyScore = familyMap[data.familyHistory] || 0;
    score += familyScore;
    breakdown.push({
        label: '家族糖尿病史',
        score: familyScore,
        maxScore: 3,
        risk: familyScore === 0 ? 'low' : familyScore === 1 ? 'medium' : 'high'
    });

    // 11. 症狀附加分 (0-2 分)
    const symptomCount = data.symptoms ? data.symptoms.filter(s => s !== 'none').length : 0;
    let symptomScore = 0;
    if (symptomCount >= 3) symptomScore = 2;
    else if (symptomCount >= 1) symptomScore = 1;
    score += symptomScore;
    breakdown.push({
        label: `相關症狀（${symptomCount} 項）`,
        score: symptomScore,
        maxScore: 2,
        risk: symptomScore === 0 ? 'low' : symptomScore === 1 ? 'medium' : 'high'
    });

    return { score, breakdown, bmi };
}

// ---- 風險等級判定 ----

function getRiskLevel(score) {
    if (score <= 7) {
        return {
            level: 'low',
            label: '低風險',
            className: 'level-low',
            description: '根據您的評估結果，您目前的糖尿病風險較低。繼續保持良好的生活習慣，並定期進行健康檢查，可以有效維持健康狀態。',
            probability: '約 1%（10年內罹患第二型糖尿病的機率）'
        };
    } else if (score <= 14) {
        return {
            level: 'moderate',
            label: '中等風險',
            className: 'level-moderate',
            description: '您具有部分糖尿病風險因子。建議積極改善生活方式，包括增加運動量、調整飲食習慣，並定期追蹤血糖。及早調整可以有效降低風險。',
            probability: '約 4%（10年內罹患第二型糖尿病的機率）'
        };
    } else if (score <= 20) {
        return {
            level: 'high',
            label: '高風險',
            className: 'level-high',
            description: '您的評估結果顯示較高的糖尿病風險。強烈建議您就醫進行詳細的血糖檢測，並在醫療專業人員的指導下進行生活方式調整。',
            probability: '約 17%（10年內罹患第二型糖尿病的機率）'
        };
    } else {
        return {
            level: 'very-high',
            label: '極高風險',
            className: 'level-very-high',
            description: '您的多項指標顯示極高的糖尿病風險。請儘快就醫，進行完整的血糖和相關代謝檢查。早期發現、早期治療是最重要的。',
            probability: '約 50%（10年內罹患第二型糖尿病的機率）'
        };
    }
}

// ---- 建議生成 ----

function getRecommendations(data, score, bmi) {
    const recommendations = [];

    // 依據 BMI
    if (bmi >= 24) {
        recommendations.push({
            icon: '⚖️',
            title: '體重管理',
            text: `您的 BMI 為 ${bmi.toFixed(1)}，建議逐步減輕體重。研究顯示，減少 5-7% 的體重可以降低 58% 的糖尿病風險。建議設定合理的減重目標，每週減少 0.5-1 公斤。`
        });
    }

    // 依據運動
    if (data.exercise === '0') {
        recommendations.push({
            icon: '🏃‍♂️',
            title: '增加體能活動',
            text: '建議每天至少進行 30 分鐘中等強度的有氧運動（如快走、游泳、騎自行車）。可以從每天 10 分鐘開始，逐步增加運動時間和強度。'
        });
    }

    // 依據飲食
    if (data.diet === '0') {
        recommendations.push({
            icon: '🥦',
            title: '改善飲食習慣',
            text: '建議每天攝取至少 3 份蔬菜和 2 份水果。選擇全穀類取代精製碳水化合物，增加膳食纖維攝取，減少含糖飲料和加工食品。'
        });
    }

    // 依據吸菸
    if (data.smoking === '1') {
        recommendations.push({
            icon: '🚭',
            title: '戒菸建議',
            text: '吸菸會顯著增加糖尿病風險。建議諮詢醫師制定戒菸計劃，也可以撥打戒菸專線 0800-636363 獲取免費諮詢。'
        });
    }

    // 依據睡眠
    if (parseInt(data.sleep) >= 1) {
        recommendations.push({
            icon: '😴',
            title: '改善睡眠品質',
            text: '良好的睡眠對血糖控制至關重要。建議維持規律的作息時間，每天睡眠 7-9 小時，睡前避免使用電子產品，保持臥室安靜舒適。'
        });
    }

    // 依據高血壓
    if (data.hypertension === '1') {
        recommendations.push({
            icon: '💊',
            title: '血壓控制',
            text: '高血壓與糖尿病有密切關聯。請遵從醫囑規律服藥，減少鈉鹽攝取（每日不超過 6 公克），定期量測血壓並記錄。'
        });
    }

    // 依據血糖
    if (data.highGlucose === '1') {
        recommendations.push({
            icon: '🩸',
            title: '定期血糖監測',
            text: '曾有血糖偏高紀錄者屬於高風險族群。建議每 3-6 個月進行一次空腹血糖和糖化血色素（HbA1c）檢測，及早發現異常。'
        });
    }

    // 依據家族史
    if (parseInt(data.familyHistory) >= 1) {
        recommendations.push({
            icon: '👨‍👩‍👧‍👦',
            title: '家族風險關注',
            text: '有糖尿病家族史者風險較高。建議從 30 歲起每年進行一次血糖篩檢，並且提醒家人也一同關注糖尿病預防。'
        });
    }

    // 通用建議
    if (score <= 7) {
        recommendations.push({
            icon: '✅',
            title: '持續保持',
            text: '您目前的風險較低，請繼續保持良好的生活方式。建議每年進行一次健康檢查，包含空腹血糖檢測。'
        });
    }

    // 就醫建議
    if (score > 14) {
        recommendations.push({
            icon: '🏥',
            title: '建議就醫檢查',
            text: '鑑於您的風險評估結果，強烈建議您盡快至內分泌科或新陳代謝科進行專業檢查，包括空腹血糖、口服葡萄糖耐量試驗（OGTT）及糖化血色素（HbA1c）檢測。'
        });
    }

    return recommendations;
}

// ---- 結果顯示 ----

function displayResult(score, breakdown, bmi, data) {
    const riskLevel = getRiskLevel(score);
    const recommendations = getRecommendations(data, score, bmi);

    // 隱藏表單，顯示結果
    document.getElementById('assessment').style.display = 'none';
    const resultSection = document.getElementById('result');
    resultSection.style.display = 'block';
    window.scrollTo({ top: resultSection.offsetTop - 80, behavior: 'smooth' });

    // 動畫更新分數
    animateScore(score);

    // 更新指針角度（最高 26 分，-90 到 90 度）
    const angle = -90 + (score / 26) * 180;
    setTimeout(() => {
        document.getElementById('gaugeNeedle').setAttribute('transform', `rotate(${angle}, 100, 100)`);
    }, 300);

    // 更新風險等級
    const badge = document.getElementById('levelBadge');
    badge.textContent = riskLevel.label;
    badge.className = `level-badge ${riskLevel.className}`;
    document.getElementById('levelDescription').innerHTML =
        `${riskLevel.description}<br><small style="color:var(--text-light);">${riskLevel.probability}</small>`;

    // 渲染風險因子分析
    const breakdownContainer = document.getElementById('breakdownItems');
    breakdownContainer.innerHTML = breakdown.map(item => `
        <div class="breakdown-item risk-${item.risk}">
            <span class="breakdown-label">${item.label}</span>
            <span class="breakdown-value">${item.score} / ${item.maxScore} 分</span>
        </div>
    `).join('');

    // 渲染個人化建議
    const recContainer = document.getElementById('recommendationsList');
    recContainer.innerHTML = recommendations.map(rec => `
        <div class="recommendation-item">
            <span class="recommendation-icon">${rec.icon}</span>
            <div class="recommendation-text">
                <strong>${rec.title}</strong>
                ${rec.text}
            </div>
        </div>
    `).join('');
}

function animateScore(target) {
    const scoreEl = document.getElementById('gaugeScore');
    let current = 0;
    const duration = 1000;
    const increment = target / (duration / 16);

    function update() {
        current += increment;
        if (current >= target) {
            scoreEl.textContent = target;
            return;
        }
        scoreEl.textContent = Math.floor(current);
        requestAnimationFrame(update);
    }

    requestAnimationFrame(update);
}

// ---- 表單提交 ----

document.getElementById('riskForm').addEventListener('submit', function (e) {
    e.preventDefault();

    if (!validateStep(3)) return;

    const formData = new FormData(this);
    const data = {
        age: formData.get('age'),
        gender: formData.get('gender'),
        height: parseFloat(formData.get('height')),
        weight: parseFloat(formData.get('weight')),
        waist: parseFloat(formData.get('waist')),
        exercise: formData.get('exercise'),
        diet: formData.get('diet'),
        smoking: formData.get('smoking'),
        sleep: formData.get('sleep'),
        hypertension: formData.get('hypertension'),
        highGlucose: formData.get('highGlucose'),
        familyHistory: formData.get('familyHistory'),
        symptoms: formData.getAll('symptoms')
    };

    const { score, breakdown, bmi } = calculateRiskScore(data);
    displayResult(score, breakdown, bmi, data);
});

// ---- 重置表單 ----

function resetForm() {
    document.getElementById('riskForm').reset();
    document.getElementById('bmiDisplay').style.display = 'none';
    document.getElementById('result').style.display = 'none';
    document.getElementById('assessment').style.display = 'block';
    document.getElementById('gaugeNeedle').setAttribute('transform', 'rotate(-90, 100, 100)');
    showStep(1);
    window.scrollTo({ top: document.getElementById('assessment').offsetTop - 80, behavior: 'smooth' });
}

// ---- 列印報告 ----

function printResult() {
    window.print();
}

// ---- 通知訊息 ----

function showNotification(message, type) {
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();

    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        left: 50%;
        transform: translateX(-50%);
        padding: 12px 24px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        z-index: 9999;
        animation: slideDown 0.3s ease;
        background: ${type === 'warning' ? '#fef3c7' : '#dcfce7'};
        color: ${type === 'warning' ? '#92400e' : '#166534'};
        border: 1px solid ${type === 'warning' ? '#fde68a' : '#bbf7d0'};
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// 動態注入動畫 CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes slideDown {
        from { opacity: 0; transform: translateX(-50%) translateY(-10px); }
        to { opacity: 1; transform: translateX(-50%) translateY(0); }
    }
    @keyframes fadeOut {
        from { opacity: 1; }
        to { opacity: 0; }
    }
    .input-error {
        border-color: #dc2626 !important;
        box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.15) !important;
        animation: shake 0.4s ease;
    }
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-4px); }
        75% { transform: translateX(4px); }
    }
`;
document.head.appendChild(style);

// ---- 平滑滾動支援（導航連結）----

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            const offset = 80;
            const top = target.getBoundingClientRect().top + window.pageYOffset - offset;
            window.scrollTo({ top, behavior: 'smooth' });
        }
    });
});
