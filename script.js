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
    resultsArea.innerHTML = "<h3>請勾選單字表：</h3>";
    wordsList.forEach((item, index) => {
        // 現在 item 是一個物件 {word, translation, ...}
        resultsArea.innerHTML += `
            <div class="word-item" data-index="${index}">
                <input type="checkbox" id="w-${index}" checked>
                <div style="flex-grow:1; margin-left:10px;">
                    <input type="text" value="${item.word}" id="text-${index}" class="edit-input" style="width:90%">
                    <div style="font-size:0.8rem; color:gray;">${item.translation}</div>
                </div>
            </div>
        `;
    });
}

// --- 修改「開始測驗」的邏輯，抓取修正後的文字 ---
startBtn.addEventListener('click', () => {
    const originalWords = [...wordsList]; // 備份原始物件資料
    wordsList = [];
    const items = document.querySelectorAll('.word-item');
    items.forEach((itemDom) => {
        const index = itemDom.getAttribute('data-index');
        const checkbox = itemDom.querySelector('input[type="checkbox"]');
        const textInput = itemDom.querySelector('.edit-input');
        
        if (checkbox.checked) {
            // 找出原本對應的物件，並更新可能被修改過的 word
            let wordObj = originalWords[index];
            wordObj.word = textInput.value.trim();
            wordsList.push(wordObj);
        }
    });

    if (wordsList.length > 0) {
        wordsList.sort(() => Math.random() - 0.5);
        currentWordIndex = 0;
        showQuestion();
        captureSection.classList.add('hidden');
        quizSection.classList.remove('hidden');
    }
});

function showQuestion() {
    const item = wordsList[currentWordIndex];
    quizWordDisplay.innerText = item.word; 
    
    // 增加詳細資訊的顯示區 (翻譯、例句、同義詞)
    const infoHtml = `
        <div style="margin-top:20px; text-align:left; background:#f9f9f9; padding:15px; border-radius:10px;">
            <p><strong>📖 翻譯：</strong>${item.translation}</p>
            <p><strong>📝 例句：</strong><br><small>${item.example}</small></p>
            ${item.synonyms && item.synonyms.length > 0 ? `<p><strong>🔗 同義詞：</strong>${item.synonyms.join(', ')}</p>` : ''}
        </div>
    `;
    
    // 這裡我們把資訊塞在進度顯示下方
    progressDisplay.innerHTML = `第 ${currentWordIndex + 1} / ${wordsList.length} 題${infoHtml}`;
}

// --- 發音優化 ---
document.getElementById('speak-btn').addEventListener('click', () => {
    const item = wordsList[currentWordIndex];
    if (!item) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(item.word);
    
    // 重新獲取最新的語音列表 (有些瀏覽器動態載入比較慢)
    const voices = window.speechSynthesis.getVoices();
    
    // 優先順序：美式英文 -> 任何英文 -> 第一個可用的
    const enVoice = voices.find(v => v.lang === 'en-US') || 
                    voices.find(v => v.lang.includes('en')) ||
                    voices[0];

    if (enVoice) utterance.voice = enVoice;

    utterance.lang = 'en-US';
    utterance.rate = 0.7; // <--- 改這裡！(越高越快，建議範圍 0.5 ~ 1.0)
    utterance.pitch = 1.1;  // 稍微提高音高，讓語調更有精神
    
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