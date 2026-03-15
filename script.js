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

// --- 辨識邏輯監聽器 (只保留這一個) ---
imageInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // 統一呼叫處理函數
    handleOCR(file);
});

// 統一的辨識呼叫邏輯
async function handleOCR(file) {
    statusDiv.innerText = "正在連線 AI 中繼站 (家中 PC)...";
    resultsArea.innerHTML = ""; // 清空舊結果

    // 從網址列抓取 token (確保安全性)
    const urlParams = new URLSearchParams(window.location.search);
    const userToken = urlParams.get('token'); 

    const reader = new FileReader();
    reader.onloadend = async () => {
        const base64Image = reader.result;
        
        try {
            const response = await fetch("https://magnipotent-nontheatrically-latina.ngrok-free.dev/api/quiz-ocr", {
                method: "POST",
                headers: { 
                    "Content-Type": "application/json",
                    "X-API-KEY": "EnglishQuizSecret888",
                    "X-ACCESS-TOKEN": userToken || "" 
                },
                body: JSON.stringify({ image: base64Image })
            });

            // 處理授權失敗
            if (response.status === 403) {
                statusDiv.innerText = "🚫 存取被拒：請使用正確的授權連結。";
                return;
            }

            const result = await response.json();

            if (result.success) {
                wordsList = result.words;
                statusDiv.innerText = `辨識完成！AI 發現了 ${wordsList.length} 個單字。`;
                displayWordChoices(); // 顯示勾選畫面
                startBtn.classList.remove('hidden');
            } else {
                statusDiv.innerText = "AI 辨識發生錯誤：" + result.error;
            }
        } catch (err) {
            statusDiv.innerText = "無法連線到 AI 中繼站，請確認電腦已啟動。";
            console.error("Fetch Error:", err);
        }
    };
    reader.readAsDataURL(file);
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
    // 1. 中間大字直接顯示正確單字
    quizWordDisplay.innerText = wordsList[currentWordIndex]; 
    quizWordDisplay.style.color = "#333";
    
    // 2. 下方進度顯示，移除原本的小字答案
    progressDisplay.innerHTML = `第 ${currentWordIndex + 1} / ${wordsList.length} 題`;
}

// --- 發音優化 ---
document.getElementById('speak-btn').addEventListener('click', () => {
    const word = wordsList[currentWordIndex];
    if (!word) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(word);
    
    // 重新獲取最新的語音列表 (有些瀏覽器動態載入比較慢)
    const voices = window.speechSynthesis.getVoices();
    
    // 優先順序：美式英文 -> 任何英文 -> 第一個可用的
    const enVoice = voices.find(v => v.lang === 'en-US') || 
                    voices.find(v => v.lang.includes('en')) ||
                    voices[0];

    if (enVoice) utterance.voice = enVoice;

    utterance.lang = 'en-US';
    utterance.rate = 0.7; // <--- 改這裡！(越高越快，建議範圍 0.5 ~ 1.0)
    utterance.pitch = 1.2;  // 稍微提高音高，讓語調更有精神
    
    window.speechSynthesis.speak(utterance);
});

// 正確：下一題
document.getElementById('correct-btn').addEventListener('click', () => {
    if (currentWordIndex < wordsList.length - 1) {
        currentWordIndex++;
        showQuestion();
    } else {
        // 完成測驗特效
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
        setTimeout(() => {
            alert("🎉 太棒了！全部測驗通過！");
            location.reload();
        }, 1500);
    }
});