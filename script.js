let wordsList = [];
let currentWordIndex = 0;

const imageInput = document.getElementById('image-input');
const statusDiv = document.getElementById('status');
const resultsArea = document.getElementById('ocr-results');
const startBtn = document.getElementById('start-quiz-btn');
const quizSection = document.getElementById('quiz-section');
const captureSection = document.getElementById('capture-section');
const quizWordDisplay = document.getElementById('quiz-word');
const progressDisplay = document.getElementById('progress');

// --- 辨識邏輯 ---
imageInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    statusDiv.innerText = "正在辨識單字中...";
    resultsArea.innerHTML = "";
    Tesseract.recognize(file, 'eng').then(({ data: { text } }) => {
        processOCR(text);
    });
});

function processOCR(rawText) {
    // 1. 先將文字轉小寫
    const cleanText = rawText.toLowerCase().replace(/\n/g, " ");

    // 2. 建立一個嚴格的過濾清單
    // 只抓取長度為 3~15 之間的純英文字母單字
    // 並且排除常見的詞性縮寫
    const forbidden = ['adj', 'adv', 'det', 'noun', 'verb', 'pe', 'or'];
    const words = cleanText.match(/[a-z]{3,15}/g) || [];
    
    // 3. 過濾掉重複、亂碼與詞性標籤
    wordsList = [...new Set(words)]
        .filter(w => !forbidden.includes(w))
        .filter(w => w.length > 2); // 排除 ba, eh, ir 等短亂碼

    if (wordsList.length > 0) {
        statusDiv.innerText = `辨識完成！建議您剔除不正確的單字。`;
        displayWordChoices();
        startBtn.classList.remove('hidden');
    } else {
        statusDiv.innerText = "辨識失敗，請嘗試拍更近一點。";
    }
}

function displayWordChoices() {
    resultsArea.innerHTML = "<h3>請勾選或修正單字：</h3>";
    wordsList.forEach((word, index) => {
        resultsArea.innerHTML += `
            <div class="word-item">
                <input type="checkbox" id="w-${index}" checked>
                <input type="text" value="${word}" id="text-${index}" class="edit-input">
            </div>
        `;
    });
}

// --- 修改「開始測驗」的邏輯，抓取修正後的文字 ---
startBtn.addEventListener('click', () => {
    wordsList = [];
    const items = document.querySelectorAll('.word-item');
    items.forEach((item, index) => {
        const checkbox = item.querySelector('input[type="checkbox"]');
        const textInput = item.querySelector('.edit-input');
        // 只抓取有勾選且被媽媽修正後的文字
        if (checkbox.checked) {
            wordsList.push(textInput.value.trim()); // trim() 可以去除文字前後的空白
        }
    });

    if (wordsList.length > 0) {
        // 洗牌 (亂數排列)
        wordsList.sort(() => Math.random() - 0.5);
        currentWordIndex = 0;
        showQuestion();
        captureSection.classList.add('hidden');
        quizSection.classList.remove('hidden');
    }
});

function showQuestion() {
    // 關鍵修改：顯示目前的單字讓媽媽看，但小孩那邊可以透過擺放位置避開
    quizWordDisplay.innerText = "???"; 
    quizWordDisplay.style.color = "#333";
    progressDisplay.innerHTML = `
        第 ${currentWordIndex + 1} / ${wordsList.length} 題<br>
        <small style="color: #666;">題目答案：<b id="mom-answer">${wordsList[currentWordIndex]}</b></small>
    `;
}

// --- 發音優化 ---
document.getElementById('speak-btn').addEventListener('click', () => {
    const word = wordsList[currentWordIndex];
    if (!word) return;

    // 先取消掉正在說的話，避免重疊
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(word);
    
    // 強制尋找英文語音包
    const voices = window.speechSynthesis.getVoices();
    const enVoice = voices.find(v => v.lang.includes('en-US')) || voices.find(v => v.lang.includes('en'));
    if (enVoice) utterance.voice = enVoice;

    utterance.lang = 'en-US';
    utterance.rate = 0.7; // 速度慢一點點
    utterance.pitch = 1; 
    
    window.speechSynthesis.speak(utterance);
});

// 錯了：顯示一下正確答案
document.getElementById('wrong-btn').addEventListener('click', () => {
    quizWordDisplay.innerText = wordsList[currentWordIndex];
    quizWordDisplay.style.color = "#dc3545"; // 變紅色
    setTimeout(() => {
        quizWordDisplay.innerText = "???";
        quizWordDisplay.style.color = "#333";
    }, 2000);
});

// 正確：下一題
document.getElementById('correct-btn').addEventListener('click', () => {
    if (currentWordIndex < wordsList.length - 1) {
        currentWordIndex++;
        showQuestion();
    } else {
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
        setTimeout(() => {
            alert("🎉 太棒了！全部測驗通過！");
            location.reload();
        }, 1500);
    }
});