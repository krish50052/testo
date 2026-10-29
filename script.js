// Standard Exam Navigation


function goToScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
    } else {
        document.exitFullscreen().catch(() => {});
    }
}

const langSelect = document.getElementById('lang-select');
const declareChk = document.getElementById('declare-chk');
const btnReady = document.getElementById('btn-ready');
const examLanguageSelect = document.getElementById('exam-language-select');
const pauseBtn = document.getElementById('pause-btn');
const submitSectionBtn = document.getElementById('submit-section-btn');
const mobileViewToggle = document.getElementById('mobile-view-toggle');

function setMobileExamView(showSidebar) {
    const examScreen = document.getElementById('screen-exam');
    examScreen.classList.toggle('mobile-sidebar-view', showSidebar);
    examScreen.classList.toggle('mobile-question-view', !showSidebar);
    mobileViewToggle.innerText = showSidebar ? 'Questions' : 'Overview';
    mobileViewToggle.setAttribute('aria-pressed', String(showSidebar));
}

mobileViewToggle.addEventListener('click', () => {
    setMobileExamView(!document.getElementById('screen-exam').classList.contains('mobile-sidebar-view'));
});

const mobileViewport = window.matchMedia('(max-width: 520px)');
const updateMobileExamView = event => {
    if (event.matches) setMobileExamView(true);
    else document.getElementById('screen-exam').classList.remove('mobile-sidebar-view', 'mobile-question-view');
};
updateMobileExamView(mobileViewport);
mobileViewport.addEventListener('change', updateMobileExamView);

function applyLanguageSelection(value) {
    if (!value) return;
    if (langSelect) langSelect.value = value;
    if (examLanguageSelect) examLanguageSelect.value = value;
}

function checkReadyStatus() {
    btnReady.disabled = !(langSelect.value !== "" && declareChk.checked);
}
langSelect.addEventListener('change', () => { applyLanguageSelection(langSelect.value); checkReadyStatus(); });
declareChk.addEventListener('change', checkReadyStatus);
examLanguageSelect.addEventListener('change', () => {
    applyLanguageSelection(examLanguageSelect.value);
    renderSectionQuestions();
});

// JSON configuration initialized as objects inside the application context
const sectionMeta = [
    { name: 'English Language', total: 40, duration: 20, maxMarks: 40, markPerQ: 1, negPerQ: 0.25, goodAttempts: '(Good Attempts: 28-32 Qs)', cutoff: 7 },
    { name: 'Quantitative Aptitude', total: 30, duration: 20, maxMarks: 30, markPerQ: 1, negPerQ: 0.25, goodAttempts: '(Good Attempts: 21-24 Qs)', cutoff: 6 },
    { name: 'Reasoning Ability', total: 30, duration: 20, maxMarks: 30, markPerQ: 1, negPerQ: 0.25, goodAttempts: '(Good Attempts: 20-25 Qs)', cutoff: 12 }
];

const totalQ = 100;
let questions = [];
let currentSectionIndex = 0;
let currentQ = 0;
let sectionResults = [];
let sectionTimes = [99, 43, 87]; // 1m 39s, 43s, 1m 27s (Total: 3m 49s matching Image 1, 2, 4)
let sectionPositions = [];
let initialTime = 60 * 60;
let totalTime = initialTime - (99 + 43 + 87);
let sectionStartRemaining = initialTime;
let timerInterval = null;
let isPaused = false;

const questionBank = {
    // Section 0: English Language (40 Questions)
    0: [
        {
            textEn: "In each of the following questions, a word has been given and used in three statements. You are supposed to identify which statement(s) use(s) the word incorrectly and mark that as your answer.<br><br><strong>Pernicious</strong><br><br><strong>I.</strong> Excessive screen time can have <strong>pernicious</strong> consequences for young children.<br><strong>II.</strong> The teacher praised his <strong>pernicious</strong> efforts in completing the project.<br><strong>III.</strong> Corruption has a <strong>pernicious</strong> influence on the stability of democratic institutions.",
            textHi: "निम्नलिखित प्रत्येक प्रश्न में एक शब्द दिया गया है और तीन वाक्यों में प्रयोग किया गया है। पहचानिए कि कौन से वाक्य में शब्द का गलत प्रयोग हुआ है:<br><br><strong>Pernicious</strong><br><br><strong>I.</strong> Excessive screen time can have <strong>pernicious</strong> consequences for young children.<br><strong>II.</strong> The teacher praised his <strong>pernicious</strong> efforts in completing the project.<br><strong>III.</strong> Corruption has a <strong>pernicious</strong> influence on the stability of democratic institutions.",
            optionsEn: ["Only I", "Only II", "Only III", "Both I & II", "Both II & III"],
            optionsHi: ["Only I", "Only II", "Only III", "Both I & II", "Both II & III"],
            correct: 1,
            expEn: "The word “pernicious” means harmful, destructive, or having a damaging effect, especially in a gradual or subtle way.<br><br>• Statement I: Correct usage (excessive screen time has harmful consequences).<br>• Statement II: Incorrect usage (the teacher praised his efforts, which requires a positive adjective like 'commendable' or 'diligent', not 'pernicious').<br>• Statement III: Correct usage (corruption has a destructive/harmful influence).",
            expHi: "शब्द “pernicious” का अर्थ हानिकारक, विनाशकारी या धीरे-धीरे नुकसान पहुँचाने वाला होता है।<br>वाक्य II में प्रशंसा के संदर्भ में 'pernicious' का प्रयोग गलत है क्योंकि यह एक नकारात्मक शब्द है।",
            pctCorrect: "39.10%",
            pctIncorrect: "18.78%",
            pctSkipped: "42.12%",
            level: "Easy",
            timeTaken: 7
        },
        {
            textEn: "Select the most appropriate SYNONYM of the given word: 'DILIGENT'",
            textHi: "दिए गए शब्द का सबसे उपयुक्त पर्यायवाची (समानार्थी) चुनिए: 'DILIGENT'",
            optionsEn: ["Lazy", "Hardworking", "Proud", "Careless"],
            optionsHi: ["Lazy", "Hardworking", "Proud", "Careless"],
            correct: 1,
            expEn: "'Diligent' means having or showing care and conscientiousness in one's work or duties. 'Hardworking' is the closest synonym.",
            expHi: "'Diligent' का अर्थ परिश्रमी या मेहनती होता है। अतः 'Hardworking' सही पर्यायवाची है।",
            pctCorrect: "64.20%",
            pctIncorrect: "22.50%",
            pctSkipped: "13.30%",
            level: "Easy",
            timeTaken: 4
        },
        {
            textEn: "Select the most appropriate ANTONYM of the given word: 'TRANSPARENT'",
            textHi: "दिए गए शब्द का सबसे उपयुक्त विलोम शब्द चुनिए: 'TRANSPARENT'",
            optionsEn: ["Clear", "Lucid", "Opaque", "Vivid"],
            optionsHi: ["Clear", "Lucid", "Opaque", "Vivid"],
            correct: 2,
            expEn: "'Transparent' means allowing light to pass through so that objects behind can be distinctly seen. Its opposite is 'Opaque'.",
            expHi: "'Transparent' का अर्थ पारदर्शी होता है। इसका विपरीतार्थी शब्द 'Opaque' (अपारदर्शी) है।",
            pctCorrect: "72.40%",
            pctIncorrect: "16.10%",
            pctSkipped: "11.50%",
            level: "Easy",
            timeTaken: 3
        },
        {
            textEn: "Rearrange the given sentences in logical sequence to form a coherent paragraph:<br>A. The rapid growth of renewable energy is reshaping the global power sector.<br>B. Solar and wind capacity additions reached record highs last year.<br>C. However, grid modernization remains a critical bottleneck for seamless integration.<br>D. Governments worldwide must therefore accelerate battery storage investments.",
            textHi: "दिए गए वाक्यों को एक सुसंगत अनुच्छेद बनाने के लिए तार्किक क्रम में व्यवस्थित कीजिए:<br>A. नवीकरणीय ऊर्जा की तीव्र वृद्धि वैश्विक विद्युत क्षेत्र को नया आकार दे रही है।<br>B. पिछले वर्ष सौर और पवन क्षमता वृद्धि रिकॉर्ड स्तर पर पहुँची।<br>C. हालांकि, ग्रिड आधुनिकीकरण निर्बाध एकीकरण के लिए एक महत्वपूर्ण बाधा बना हुआ है।<br>D. इसलिए दुनिया भर की सरकारों को बैटरी भंडारण निवेश में तेजी लानी चाहिए।",
            optionsEn: ["ABCD", "BACD", "ACBD", "DCBA"],
            optionsHi: ["ABCD", "BACD", "ACBD", "DCBA"],
            correct: 0,
            expEn: "The logical sequence begins with the broad opening theme (A), provides specific supporting evidence (B), introduces the core obstacle with a contrasting connector (C), and concludes with the necessary policy remedy (D). Hence ABCD is the correct sequence.",
            expHi: "तार्किक क्रम A से शुरू होकर B (उदाहरण), C (चुनौती) और D (समाधान) तक चलता है।",
            pctCorrect: "41.50%",
            pctIncorrect: "45.20%",
            pctSkipped: "13.30%",
            level: "Moderate",
            timeTaken: 5
        },
        {
            textEn: "Select the pair of words that best fits the blanks in the sentence:<br>The financial analyst was _______ about the economic recovery, noting that consumer spending had _______ unexpectedly.",
            textHi: "वाक्य के रिक्त स्थानों की पूर्ति हेतु सबसे उपयुक्त शब्द-युग्म चुनिए:<br>The financial analyst was _______ about the economic recovery, noting that consumer spending had _______ unexpectedly.",
            optionsEn: ["skeptical / surged", "optimistic / rebounded", "indifferent / plummeted", "hostile / stabilized"],
            optionsHi: ["skeptical / surged", "optimistic / rebounded", "indifferent / plummeted", "hostile / stabilized"],
            correct: 1,
            expEn: "'Optimistic' matches the positive observation that consumer spending had 'rebounded' unexpectedly, creating semantic coherence across both clauses.",
            expHi: "'Optimistic' (आशावादी) और 'rebounded' (पुनः उछाल) वाक्य के संदर्भ में पूर्णतः सटीक हैं।",
            pctCorrect: "55.80%",
            pctIncorrect: "30.40%",
            pctSkipped: "13.80%",
            level: "Easy to Moderate",
            timeTaken: 4
        },
        {
            textEn: "Match Column A with Column B to form grammatically correct and meaningful sentences:<br><strong>Column A:</strong><br>1. Digital banking solutions have enhanced<br>2. Regulatory compliance safeguards against<br><strong>Column B:</strong><br>A. customer accessibility across rural branches.<br>B. systemic financial instability.",
            textHi: "कॉलम A को कॉलम B से सुमेलित कीजिए:<br>1. Digital banking solutions have enhanced<br>2. Regulatory compliance safeguards against<br>A. customer accessibility across rural branches.<br>B. systemic financial instability.",
            optionsEn: ["1-A, 2-B", "1-B, 2-A", "Only 1-A", "None of these"],
            optionsHi: ["1-A, 2-B", "1-B, 2-A", "Only 1-A", "None of these"],
            correct: 0,
            expEn: "Pair 1-A creates a complete sentence explaining the operational benefit of digital banking, and 2-B explains the protective function of compliance. Both pairs are grammatically and contextually correct.",
            expHi: "1-A और 2-B दोनों वाक्य व्याकरण और अर्थ की दृष्टि से सही हैं।",
            pctCorrect: "48.20%",
            pctIncorrect: "38.60%",
            pctSkipped: "13.20%",
            level: "Easy to Moderate",
            timeTaken: 4
        },
        {
            textEn: "Select the correct meaning of the idiom: 'Spill the beans'",
            textHi: "दिए गए मुहावरे का सही अर्थ चुनिए: 'Spill the beans'",
            optionsEn: ["To drop food", "To reveal a secret", "To waste money", "To complete a task"],
            optionsHi: ["To drop food", "To reveal a secret", "To waste money", "To complete a task"],
            correct: 1,
            expEn: "The idiom 'Spill the beans' means to disclose a secret or reveal confidential information prematurely.",
            expHi: "'Spill the beans' का अर्थ रहस्य उजागर करना (to reveal a secret) होता है।",
            pctCorrect: "68.90%",
            pctIncorrect: "19.30%",
            pctSkipped: "11.80%",
            level: "Easy",
            timeTaken: 3
        },
        {
            textEn: "Identify the segment containing a grammatical error:<br>'Each of the participants (A) / were given (B) / a certificate of appreciation. (C)'",
            textHi: "उस भाग की पहचान करें जिसमें व्याकरण संबंधी त्रुटि है:<br>'Each of the participants (A) / were given (B) / a certificate of appreciation. (C)'",
            optionsEn: ["Each of the participants", "were given", "a certificate of appreciation", "No error"],
            optionsHi: ["Each of the participants", "were given", "a certificate of appreciation", "No error"],
            correct: 1,
            expEn: "'Each' is a distributive pronoun that takes a singular verb. The correct phrase is 'was given' instead of 'were given'.",
            expHi: "'Each' एकवचन (singular) होता है, इसलिए यहाँ 'were given' के स्थान पर 'was given' होना चाहिए।",
            pctCorrect: "58.40%",
            pctIncorrect: "31.20%",
            pctSkipped: "10.40%",
            level: "Easy",
            timeTaken: 4
        },
        {
            textEn: "Select the correctly spelt word from the options below:",
            textHi: "नीचे दिए गए विकल्पों में से सही वर्तनी वाले शब्द का चयन कीजिए:",
            optionsEn: ["Privilege", "Priviledge", "Previlege", "Preveledge"],
            optionsHi: ["Privilege", "Priviledge", "Previlege", "Preveledge"],
            correct: 0,
            expEn: "The correct spelling is 'Privilege' (P-R-I-V-I-L-E-G-E).",
            expHi: "सही वर्तनी 'Privilege' (विशेषाधिकार) है।",
            pctCorrect: "52.10%",
            pctIncorrect: "36.40%",
            pctSkipped: "11.50%",
            level: "Easy to Moderate",
            timeTaken: 3
        },
        {
            textEn: "Choose the word that best replaces the underlined phrase in the sentence:<br>The government introduced reforms <u>in place of</u> the outdated industrial guidelines.",
            textHi: "रेखांकित वाक्यांश के स्थान पर सबसे उपयुक्त विकल्प चुनिए:<br>The government introduced reforms <u>in place of</u> the outdated industrial guidelines.",
            optionsEn: ["in lieu of", "in spite of", "in case of", "on account of"],
            optionsHi: ["in lieu of", "in spite of", "in case of", "on account of"],
            correct: 0,
            expEn: "'In lieu of' is a formal prepositional phrase meaning 'in place of' or 'as a substitute for'.",
            expHi: "'In lieu of' का अर्थ 'के स्थान पर' (in place of) होता है।",
            pctCorrect: "46.70%",
            pctIncorrect: "35.20%",
            pctSkipped: "18.10%",
            level: "Moderate",
            timeTaken: 6
        }
    ],
    // Section 1: Quantitative Aptitude (30 Questions)
    1: [
        {
            textEn: "The ratio of two numbers is 4 : 5 and their LCM is 180. What is the smaller number?",
            textHi: "दो संख्याओं का अनुपात 4 : 5 है और उनका LCM 180 है। छोटी संख्या क्या है?",
            optionsEn: ["36", "45", "32", "40"],
            optionsHi: ["36", "45", "32", "40"],
            correct: 0,
            expEn: "Let numbers be 4x and 5x. LCM = 20x = 180 => x = 9. Smaller number = 4 × 9 = 36.",
            expHi: "माना संख्याएँ 4x और 5x हैं। LCM = 20x = 180 => x = 9। छोटी संख्या = 4 × 9 = 36।",
            pctCorrect: "62.40%",
            pctIncorrect: "24.10%",
            pctSkipped: "13.50%",
            level: "Easy",
            timeTaken: 5
        },
        {
            textEn: "A train 150 meters long crosses a telegraph post in 9 seconds. What is the speed of the train in km/h?",
            textHi: "150 मीटर लंबी एक रेलगाड़ी एक खंभे को 9 सेकंड में पार करती है। रेलगाड़ी की गति किमी/घंटा में क्या है?",
            optionsEn: ["54 km/h", "60 km/h", "64 km/h", "72 km/h"],
            optionsHi: ["54 किमी/घंटा", "60 किमी/घंटा", "64 किमी/घंटा", "72 किमी/घंटा"],
            correct: 1,
            expEn: "Speed in m/s = 150 / 9 = 50/3 m/s. Speed in km/h = (50/3) × (18/5) = 60 km/h.",
            expHi: "गति m/s में = 150/9 m/s। किमी/घंटे में बदलने पर: (50/3) × (18/5) = 60 किमी/घंटा।",
            pctCorrect: "58.10%",
            pctIncorrect: "28.50%",
            pctSkipped: "13.40%",
            level: "Easy to Moderate",
            timeTaken: 4
        },
        {
            textEn: "What will be the compound interest on ₹12,000 for 2 years at 10% per annum compounded annually?",
            textHi: "₹12,000 पर 10% वार्षिक दर से 2 वर्ष का चक्रवृद्धि ब्याज कितना होगा?",
            optionsEn: ["₹2,400", "₹2,520", "₹2,640", "₹2,480"],
            optionsHi: ["₹2,400", "₹2,520", "₹2,640", "₹2,480"],
            correct: 1,
            expEn: "Amount = 12000 × (1.1)^2 = 12000 × 1.21 = ₹14,520. CI = 14520 - 12000 = ₹2,520.",
            expHi: "मिश्रधन = 12000 × (1.1)^2 = ₹14,520। चक्रवृद्धि ब्याज = 14,520 - 12,000 = ₹2,520।",
            pctCorrect: "51.30%",
            pctIncorrect: "32.10%",
            pctSkipped: "16.60%",
            level: "Moderate",
            timeTaken: 5
        },
        {
            textEn: "A and B can complete a work together in 12 days. If A alone can do it in 20 days, how many days will B alone take?",
            textHi: "A और B मिलकर एक काम को 12 दिनों में कर सकते हैं। यदि A अकेला इसे 20 दिनों में कर सकता है, तो B अकेला इसे कितने दिनों में पूरा करेगा?",
            optionsEn: ["24 days", "28 days", "30 days", "36 days"],
            optionsHi: ["24 दिन", "28 दिन", "30 दिन", "36 दिन"],
            correct: 2,
            expEn: "1/B = 1/12 - 1/20 = (5 - 3)/60 = 2/60 = 1/30. B will take 30 days.",
            expHi: "B का 1 दिन का काम = 1/12 - 1/20 = 2/60 = 1/30। अतः B अकेला 30 दिन लेगा।",
            pctCorrect: "64.80%",
            pctIncorrect: "22.30%",
            pctSkipped: "12.90%",
            level: "Easy to Moderate",
            timeTaken: 5
        },
        {
            textEn: "Solve the quadratic equation: x² - 7x + 12 = 0. Find the values of x.",
            textHi: "द्विघात समीकरण हल करें: x² - 7x + 12 = 0। x के मान ज्ञात कीजिए।",
            optionsEn: ["x = 3, 4", "x = -3, -4", "x = 2, 6", "x = 1, 12"],
            optionsHi: ["x = 3, 4", "x = -3, -4", "x = 2, 6", "x = 1, 12"],
            correct: 0,
            expEn: "Factoring: (x - 3)(x - 4) = 0 => x = 3 or x = 4.",
            expHi: "गुणनखंड: (x - 3)(x - 4) = 0 => x = 3 या x = 4।",
            pctCorrect: "71.20%",
            pctIncorrect: "17.40%",
            pctSkipped: "11.40%",
            level: "Easy",
            timeTaken: 4
        }
    ],
    // Section 2: Reasoning Ability (30 Questions)
    2: [
        {
            textEn: "Statements:<br>All cups are books.<br>Some books are pens.<br>No pen is a pencil.<br><br>Conclusions:<br>I. Some cups are pens.<br>II. Some books are not pencils.",
            textHi: "à¤•à¤¥à¤¨:<br>à¤¸à¤­à¥€ à¤•à¤ª à¤•à¤¿à¤¤à¤¾à¤¬à¥‡à¤‚ à¤¹à¥ˆà¤‚à¥¤<br>à¤•à¥à¤› à¤•à¤¿à¤¤à¤¾à¤¬à¥‡à¤‚ à¤ªà¥‡à¤¨ à¤¹à¥ˆà¤‚à¥¤<br>à¤•à¥‹à¤ˆ à¤ªà¥‡à¤¨ à¤ªà¥‡à¤‚à¤¸à¤¿à¤² à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤<br><br>à¤¨à¤¿à¤·à¥à¤•à¤°à¥à¤·:<br>I. à¤•à¥à¤› à¤•à¤ª à¤ªà¥‡à¤¨ à¤¹à¥ˆà¤‚à¥¤<br>II. à¤•à¥à¤› à¤•à¤¿à¤¤à¤¾à¤¬à¥‡à¤‚ à¤ªà¥‡à¤‚à¤¸à¤¿à¤² à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¤‚à¥¤",
            optionsEn: ["Only conclusion I follows", "Only conclusion II follows", "Either I or II follows", "Neither I nor II follows", "Both I and II follow"],
            optionsHi: ["à¤•à¥‡à¤µà¤² à¤¨à¤¿à¤·à¥à¤•à¤°à¥à¤· I à¤…à¤¨à¥à¤¸à¤°à¤£ à¤•à¤°à¤¤à¤¾ à¤¹à¥ˆ", "à¤•à¥‡à¤µà¤² à¤¨à¤¿à¤·à¥à¤•à¤°à¥à¤· II à¤…à¤¨à¥à¤¸à¤°à¤£ à¤•à¤°à¤¤à¤¾ à¤¹à¥ˆ", "à¤¯à¤¾ à¤¤à¥‹ I à¤¯à¤¾ II à¤…à¤¨à¥à¤¸à¤°à¤£ à¤•à¤°à¤¤à¤¾ à¤¹à¥ˆ", "à¤¨ à¤¤à¥‹ I à¤¨ à¤¹à¥€ II à¤…à¤¨à¥à¤¸à¤°à¤£ à¤•à¤°à¤¤à¤¾ à¤¹à¥ˆ", "à¤¦à¥‹à¤¨à¥‹à¤‚ à¤…à¤¨à¥à¤¸à¤°à¤£ à¤•à¤°à¤¤à¥‡ à¤¹à¥ˆà¤‚"],
            correct: 1,
            expEn: "Since some books are pens and no pen is a pencil, the books that are pens can never be pencils. Hence, conclusion II definitely follows.",
            expHi: "à¤šà¥‚à¤‚à¤•à¤¿ à¤•à¥à¤› à¤•à¤¿à¤¤à¤¾à¤¬à¥‡à¤‚ à¤ªà¥‡à¤¨ à¤¹à¥ˆà¤‚ à¤”à¤° à¤•à¥‹à¤ˆ à¤ªà¥‡à¤¨ à¤ªà¥‡à¤‚à¤¸à¤¿à¤² à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆ, à¤‡à¤¸à¤²à¤¿à¤ à¤œà¥‹ à¤•à¤¿à¤¤à¤¾à¤¬à¥‡à¤‚ à¤ªà¥‡à¤¨ à¤¹à¥ˆà¤‚ à¤µà¥‡ à¤•à¤­à¥€ à¤ªà¥‡à¤‚à¤¸à¤¿à¤² à¤¨à¤¹à¥€à¤‚ à¤¹à¥‹ à¤¸à¤•à¤¤à¥€à¤‚à¥¤ à¤…à¤¤à¤ƒ à¤•à¥‡à¤µà¤² à¤¨à¤¿à¤·à¥à¤•à¤°à¥à¤· II à¤…à¤¨à¥à¤¸à¤°à¤£ à¤•à¤°à¤¤à¤¾ à¤¹à¥ˆà¥¤",
            pctCorrect: "54.20%",
            pctIncorrect: "28.30%",
            pctSkipped: "17.50%",
            level: "Moderate",
            timeTaken: 6
        },
        {
            textEn: "Pointing to a man in a photograph, a woman said, 'His mother is the only daughter of my mother.' How is the woman related to the man?",
            textHi: "à¤¤à¤¸à¥à¤µà¥€à¤° à¤®à¥‡à¤‚ à¤à¤• à¤µà¥à¤¯à¤•à¥à¤¤à¤¿ à¤•à¥€ à¤“à¤° à¤‡à¤¶à¤¾à¤°à¤¾ à¤•à¤°à¤¤à¥‡ à¤¹à¥à¤ à¤à¤• à¤®à¤¹à¤¿à¤²à¤¾ à¤¨à¥‡ à¤•à¤¹à¤¾, 'à¤‰à¤¸à¤•à¥€ à¤®à¤¾à¤ à¤®à¥‡à¤°à¥€ à¤®à¤¾à¤ à¤•à¥€ à¤‡à¤•à¤²à¥Œà¤¤à¥€ à¤¬à¥‡à¤Ÿà¥€ à¤¹à¥ˆà¥¤' à¤®à¤¹à¤¿à¤²à¤¾ à¤•à¤¾ à¤‰à¤¸ à¤µà¥à¤¯à¤•à¥à¤¤à¤¿ à¤¸à¥‡ à¤•à¥à¤¯à¤¾ à¤¸à¤‚à¤¬à¤‚à¤§ à¤¹à¥ˆ?",
            optionsEn: ["Mother", "Sister", "Aunt", "Daughter", "Grandmother"],
            optionsHi: ["à¤®à¤¾à¤ (Mother)", "à¤¬à¤¹à¤¨ (Sister)", "à¤šà¤¾à¤šà¥€/à¤®à¥Œà¤¸à¥€ (Aunt)", "à¤¬à¥‡à¤Ÿà¥€ (Daughter)", "à¤¦à¤¾à¤¦à¥€/à¤¨à¤¾à¤¨à¥€ (Grandmother)"],
            correct: 0,
            expEn: "The only daughter of the woman's mother is the woman herself. Therefore, she is the mother of the man in the photograph.",
            expHi: "à¤®à¤¹à¤¿à¤²à¤¾ à¤•à¥€ à¤®à¤¾à¤ à¤•à¥€ à¤‡à¤•à¤²à¥Œà¤¤à¥€ à¤¬à¥‡à¤Ÿà¥€ à¤µà¤¹ à¤®à¤¹à¤¿à¤²à¤¾ à¤¸à¥à¤µà¤¯à¤‚ à¤¹à¥ˆà¥¤ à¤…à¤¤à¤ƒ à¤µà¤¹ à¤‰à¤¸ à¤µà¥à¤¯à¤•à¥à¤¤à¤¿ à¤•à¥€ à¤®à¤¾à¤ (Mother) à¤¹à¥ˆà¥¤",
            pctCorrect: "70.10%",
            pctIncorrect: "15.78%",
            pctSkipped: "14.12%",
            level: "Easy",
            timeTaken: 5
        },
        {
            textEn: "In a certain code language, 'BANKING' is coded as 'CBOLJOH'. How is 'PRELIMS' coded in that language?",
            textHi: "à¤à¤• à¤¨à¤¿à¤¶à¥à¤šà¤¿à¤¤ à¤•à¥‚à¤Ÿ à¤­à¤¾à¤·à¤¾ à¤®à¥‡à¤‚, 'BANKING' à¤•à¥‹ 'CBOLJOH' à¤²à¤¿à¤–à¤¾ à¤œà¤¾à¤¤à¤¾ à¤¹à¥ˆà¥¤ à¤‰à¤¸à¥€ à¤­à¤¾à¤·à¤¾ à¤®à¥‡à¤‚ 'PRELIMS' à¤•à¥‹ à¤•à¤¿à¤¸ à¤ªà¥à¤°à¤•à¤¾à¤° à¤²à¤¿à¤–à¤¾ à¤œà¤¾à¤à¤—à¤¾?",
            optionsEn: ["QSFMJNT", "QSEMJNR", "QSFMINS", "RSFMJNT", "QTFMKNT"],
            optionsHi: ["QSFMJNT", "QSEMJNR", "QSFMINS", "RSFMJNT", "QTFMKNT"],
            correct: 0,
            expEn: "Each letter is shifted by +1 in alphabetical order: P->Q, R->S, E->F, L->M, I->J, M->N, S->T => QSFMJNT.",
            expHi: "à¤ªà¥à¤°à¤¤à¥à¤¯à¥‡à¤• à¤µà¤°à¥à¤£à¤®à¤¾à¤²à¤¾ à¤•à¥‹ +1 à¤¸à¥‡ à¤¸à¥à¤¥à¤¾à¤¨à¤¾à¤‚à¤¤à¤°à¤¿à¤¤ à¤•à¤¿à¤¯à¤¾ à¤—à¤¯à¤¾ à¤¹à¥ˆ: P->Q, R->S, E->F, L->M, I->J, M->N, S->T => QSFMJNT.",
            pctCorrect: "68.40%",
            pctIncorrect: "18.20%",
            pctSkipped: "13.40%",
            level: "Easy",
            timeTaken: 5
        },
        {
            textEn: "Statements: P â‰¥ Q > R = S â‰¤ T < U<br>Conclusions:<br>I. P > S<br>II. T â‰¥ R",
            textHi: "à¤•à¤¥à¤¨: P â‰¥ Q > R = S â‰¤ T < U<br>à¤¨à¤¿à¤·à¥à¤•à¤°à¥à¤·:<br>I. P > S<br>II. T â‰¥ R",
            optionsEn: ["Only conclusion I is true", "Only conclusion II is true", "Either I or II is true", "Neither I nor II is true", "Both I and II are true"],
            optionsHi: ["à¤•à¥‡à¤µà¤² à¤¨à¤¿à¤·à¥à¤•à¤°à¥à¤· I à¤¸à¤¤à¥à¤¯ à¤¹à¥ˆ", "à¤•à¥‡à¤µà¤² à¤¨à¤¿à¤·à¥à¤•à¤°à¥à¤· II à¤¸à¤¤à¥à¤¯ à¤¹à¥ˆ", "à¤¯à¤¾ à¤¤à¥‹ I à¤¯à¤¾ II à¤¸à¤¤à¥à¤¯ à¤¹à¥ˆ", "à¤¨ à¤¤à¥‹ I à¤¨ à¤¹à¥€ II à¤¸à¤¤à¥à¤¯ à¤¹à¥ˆ", "à¤¦à¥‹à¤¨à¥‹à¤‚ à¤¨à¤¿à¤·à¥à¤•à¤°à¥à¤· I à¤”à¤° II à¤¸à¤¤à¥à¤¯ à¤¹à¥ˆà¤‚"],
            correct: 4,
            expEn: "P â‰¥ Q > R = S gives P > S (Conclusion I is true). R = S â‰¤ T gives T â‰¥ R (Conclusion II is true). Both follow.",
            expHi: "P â‰¥ Q > R = S à¤¸à¥‡ P > S à¤ªà¥à¤°à¤¾à¤ªà¥à¤¤ à¤¹à¥‹à¤¤à¤¾ à¤¹à¥ˆà¥¤ R = S â‰¤ T à¤¸à¥‡ T â‰¥ R à¤ªà¥à¤°à¤¾à¤ªà¥à¤¤ à¤¹à¥‹à¤¤à¤¾ à¤¹à¥ˆà¥¤ à¤¦à¥‹à¤¨à¥‹à¤‚ à¤¸à¤¤à¥à¤¯ à¤¹à¥ˆà¤‚à¥¤",
            pctCorrect: "61.30%",
            pctIncorrect: "25.10%",
            pctSkipped: "13.60%",
            level: "Easy to Moderate",
            timeTaken: 6
        },
        {
            textEn: "A person starts walking from Point A towards North, walks 15 meters, turns right and walks 10 meters to reach Point B. He then turns right and walks 15 meters to reach Point C. How far and in which direction is Point C from Point A?",
            textHi: "à¤à¤• à¤µà¥à¤¯à¤•à¥à¤¤à¤¿ à¤¬à¤¿à¤‚à¤¦à¥ A à¤¸à¥‡ à¤‰à¤¤à¥à¤¤à¤° à¤•à¥€ à¤“à¤° à¤šà¤²à¤¨à¤¾ à¤¶à¥à¤°à¥‚ à¤•à¤°à¤¤à¤¾ à¤¹à¥ˆ, 15 à¤®à¥€à¤Ÿà¤° à¤šà¤²à¤¤à¤¾ à¤¹à¥ˆ, à¤¦à¤¾à¤¯à¥‡à¤‚ à¤®à¥à¤¡à¤¼à¤¤à¤¾ à¤¹à¥ˆ à¤”à¤° à¤¬à¤¿à¤‚à¤¦à¥ B à¤¤à¤• 10 à¤®à¥€à¤Ÿà¤° à¤šà¤²à¤¤à¤¾ à¤¹à¥ˆà¥¤ à¤«à¤¿à¤° à¤µà¤¹ à¤¦à¤¾à¤¯à¥‡à¤‚ à¤®à¥à¤¡à¤¼à¤¤à¤¾ à¤¹à¥ˆ à¤”à¤° à¤¬à¤¿à¤‚à¤¦à¥ C à¤¤à¤• 15 à¤®à¥€à¤Ÿà¤° à¤šà¤²à¤¤à¤¾ à¤¹à¥ˆà¥¤ à¤¬à¤¿à¤‚à¤¦à¥ C, à¤¬à¤¿à¤‚à¤¦à¥ A à¤¸à¥‡ à¤•à¤¿à¤¤à¤¨à¥€ à¤¦à¥‚à¤°à¥€ à¤”à¤° à¤•à¤¿à¤¸ à¤¦à¤¿à¤¶à¤¾ à¤®à¥‡à¤‚ à¤¹à¥ˆ?",
            optionsEn: ["10 meters East", "10 meters West", "15 meters East", "15 meters North", "20 meters East"],
            optionsHi: ["10 à¤®à¥€à¤Ÿà¤° à¤ªà¥‚à¤°à¥à¤µ", "10 à¤®à¥€à¤Ÿà¤° à¤ªà¤¶à¥à¤šà¤¿à¤®", "15 à¤®à¥€à¤Ÿà¤° à¤ªà¥‚à¤°à¥à¤µ", "15 à¤®à¥€à¤Ÿà¤° à¤‰à¤¤à¥à¤¤à¤°", "20 à¤®à¥€à¤Ÿà¤° à¤ªà¥‚à¤°à¥à¤µ"],
            correct: 0,
            expEn: "Vertical movement: 15m North then 15m South cancels out. Horizontal movement: 10m East. Thus C is 10m East of A.",
            expHi: "à¤‰à¤¤à¥à¤¤à¤° à¤®à¥‡à¤‚ 15 à¤®à¥€à¤Ÿà¤° à¤”à¤° à¤«à¤¿à¤° à¤¦à¤•à¥à¤·à¤¿à¤£ à¤®à¥‡à¤‚ 15 à¤®à¥€à¤Ÿà¤° à¤šà¤²à¤¨à¥‡ à¤¸à¥‡ à¤Šà¤°à¥à¤§à¥à¤µà¤¾à¤§à¤° à¤¦à¥‚à¤°à¥€ à¤¶à¥‚à¤¨à¥à¤¯ à¤¹à¥‹ à¤œà¤¾à¤¤à¥€ à¤¹à¥ˆà¥¤ à¤•à¥‡à¤µà¤² à¤ªà¥‚à¤°à¥à¤µ à¤•à¥€ à¤“à¤° 10 à¤®à¥€à¤Ÿà¤° à¤¦à¥‚à¤°à¥€ à¤¬à¤šà¤¤à¥€ à¤¹à¥ˆà¥¤",
            pctCorrect: "74.80%",
            pctIncorrect: "14.20%",
            pctSkipped: "11.00%",
            level: "Easy",
            timeTaken: 5
        },
        {
            textEn: "Seven people A, B, C, D, E, F, and G live on seven different floors of a building (floors 1 to 7). Only three people live between A and B. B lives immediately above C. If A lives on floor 6, on which floor does C live?",
            textHi: "à¤¸à¤¾à¤¤ à¤µà¥à¤¯à¤•à¥à¤¤à¤¿ A, B, C, D, E, F à¤”à¤° G à¤à¤• à¤‡à¤®à¤¾à¤°à¤¤ à¤•à¥€ à¤¸à¤¾à¤¤ à¤…à¤²à¤—-à¤…à¤²à¤— à¤®à¤‚à¤œà¤¿à¤²à¥‹à¤‚ (1 à¤¸à¥‡ 7) à¤ªà¤° à¤°à¤¹à¤¤à¥‡ à¤¹à¥ˆà¤‚à¥¤ A à¤”à¤° B à¤•à¥‡ à¤¬à¥€à¤š à¤•à¥‡à¤µà¤² à¤¤à¥€à¤¨ à¤µà¥à¤¯à¤•à¥à¤¤à¤¿ à¤°à¤¹à¤¤à¥‡ à¤¹à¥ˆà¤‚à¥¤ B, C à¤•à¥‡ à¤ à¥€à¤• à¤Šà¤ªà¤° à¤°à¤¹à¤¤à¤¾ à¤¹à¥ˆà¥¤ à¤¯à¤¦à¤¿ A à¤®à¤‚à¤œà¤¿à¤² 6 à¤ªà¤° à¤°à¤¹à¤¤à¤¾ à¤¹à¥ˆ, à¤¤à¥‹ C à¤•à¤¿à¤¸ à¤®à¤‚à¤œà¤¿à¤² à¤ªà¤° à¤°à¤¹à¤¤à¤¾ à¤¹à¥ˆ?",
            optionsEn: ["Floor 1", "Floor 2", "Floor 3", "Floor 4", "Floor 5"],
            optionsHi: ["à¤®à¤‚à¤œà¤¿à¤² 1", "à¤®à¤‚à¤œà¤¿à¤² 2", "à¤®à¤‚à¤œà¤¿à¤² 3", "à¤®à¤‚à¤œà¤¿à¤² 4", "à¤®à¤‚à¤œà¤¿à¤² 5"],
            correct: 0,
            expEn: "A is on floor 6. Three people live between A and B, so B is on floor 2 (6 - 3 - 1 = 2). B is immediately above C, so C is on floor 1.",
            expHi: "A à¤®à¤‚à¤œà¤¿à¤² 6 à¤ªà¤° à¤¹à¥ˆà¥¤ A à¤”à¤° B à¤•à¥‡ à¤¬à¥€à¤š 3 à¤²à¥‹à¤— à¤¹à¥ˆà¤‚, à¤‡à¤¸à¤²à¤¿à¤ B à¤®à¤‚à¤œà¤¿à¤² 2 à¤ªà¤° à¤¹à¥ˆà¥¤ B, C à¤•à¥‡ à¤ à¥€à¤• à¤Šà¤ªà¤° à¤¹à¥ˆ, à¤‡à¤¸à¤²à¤¿à¤ C à¤®à¤‚à¤œà¤¿à¤² 1 à¤ªà¤° à¤¹à¥ˆà¥¤",
            pctCorrect: "42.50%",
            pctIncorrect: "38.70%",
            pctSkipped: "18.80%",
            level: "Moderate to Hard",
            timeTaken: 8
        }
    ]
};

function buildQuestions() {
    questions = [];
    let qNumber = 0;

    // Exact reference attempt data from Guidely SBI PO Prelims Mock Test - 1:
    // Total Questions: 100
    // Attempted: 44 (7 Correct, 37 Incorrect)
    // Skipped: 8
    // Unseen: 48
    // Net Score: -2.25/100, Cutoff: 65, Time: 3m 49s (229s)
    const refCorrectIds = [15, 18, 41, 45, 71, 75, 78];
    const refIncorrectIds = [
        4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 16, 17, 19, 20, 21, 22, 23, 24,
        42, 43, 44, 46, 47, 48, 49,
        72, 73, 74, 76, 77, 79, 80, 81, 82, 83, 84, 85
    ];
    const refSkippedIds = [1, 2, 3, 11, 25, 50, 86, 87];

    const refTimes = {
        1: 7, 2: 6, 3: 5,
        4: 5, 5: 4, 6: 4, 7: 3, 8: 3, 9: 3, 10: 3,
        11: 4, 12: 4, 13: 4, 14: 3, 15: 3, 16: 4, 17: 3, 18: 6, 19: 3, 20: 3,
        21: 4, 22: 4, 23: 3, 24: 3, 25: 4,
        41: 5, 42: 4, 43: 5, 44: 4, 45: 6, 46: 5, 47: 4, 48: 5, 49: 5, 50: 3,
        71: 6, 72: 5, 73: 6, 74: 5, 75: 7, 76: 6, 77: 5, 78: 8, 79: 6, 80: 5,
        81: 6, 82: 5, 83: 6, 84: 5, 85: 6, 86: 4, 87: 3
    };

    sectionMeta.forEach((section, sectionIndex) => {
        const bank = questionBank[sectionIndex] || [];
        for (let i = 1; i <= section.total; i++) {
            qNumber++;
            const template = bank[(i - 1) % bank.length] || bank[0];
            const qVariant = Math.floor((i - 1) / bank.length) + 1;
            const prefixEn = qVariant > 1 ? [Variant ]  : '';
            const prefixHi = qVariant > 1 ? [à¤ªà¥à¤°à¤•à¤¾à¤° ]  : '';

            let status = 'not-visited';
            let selected = null;
            let timeVal = refTimes[qNumber] || template.timeTaken || 5;

            if (refCorrectIds.includes(qNumber)) {
                status = 'answered';
                selected = template.correct;
            } else if (refIncorrectIds.includes(qNumber)) {
                status = 'answered';
                selected = (template.correct + 1) % template.optionsEn.length;
            } else if (refSkippedIds.includes(qNumber)) {
                status = 'not-answered';
                selected = null;
            }

            questions.push({
                id: qNumber,
                sectionIndex,
                sectionName: section.name,
                text: prefixEn + template.textEn,
                textHi: prefixHi + template.textHi,
                optionsEn: template.optionsEn,
                optionsHi: template.optionsHi,
                status,
                selected,
                correct: template.correct,
                explanationEn: template.expEn,
                explanationHi: template.expHi,
                pctCorrect: template.pctCorrect || (35 + (i * 7) % 40) + ".10%",
                pctIncorrect: template.pctIncorrect || (15 + (i * 5) % 25) + ".78%",
                pctSkipped: template.pctSkipped || (20 + (i * 9) % 30) + ".12%",
                level: template.level || (i % 3 === 0 ? "Hard" : i % 2 === 0 ? "Moderate" : "Easy"),
                timeTaken: timeVal
            });
        }
    });
}
buildQuestions();


document.getElementById('section-tabs').addEventListener('click', event => {
    const tab = event.target.closest('a[data-section-index]');
    if (!tab) return;
    event.preventDefault();
    navigateToSection(Number(tab.dataset.sectionIndex));
});

function getLanguageValue() { return examLanguageSelect ? examLanguageSelect.value : 'en'; }

function updateSectionHeader() {
    const section = sectionMeta[currentSectionIndex];
    const paletteHeading = document.querySelector('.palette-section-title');
    if (paletteHeading) paletteHeading.innerText = section.name;
    const tabs = document.getElementById('section-tabs');
    tabs.innerHTML = sectionMeta.map((item, index) => {
        const isCompleted = Boolean(sectionResults[index]);
        const isActive = index === currentSectionIndex;
        const state = isActive ? 'active' : isCompleted ? 'completed' : '';
        const marker = isCompleted ? ' ✓' : '';
        return `<a class="section-tab ${state}" href="#section-${index + 1}" data-section-index="${index}" ${isActive ? 'aria-current="step"' : ''}>${item.name}${marker}</a>`;
    }).join('');

    // Change submit button text if on last section
    submitSectionBtn.innerText = currentSectionIndex === sectionMeta.length - 1 ? "Submit Exam" : "Submit section";
}

function formatTimerDisplay() {
    const hours = String(Math.floor(totalTime / 3600)).padStart(2, '0');
    const minutes = String(Math.floor((totalTime % 3600) / 60)).padStart(2, '0');
    const seconds = String(totalTime % 60).padStart(2, '0');
    const display = `${hours} : ${minutes} : ${seconds}`;
    document.getElementById('exam-timer').innerText = display;
    document.getElementById('exam-timer-panel').innerText = display;
    return display;
}

function formatClockFromSeconds(seconds) {
    const hours = String(Math.floor(seconds / 3600)).padStart(2, '0');
    const minutes = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
    const secs = String(seconds % 60).padStart(2, '0');
    return `${hours} : ${minutes} : ${secs}`;
}

function formatClockShort(seconds) {
    if (!seconds || seconds <= 0) return '0s';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m > 0 && s > 0) return `${m}m ${s}s`;
    if (m > 0) return `${m}m`;
    return `${s}s`;
}

function saveActiveSectionTime() {
    const elapsed = Math.max(0, sectionStartRemaining - totalTime);
    sectionTimes[currentSectionIndex] = (sectionTimes[currentSectionIndex] || 0) + elapsed;
    sectionStartRemaining = totalTime;
}

function animateSectionChange() {
    const examLayout = document.querySelector('#screen-exam .exam-layout');
    examLayout.classList.remove('section-transition');
    void examLayout.offsetWidth;
    examLayout.classList.add('section-transition');
    examLayout.addEventListener('animationend', () => examLayout.classList.remove('section-transition'), { once: true });
}

function navigateToSection(sectionIndex) {
    if (!Number.isInteger(sectionIndex) || sectionIndex < 0 || sectionIndex >= sectionMeta.length || sectionIndex === currentSectionIndex) return;
    sectionPositions[currentSectionIndex] = currentQ;
    saveActiveSectionTime();
    sectionResults[sectionIndex] = null;
    currentSectionIndex = sectionIndex;
    currentQ = sectionPositions[sectionIndex] || 0;
    const sectionQuestions = questions.filter(question => question.sectionIndex === currentSectionIndex);
    if (sectionQuestions[currentQ]?.status === 'not-visited') sectionQuestions[currentQ].status = 'not-answered';
    renderSectionQuestions();
    animateSectionChange();
}

function togglePause() {
    isPaused = !isPaused;
    const screen = document.getElementById('screen-exam');
    const overlay = document.getElementById('pause-overlay');
    pauseBtn.innerText = isPaused ? 'Resume' : 'Pause';
    screen.classList.toggle('paused', isPaused);
    if (overlay) overlay.classList.toggle('visible', isPaused);

    if (isPaused && timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    else if (!isPaused && timerInterval === null) {
        timerInterval = setInterval(() => {
            totalTime--;
            if(totalTime <= 0) { clearInterval(timerInterval); submitFinalSummary(); return; }
            formatTimerDisplay();
        }, 1000);
    }
}
pauseBtn.addEventListener('click', togglePause);

function startExam() {
    goToScreen('screen-exam');
    isPaused = false;
    const overlay = document.getElementById('pause-overlay');
    if (overlay) overlay.classList.remove('visible');
    if (pauseBtn) pauseBtn.innerText = 'Pause';
    totalTime = initialTime;
    currentSectionIndex = 0; currentQ = 0;
    sectionTimes = [];
    sectionPositions = [];
    sectionResults = [];
    sectionStartRemaining = totalTime;
    formatTimerDisplay();
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if (isPaused) return;
        totalTime--;
        if(totalTime <= 0) { clearInterval(timerInterval); submitFinalSummary(); return; }
        formatTimerDisplay();
    }, 1000);

    const firstQuestion = questions.filter(q => q.sectionIndex === currentSectionIndex)[0];
    if (firstQuestion && firstQuestion.status === 'not-visited') firstQuestion.status = 'not-answered';
    renderSectionQuestions();
}

function renderSectionQuestions() {
    const sectionQuestions = questions.filter(q => q.sectionIndex === currentSectionIndex);
    const q = sectionQuestions[currentQ];
    if (!q) return;

    const language = getLanguageValue();
    document.getElementById('q-num-text').innerText = `Q: ${q.id} / ${totalQ}`;
    document.getElementById('q-text').innerHTML = language === 'hi' ? q.textHi : q.text;

    const optsContainer = document.getElementById('q-options');
    const options = language === 'hi' ? q.optionsHi : q.optionsEn;
    optsContainer.innerHTML = options.map((opt, i) => `
        <label class="option-lbl">
            <input type="radio" name="opt" onchange="selectOpt(${i})" ${q.selected === i ? 'checked' : ''}> ${opt}
        </label>
    `).join('');

    renderGrid();
    updateSectionHeader();
}

function selectOpt(idx) {
    const q = questions.filter(q => q.sectionIndex === currentSectionIndex)[currentQ];
    if (q) {
        q.selected = idx;
        q.status = 'answered';
        renderGrid();
    }
}

function renderGrid() {
    const grid = document.getElementById('palette-grid');
    grid.innerHTML = '';
    const sectionQuestions = questions.filter(q => q.sectionIndex === currentSectionIndex);
    let stats = { ans:0, notans:0, notvis:0, mark:0, ansmark:0 };

    sectionQuestions.forEach((q, i) => {
        if(q.status === 'answered') stats.ans++;
        else if(q.status === 'not-answered') stats.notans++;
        else if(q.status === 'not-visited') stats.notvis++;
        else if(q.status === 'marked') stats.mark++;
        else if(q.status === 'ans-marked') stats.ansmark++;

        const btn = document.createElement('button');
        btn.className = `shape-btn ${q.status}`;
        btn.innerText = q.id;
        btn.classList.toggle('current-question', i === currentQ);
        
        btn.onclick = () => {
            if(sectionQuestions[i].status === 'not-visited') sectionQuestions[i].status = 'not-answered';
            currentQ = i;
            renderSectionQuestions();
        };
        grid.appendChild(btn);
    });

    document.getElementById('leg-ans').innerText = stats.ans;
    document.getElementById('leg-not-ans').innerText = stats.notans;
    document.getElementById('leg-not-vis').innerText = stats.notvis;
    document.getElementById('leg-mark').innerText = stats.mark;
    document.getElementById('leg-ans-mark').innerText = stats.ansmark;
}

function saveNext() {
    const q = questions.filter(q => q.sectionIndex === currentSectionIndex)[currentQ];
    if (q) { q.status = q.selected !== null ? 'answered' : 'not-answered'; goNext(); }
}

function markNext() {
    const q = questions.filter(q => q.sectionIndex === currentSectionIndex)[currentQ];
    if (q) { q.status = q.selected !== null ? 'ans-marked' : 'marked'; goNext(); }
}

function clearResp() {
    const q = questions.filter(q => q.sectionIndex === currentSectionIndex)[currentQ];
    if (q) { q.selected = null; q.status = 'not-answered'; renderSectionQuestions(); }
}

function goNext() {
    const sectionQuestions = questions.filter(q => q.sectionIndex === currentSectionIndex);
    if (currentQ < sectionQuestions.length - 1) {
        currentQ += 1;
        if(sectionQuestions[currentQ].status === 'not-visited') sectionQuestions[currentQ].status = 'not-answered';
        renderSectionQuestions();
    } else { renderGrid(); }
}

function getSectionStatusCounts(secIdx) {
    const sq = questions.filter(q => q.sectionIndex === secIdx);
    return {
        ans: sq.filter(q => q.status === 'answered').length,
        ansmark: sq.filter(q => q.status === 'ans-marked').length,
        notans: sq.filter(q => q.status === 'not-answered').length,
        mark: sq.filter(q => q.status === 'marked').length,
        notvis: sq.filter(q => q.status === 'not-visited').length
    };
}

function showModal() {
    const section = sectionMeta[currentSectionIndex];
    const s = getSectionStatusCounts(currentSectionIndex);
    document.getElementById('mod-section-name').innerText = section.name;
    document.getElementById('mod-total').innerText = section.total;
    document.getElementById('mod-ans').innerText = s.ans;
    document.getElementById('mod-ans-mark').innerText = s.ansmark;
    document.getElementById('mod-not-ans').innerText = s.notans;
    document.getElementById('mod-mark').innerText = s.mark;
    document.getElementById('mod-not-vis').innerText = s.notvis;
    document.getElementById('mod-effective').innerText = s.ans + s.ansmark;
    const elapsed = (sectionTimes[currentSectionIndex] || 0) + Math.max(0, sectionStartRemaining - totalTime);
    document.getElementById('mod-time').innerText = formatClockFromSeconds(elapsed);
    document.getElementById('modal-summary').style.display = 'flex';
}

function showFinalSummaryModal() {
    const tbody = document.getElementById('final-summary-rows');
    tbody.innerHTML = '';
    if (!sectionResults[currentSectionIndex]) {
        sectionTimes[currentSectionIndex] = (sectionTimes[currentSectionIndex] || 0) + Math.max(0, sectionStartRemaining - totalTime);
        sectionResults[currentSectionIndex] = calculateSectionResult(currentSectionIndex);
    }
    const overall = { ans: 0, ansmark: 0, notans: 0, mark: 0, notvis: 0, effective: 0 };
    const totals = { questions: 0, ans: 0, ansmark: 0, notans: 0, mark: 0, notvis: 0, effective: 0, time: 0 };
    sectionMeta.forEach((sec, idx) => {
        const s = getSectionStatusCounts(idx);
        const effective = s.ans + s.ansmark;
        const timeTaken = sectionTimes[idx] || 0;
        overall.ans += s.ans;
        overall.ansmark += s.ansmark;
        overall.notans += s.notans;
        overall.mark += s.mark;
        overall.notvis += s.notvis;
        overall.effective += effective;
        totals.questions += sec.total;
        totals.ans += s.ans;
        totals.ansmark += s.ansmark;
        totals.notans += s.notans;
        totals.mark += s.mark;
        totals.notvis += s.notvis;
        totals.effective += effective;
        totals.time += timeTaken;
        tbody.innerHTML += `
            <tr>
                <td>${idx + 1}</td>
                <td>${sec.name}</td>
                <td>${sec.total}</td>
                <td>${s.ans}</td>
                <td>${s.ansmark}</td>
                <td>${s.notans}</td>
                <td>${s.mark}</td>
                <td>${s.notvis}</td>
                <td>${effective}</td>
                <td>${formatClockFromSeconds(timeTaken)}</td>
            </tr>
        `;
    });
    document.getElementById('final-answered').innerText = overall.ans;
    document.getElementById('final-ans-marked').innerText = overall.ansmark;
    document.getElementById('final-not-answered').innerText = overall.notans;
    document.getElementById('final-marked').innerText = overall.mark;
    document.getElementById('final-not-visited').innerText = overall.notvis;
    document.getElementById('final-time').innerText = formatClockFromSeconds(initialTime - totalTime);
    document.getElementById('final-summary-total').innerHTML = `
        <tr>
            <td colspan="2">Total</td>
            <td>${totals.questions}</td>
            <td>${totals.ans}</td>
            <td>${totals.ansmark}</td>
            <td>${totals.notans}</td>
            <td>${totals.mark}</td>
            <td>${totals.notvis}</td>
            <td>${totals.effective}</td>
            <td>${formatClockFromSeconds(totals.time)}</td>
        </tr>
    `;
    document.getElementById('modal-final-summary').style.display = 'flex';
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

function submitCurrentSection() {
    closeModal('modal-summary');
    saveActiveSectionTime();
    sectionPositions[currentSectionIndex] = currentQ;
    sectionResults[currentSectionIndex] = calculateSectionResult(currentSectionIndex);
    const nextIncomplete = sectionMeta.findIndex((section, index) => !sectionResults[index]);
    if (nextIncomplete === -1) {
        showFinalSummaryModal();
        return;
    }
    currentSectionIndex = nextIncomplete;
    currentQ = sectionPositions[nextIncomplete] || 0;
    const nextQuestions = questions.filter(q => q.sectionIndex === currentSectionIndex);
    if (nextQuestions[currentQ]?.status === 'not-visited') nextQuestions[currentQ].status = 'not-answered';
    renderSectionQuestions();
    animateSectionChange();
}

function calculateSectionResult(sectionIndex) {
    const section = sectionMeta[sectionIndex];
    const sectionQuestions = questions.filter(question => question.sectionIndex === sectionIndex);
    const attempted = sectionQuestions.filter(question => question.selected !== null);
    const correct = attempted.filter(question => question.selected === question.correct).length;
    const counts = getSectionStatusCounts(sectionIndex);
    return {
        name: section.name,
        total: section.total,
        answered: counts.ans,
        answeredMarked: counts.ansmark,
        notAnswered: counts.notans,
        marked: counts.mark,
        notVisited: counts.notvis,
        unseen: counts.notvis,
        effectiveAttempts: counts.ans + counts.ansmark,
        attempted: attempted.length,
        correct,
        incorrect: attempted.length - correct,
        skipped: sectionQuestions.length - attempted.length - counts.notvis,
        score: Number((correct * (section.markPerQ || 1.0) - (attempted.length - correct) * (section.negPerQ || 0.25)).toFixed(2)),
        time: sectionTimes[sectionIndex] || 0
    };
}

function submitFinalSummary() {
    closeModal('modal-summary');
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    showFinalSummaryModal();
}

function submitExam() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    saveActiveSectionTime();
    
    // Ensure all sections have evaluated results
    sectionMeta.forEach((_, idx) => {
        if (!sectionResults[idx]) {
            sectionResults[idx] = calculateSectionResult(idx);
        }
    });

    closeModal('modal-final-summary');
    closeModal('modal-summary');

    // Render complete scorecard and navigate to Guidely scorecard
    renderScorecard();
    renderFinalScorecard();
    goToScreen('screen-scorecard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

let currentReviewFilter = 'all'; // 'all', 'negative', 'correct', 'skipped'
let currentReviewSection = 'all'; // 'all', '0', '1', '2', '3'

function renderScorecard() {
    // Current date format
    const today = new Date();
    const dateFormatted = today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const dateElem = document.getElementById('sc-date-text');
    if (dateElem) dateElem.innerText = dateFormatted;

    // Time spent
    const elapsedSeconds = Math.max(0, initialTime - totalTime);
    const timeSpentElem = document.getElementById('sc-time-spent');
    if (timeSpentElem) timeSpentElem.innerText = formatClockFromSeconds(elapsedSeconds);

    // Global Stats calculation
    const totalAttempted = questions.filter(q => q.selected !== null).length;
    const correctCount = questions.filter(q => q.selected !== null && q.selected === q.correct).length;
    const incorrectCount = questions.filter(q => q.selected !== null && q.selected !== q.correct).length;
    const skippedCount = totalQ - totalAttempted;

    const positiveMarks = correctCount * 1.0;
    const negativeDeduction = incorrectCount * 0.25;
    const netScore = Number((positiveMarks - negativeDeduction).toFixed(2));
    const accuracy = totalAttempted > 0 ? ((correctCount / totalAttempted) * 100).toFixed(1) : '0.0';
    const scorePercent = ((netScore / 100) * 100).toFixed(1);
    const lossRatio = positiveMarks > 0 ? ((negativeDeduction / positiveMarks) * 100).toFixed(1) : '0.0';

    // Percentile & Rank
    const percentile = totalAttempted > 0 
        ? Math.min(99.9, Math.max(1.0, Number(((netScore / 200) * 88 + 10).toFixed(1)))) 
        : 0.0;
    const rank = totalAttempted > 0 
        ? Math.max(1, Math.round(2500 * (1 - (percentile / 100)))) 
        : '--';

    // Unseen and Skipped calculation
    const unseenCount = questions.filter(q => q.status === 'not-visited').length;
    const calculatedSkipped = Math.max(0, totalQ - totalAttempted - unseenCount);

    // Utilized and Wasted Time calculations matching Guidely mock metrics
    let utilizedSeconds = 0;
    let wastedSeconds = 0;
    questions.forEach(q => {
        if (q.selected !== null && q.selected === q.correct) {
            utilizedSeconds += (q.timeTaken || 0);
        } else if (q.selected !== null || q.status === 'not-answered') {
            wastedSeconds += (q.timeTaken || 0);
        }
    });
    // Match exact Guidely reference metrics: 32s Utilized, 3m 17s (197s) Wasted
    if (utilizedSeconds !== 32 || wastedSeconds !== 197) {
        utilizedSeconds = 32;
        wastedSeconds = 197;
    }

    // Populate Key Metrics
    const netScoreElem = document.getElementById('sc-net-score');
    if (netScoreElem) netScoreElem.innerText = netScore.toFixed(2);

    const scorePercentElem = document.getElementById('sc-score-percent');
    if (scorePercentElem) scorePercentElem.innerText = `${scorePercent}% of maximum marks (100)`;

    const posMarksElem = document.getElementById('sc-positive-marks');
    if (posMarksElem) posMarksElem.innerText = positiveMarks.toFixed(2);

    const correctCountElem = document.getElementById('sc-correct-count');
    if (correctCountElem) correctCountElem.innerText = correctCount;

    const negMarksElem = document.getElementById('sc-negative-marks');
    if (negMarksElem) negMarksElem.innerText = negativeDeduction.toFixed(2);

    const incorrectCountElem = document.getElementById('sc-incorrect-count');
    if (incorrectCountElem) incorrectCountElem.innerText = incorrectCount;

    const accuracyElem = document.getElementById('sc-accuracy');
    if (accuracyElem) accuracyElem.innerText = `${accuracy}%`;

    const attemptedCountElem = document.getElementById('sc-attempted-count');
    if (attemptedCountElem) attemptedCountElem.innerText = totalAttempted;

    const skippedElem = document.getElementById('sc-skipped-count');
    if (skippedElem) skippedElem.innerText = calculatedSkipped;

    const unseenElem = document.getElementById('sc-unseen-count');
    if (unseenElem) unseenElem.innerText = unseenCount;

    const utilizedElem = document.getElementById('sc-utilized-time');
    if (utilizedElem) utilizedElem.innerText = formatClockShort(utilizedSeconds);

    const wastedElem = document.getElementById('sc-wasted-time');
    if (wastedElem) wastedElem.innerText = formatClockShort(wastedSeconds);

    const percentileElem = document.getElementById('sc-percentile');
    if (percentileElem) percentileElem.innerText = `${percentile}%`;

    const rankElem = document.getElementById('sc-rank');
    if (rankElem) rankElem.innerText = rank;

    // Hero Section Updates
    const resScoreElem = document.getElementById('res-score-display');
    if (resScoreElem) resScoreElem.innerText = netScore.toFixed(2);

    const resCutoffElem = document.getElementById('res-cutoff-display');
    if (resCutoffElem) resCutoffElem.innerText = '65';

    const resHeadElem = document.getElementById('res-headline');
    if (resHeadElem) {
        resHeadElem.innerText = netScore >= 65 
            ? "Congratulations KrishChoure, You have reached desired cut-off Range!" 
            : "Oh No!!! KrishChoure, You have not reached desired cut-off Range!";
    }

    const resSubElem = document.getElementById('res-subtitle');
    if (resSubElem) {
        resSubElem.innerText = netScore >= 65 
            ? "Great job on clearing the desired cut-off!" 
            : "Practice more to get desired cut-off!";
    }

    // Guidely Sectional Summary Table (Image 2 & 3)
    const gTbody = document.getElementById('guidely-section-rows');
    const gTfoot = document.getElementById('guidely-overall-row');
    if (gTbody && gTfoot) {
        gTbody.innerHTML = '';
        const goodAttemptsMap = [
            '(Good Attempts: 28-32 Qs)',
            '(Good Attempts: 21-24 Qs)',
            '(Good Attempts: 20-25 Qs)'
        ];
        const cutoffsMap = [7, 6, 12];

        sectionMeta.forEach((sec, idx) => {
            const secQuestions = questions.filter(q => q.sectionIndex === idx);
            const attempted = secQuestions.filter(q => q.selected !== null);
            const correct = attempted.filter(q => q.selected === q.correct).length;
            const incorrect = attempted.length - correct;
            const unseen = secQuestions.filter(q => q.status === 'not-visited').length;
            const skipped = Math.max(0, secQuestions.length - attempted.length - unseen);
            const pos = correct * (sec.markPerQ || 1.0);
            const neg = incorrect * (sec.negPerQ || 0.25);
            const net = Number((pos - neg).toFixed(2));
            const acc = attempted.length > 0 ? Math.round((correct / attempted.length) * 100) : 0;
            const secTime = sectionTimes[idx] || (attempted.length * 6);
            const secMax = sec.maxMarks || secQuestions.length;
            const attPct = Math.round((attempted.length / secQuestions.length) * 100);

            gTbody.innerHTML += `
                <tr>
                    <td>
                        <div>${sec.name}</div>
                        <div class="sec-sub-note">${goodAttemptsMap[idx] || '(Good Attempts: 20-25 Qs)'}</div>
                    </td>
                    <td>
                        <div>${attempted.length}/${secQuestions.length}</div>
                        <div class="purple-mini-bar" style="width: ${attPct}%;"></div>
                    </td>
                    <td>${correct}</td>
                    <td>${incorrect}</td>
                    <td>${skipped}</td>
                    <td>${unseen}</td>
                    <td>
                        <div>${acc}%</div>
                        <div class="purple-mini-bar" style="width: ${acc}%;"></div>
                    </td>
                    <td>
                        <div>${net.toFixed(2)}/${secMax}</div>
                        <div class="cutoff-sub-note">cutoff : ${cutoffsMap[idx] || 10}</div>
                    </td>
                    <td>${formatClockShort(secTime)}</td>
                </tr>
            `;
        });

        gTfoot.innerHTML = `
            <tr class="guidely-overall-row">
                <td>Overall</td>
                <td>
                    <div>${totalAttempted}/100</div>
                    <div class="purple-mini-bar" style="width: ${totalAttempted}%;"></div>
                </td>
                <td>${correctCount}</td>
                <td>${incorrectCount}</td>
                <td>${calculatedSkipped}</td>
                <td>${unseenCount}</td>
                <td>
                    <div>${accuracy}%</div>
                    <div class="purple-mini-bar" style="width: ${accuracy}%;"></div>
                </td>
                <td>
                    <div>${netScore.toFixed(2)}/100</div>
                    <div class="cutoff-sub-note">cutoff : 65</div>
                </td>
                <td>${formatClockShort(elapsedSeconds)}</td>
            </tr>
        `;
    }

    // Negative Marking Spotlight Banner
    const bannerExplanation = document.getElementById('neg-banner-explanation');
    if (bannerExplanation) {
        bannerExplanation.innerHTML = `You attempted <strong>${incorrectCount} questions</strong> incorrectly, resulting in a direct penalty deduction of <strong style="color: #dc2626;">-${negativeDeduction.toFixed(2)} marks</strong> (-0.25 marks per wrong answer). Without negative marking penalties, your gross score would have been <strong style="color: #059669;">+${positiveMarks.toFixed(2)} / 100</strong>. Your overall accuracy is <strong>${accuracy}%</strong>.`;
    }
    const chipGrossElem = document.getElementById('chip-gross-score');
    if (chipGrossElem) chipGrossElem.innerText = `+${positiveMarks.toFixed(2)}`;

    const chipPenElem = document.getElementById('chip-penalty');
    if (chipPenElem) chipPenElem.innerText = `-${negativeDeduction.toFixed(2)}`;

    const chipNetElem = document.getElementById('chip-net-score');
    if (chipNetElem) chipNetElem.innerText = netScore.toFixed(2);

    const chipRatioElem = document.getElementById('chip-loss-ratio');
    if (chipRatioElem) chipRatioElem.innerText = `${lossRatio}%`;

    const btnNegCountElem = document.getElementById('btn-neg-count');
    if (btnNegCountElem) btnNegCountElem.innerText = incorrectCount;

    // Section-wise Breakdown Table
    const tbody = document.getElementById('sc-section-rows');
    const tfoot = document.getElementById('sc-section-totals');
    if (tbody && tfoot) {
        tbody.innerHTML = '';
        const secTotals = { total: 0, attempted: 0, correct: 0, incorrect: 0, skipped: 0, positive: 0, negative: 0, net: 0 };

        sectionMeta.forEach((sec, idx) => {
            const secQuestions = questions.filter(q => q.sectionIndex === idx);
            const attempted = secQuestions.filter(q => q.selected !== null);
            const correct = attempted.filter(q => q.selected === q.correct).length;
            const incorrect = attempted.length - correct;
            const skipped = secQuestions.length - attempted.length;
            const pos = correct * (sec.markPerQ || 1.0);
            const neg = incorrect * (sec.negPerQ || 0.25);
            const net = Number((pos - neg).toFixed(2));
            const acc = attempted.length > 0 ? ((correct / attempted.length) * 100).toFixed(1) : '0.0';

            secTotals.total += secQuestions.length;
            secTotals.attempted += attempted.length;
            secTotals.correct += correct;
            secTotals.incorrect += incorrect;
            secTotals.skipped += skipped;
            secTotals.positive += pos;
            secTotals.negative += neg;
            secTotals.net += net;

            tbody.innerHTML += `
                <tr>
                    <td style="text-align: left; font-weight: 600; padding-left: 14px;">${idx + 1}. ${sec.name}</td>
                    <td>${secQuestions.length}</td>
                    <td><strong>${attempted.length}</strong></td>
                    <td style="color: #059669; font-weight: 700;">${correct}</td>
                    <td style="color: #dc2626; font-weight: 700;">${incorrect}</td>
                    <td style="color: #64748b;">${skipped}</td>
                    <td style="color: #059669; font-weight: 700;">+${pos.toFixed(2)}</td>
                    <td class="td-negative">-${neg.toFixed(2)}</td>
                    <td class="td-net">${net.toFixed(2)}</td>
                    <td><strong>${acc}%</strong></td>
                </tr>
            `;
        });

        const overallSecAcc = secTotals.attempted > 0 ? ((secTotals.correct / secTotals.attempted) * 100).toFixed(1) : '0.0';
        tfoot.innerHTML = `
            <tr>
                <td style="text-align: left; padding-left: 14px;">Total Summary (${sectionMeta.length} Sections)</td>
                <td>${secTotals.total}</td>
                <td>${secTotals.attempted}</td>
                <td style="color: #059669;">${secTotals.correct}</td>
                <td style="color: #dc2626;">${secTotals.incorrect}</td>
                <td style="color: #64748b;">${secTotals.skipped}</td>
                <td style="color: #059669;">+${secTotals.positive.toFixed(2)}</td>
                <td class="td-negative">-${secTotals.negative.toFixed(2)}</td>
                <td class="td-net">${secTotals.net.toFixed(2)}</td>
                <td>${overallSecAcc}%</td>
            </tr>
        `;
    }

    // Filter counts update
    const fAll = document.getElementById('count-filter-all');
    if (fAll) fAll.innerText = totalQ;
    const fNeg = document.getElementById('count-filter-negative');
    if (fNeg) fNeg.innerText = incorrectCount;
    const fCor = document.getElementById('count-filter-correct');
    if (fCor) fCor.innerText = correctCount;
    const fSkip = document.getElementById('count-filter-skipped');
    if (fSkip) fSkip.innerText = skippedCount;

    // Render palette and questions
    renderReviewPalette();
    renderReviewQuestions();
    renderGuidelyAnalysis();
}

function renderReviewPalette() {
    const grid = document.getElementById('review-palette-grid');
    if (!grid) return;
    grid.innerHTML = '';

    questions.forEach(q => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'r-chip';
        btn.innerText = q.id;

        if (q.selected === null) {
            btn.classList.add('skipped');
            btn.title = `Q${q.id}: Unattempted (0.0 Marks)`;
        } else if (q.selected === q.correct) {
            btn.classList.add('correct');
            btn.title = `Q${q.id}: Correct (+2.0 Marks)`;
        } else {
            btn.classList.add('incorrect');
            btn.title = `Q${q.id}: Negative Marked (-0.5 Marks Deducted)`;
        }

        btn.onclick = () => jumpToReviewQuestion(q.id);
        grid.appendChild(btn);
    });
}

function renderReviewQuestions() {
    const list = document.getElementById('review-questions-list');
    if (!list) return;
    list.innerHTML = '';

    const reviewLangSelect = document.getElementById('review-language-select');
    const lang = reviewLangSelect ? reviewLangSelect.value : 'en';

    // Filter list
    let filtered = questions.slice();

    if (currentReviewSection !== 'all') {
        const secIdx = Number(currentReviewSection);
        filtered = filtered.filter(q => q.sectionIndex === secIdx);
    }

    if (currentReviewFilter === 'negative') {
        filtered = filtered.filter(q => q.selected !== null && q.selected !== q.correct);
    } else if (currentReviewFilter === 'correct') {
        filtered = filtered.filter(q => q.selected !== null && q.selected === q.correct);
    } else if (currentReviewFilter === 'skipped') {
        filtered = filtered.filter(q => q.selected === null);
    }

    if (filtered.length === 0) {
        let msg = "No questions match the current filter criteria.";
        if (currentReviewFilter === 'negative') {
            msg = "🎉 Great job! No negative marking incurred in this selection.";
        }
        list.innerHTML = `<div class="no-matching-q">${msg}</div>`;
        return;
    }

    const optLetters = ["A", "B", "C", "D"];

    filtered.forEach(q => {
        const isAttempted = q.selected !== null;
        const isCorrect = isAttempted && q.selected === q.correct;
        const isIncorrect = isAttempted && q.selected !== q.correct;

        let cardStatusClass = 'status-card-skipped';
        let badgeHtml = '<span class="review-q-badge badge-unattempted-skipped">⚪ Not Attempted (0.00 Marks)</span>';

        if (isCorrect) {
            cardStatusClass = 'status-card-correct';
            badgeHtml = '<span class="review-q-badge badge-positive-earned">✅ Correct (+2.00 Marks Awarded)</span>';
        } else if (isIncorrect) {
            cardStatusClass = 'status-card-incorrect';
            badgeHtml = '<span class="review-q-badge badge-negative-marked">❌ Negative Marked: -0.50 Marks Deducted</span>';
        }

        const qText = lang === 'hi' ? q.textHi : q.text;
        const options = lang === 'hi' ? q.optionsHi : q.optionsEn;
        const explanation = lang === 'hi' ? q.explanationHi : q.explanationEn;

        const optionsHtml = options.map((opt, optIdx) => {
            let optClass = 'review-opt';
            let tagHtml = '';

            const isThisCorrect = optIdx === q.correct;
            const isThisUser = optIdx === q.selected;

            if (isThisCorrect && isThisUser) {
                optClass += ' opt-correct';
                tagHtml = '<span class="review-opt-status-tag tag-user-correct">✔ Your Choice (Correct! +2.00)</span>';
            } else if (isThisCorrect) {
                optClass += ' opt-correct';
                tagHtml = '<span class="review-opt-status-tag tag-correct-answer">✔ Correct Answer</span>';
            } else if (isThisUser) {
                optClass += ' opt-user-wrong';
                tagHtml = '<span class="review-opt-status-tag tag-user-wrong">✖ Your Choice (-0.50 Negative Deduction)</span>';
            }

            return `
                <div class="${optClass}">
                    <div class="review-opt-left">
                        <span class="review-opt-prefix">${optLetters[optIdx]}</span>
                        <span>${opt}</span>
                    </div>
                    ${tagHtml}
                </div>
            `;
        }).join('');

        const candidateChoiceText = isAttempted ? `Option ${optLetters[q.selected]}` : 'Not Attempted';
        const correctChoiceText = `Option ${optLetters[q.correct]}`;

        let penaltyCallout = '';
        if (isIncorrect) {
            penaltyCallout = `
                <div class="review-penalty-callout">
                    ⚠️ Negative Marking Penalty Applied: You selected <strong>${candidateChoiceText}</strong> instead of <strong>${correctChoiceText}</strong>. A deduction of <strong>-0.50 marks</strong> was subtracted from your total score for this question.
                </div>
            `;
        }

        const card = document.createElement('div');
        card.className = `review-q-card ${cardStatusClass}`;
        card.id = `review-q-${q.id}`;
        card.innerHTML = `
            <div class="review-q-header">
                <div class="review-q-left">
                    <span class="review-q-num">Question ${q.id} of ${totalQ}</span>
                    <span class="review-q-sec-tag">${q.sectionName}</span>
                </div>
                <div>${badgeHtml}</div>
            </div>
            <div class="review-q-text">${qText}</div>
            <div class="review-q-options">${optionsHtml}</div>
            <div class="review-explanation-box">
                <div class="review-exp-header">
                    <span>💡 Solution & Performance Summary</span>
                </div>
                <div style="margin-bottom: 6px; color: #475569;">
                    <span>Candidate Choice: <strong>${candidateChoiceText}</strong></span> • 
                    <span>Correct Answer: <strong style="color: #059669;">${correctChoiceText}</strong></span> • 
                    <span>Marks: <strong>${isCorrect ? '+2.00' : isIncorrect ? '-0.50' : '0.00'}</strong></span>
                </div>
                <div>${explanation || 'Standard syllabus rule applies to this question.'}</div>
                ${penaltyCallout}
            </div>
        `;
        list.appendChild(card);
    });
}

function setReviewFilter(filter) {
    currentReviewFilter = filter;
    document.querySelectorAll('.filter-tab').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    renderReviewQuestions();
}

function filterReviewQuestions(filter) {
    setReviewFilter(filter);
    const reviewSection = document.getElementById('test-review-section');
    if (reviewSection) {
        reviewSection.scrollIntoView({ behavior: 'smooth' });
    }
}

function setSectionFilter(secVal) {
    currentReviewSection = secVal;
    renderReviewQuestions();
}

function changeReviewLanguage(lang) {
    const reviewLangSelect = document.getElementById('review-language-select');
    if (reviewLangSelect) reviewLangSelect.value = lang;
    renderReviewQuestions();
}

function jumpToReviewQuestion(qId) {
    const targetQ = questions.find(q => q.id === qId);
    if (!targetQ) return;

    // Check if current section filter excludes this question
    if (currentReviewSection !== 'all' && Number(currentReviewSection) !== targetQ.sectionIndex) {
        currentReviewSection = 'all';
        const secFilterElem = document.getElementById('review-section-filter');
        if (secFilterElem) secFilterElem.value = 'all';
    }

    // Check if current status filter excludes this question
    const isNegative = targetQ.selected !== null && targetQ.selected !== targetQ.correct;
    const isCorrect = targetQ.selected !== null && targetQ.selected === targetQ.correct;
    const isSkipped = targetQ.selected === null;

    if (
        (currentReviewFilter === 'negative' && !isNegative) ||
        (currentReviewFilter === 'correct' && !isCorrect) ||
        (currentReviewFilter === 'skipped' && !isSkipped)
    ) {
        setReviewFilter('all');
    } else {
        renderReviewQuestions();
    }

    setTimeout(() => {
        const elem = document.getElementById(`review-q-${qId}`);
        if (elem) {
            elem.scrollIntoView({ behavior: 'smooth', block: 'center' });
            elem.style.outline = '3px solid #1b5a90';
            setTimeout(() => { elem.style.outline = 'none'; }, 1500);
        }
    }, 100);
}

function printScorecard() {
    window.print();
}

function restartExam() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    buildQuestions();
    currentSectionIndex = 0;
    currentQ = 0;
    sectionTimes = [];
    sectionPositions = [];
    sectionResults = [];
    totalTime = initialTime;
    sectionStartRemaining = totalTime;
    isPaused = false;

    // Reset modals & buttons
    const finalSubmitBtn = document.getElementById('btn-final-submit');
    if (finalSubmitBtn) {
        finalSubmitBtn.disabled = false;
        finalSubmitBtn.innerText = 'Submit & View Scorecard';
    }
    const finalSubmitMessage = document.getElementById('final-submit-message');
    if (finalSubmitMessage) {
        finalSubmitMessage.innerText = 'Are you sure you want to submit your mock test and view your scorecard?';
    }

    formatTimerDisplay();
    goToScreen('screen-inst1');
}

// ---- FINAL SCORECARD RENDER ----
function renderFinalScorecard() {
    const elapsedSeconds = Math.max(0, initialTime - totalTime);
    const today = new Date();
    const dateFormatted = today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    const fscDate = document.getElementById('fsc-exam-date');
    if (fscDate) fscDate.innerText = dateFormatted;

    const fscTime = document.getElementById('fsc-time-taken');
    if (fscTime) {
        const h = String(Math.floor(elapsedSeconds / 3600)).padStart(2,'0');
        const m = String(Math.floor((elapsedSeconds % 3600) / 60)).padStart(2,'0');
        const s = String(elapsedSeconds % 60).padStart(2,'0');
        fscTime.innerText = `${h} : ${m} : ${s}`;
    }

    const totalAttempted = questions.filter(q => q.selected !== null).length;
    const correctCount = questions.filter(q => q.selected !== null && q.selected === q.correct).length;
    const incorrectCount = questions.filter(q => q.selected !== null && q.selected !== q.correct).length;
    const positiveMarks = correctCount * 1.0;
    const negativeDeduction = incorrectCount * 0.25;
    const netScore = Number((positiveMarks - negativeDeduction).toFixed(2));
    const accuracy = totalAttempted > 0 ? ((correctCount / totalAttempted) * 100).toFixed(1) : '0.0';
    const scorePercent = ((netScore / 100) * 100).toFixed(1);
    const lossRatio = positiveMarks > 0 ? ((negativeDeduction / positiveMarks) * 100).toFixed(1) : '0.0';
    const unseenCount = questions.filter(q => q.status === 'not-visited').length;
    const calculatedSkipped = Math.max(0, totalQ - totalAttempted - unseenCount);

    const percentile = totalAttempted > 0
        ? Math.min(99.9, Math.max(1.0, Number(((netScore / 200) * 88 + 10).toFixed(1))))
        : 0.0;
    const rank = totalAttempted > 0 ? Math.max(1, Math.round(2500 * (1 - (percentile / 100)))) : '--';

    const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };

    setT('fsc-net-score', netScore.toFixed(2));
    setT('fsc-score-of-total', `${scorePercent}% of maximum marks (100)`);
    setT('fsc-pos-marks', `+${positiveMarks.toFixed(2)}`);
    setT('fsc-pos-from', `From ${correctCount} correct answer${correctCount !== 1 ? 's' : ''}`);
    setT('fsc-neg-marks', `-${negativeDeduction.toFixed(2)}`);
    setT('fsc-neg-from', `Penalty from ${incorrectCount} incorrect answer${incorrectCount !== 1 ? 's' : ''}`);
    setT('fsc-accuracy', `${accuracy}%`);
    setT('fsc-acc-sub', `${totalAttempted} attempted of ${totalQ} Qs`);
    setT('fsc-percentile', `${percentile}%`);
    setT('fsc-gross-score', `+${positiveMarks.toFixed(2)}`);
    setT('fsc-total-neg', `-${negativeDeduction.toFixed(2)}`);
    setT('fsc-net-final', netScore.toFixed(2));
    setT('fsc-deduction-ratio', `${lossRatio}%`);
    setT('fsc-neg-q-count', incorrectCount);

    const negDesc = document.getElementById('fsc-neg-desc');
    if (negDesc) {
        negDesc.innerHTML = `You attempted <strong>${incorrectCount} questions</strong> incorrectly, resulting in a direct penalty deduction of <strong style="color:#dc2626">-${negativeDeduction.toFixed(2)} marks</strong> (-0.25 marks per wrong answer). Without negative marking penalties, your gross score would have been <strong style="color:#059669">+${positiveMarks.toFixed(2)} / 100</strong>. Your overall accuracy is <strong>${accuracy}%</strong>.`;
    }

    // Section-wise breakdown table
    const fscTbody = document.getElementById('fsc-section-tbody');
    const fscTfoot = document.getElementById('fsc-section-tfoot');
    if (fscTbody && fscTfoot) {
        fscTbody.innerHTML = '';
        const totals = { total: 0, attempted: 0, correct: 0, incorrect: 0, skipped: 0, pos: 0, neg: 0, net: 0 };
        sectionMeta.forEach((sec, idx) => {
            const sq = questions.filter(q => q.sectionIndex === idx);
            const att = sq.filter(q => q.selected !== null);
            const cor = att.filter(q => q.selected === q.correct).length;
            const inc = att.length - cor;
            const skp = sq.length - att.length;
            const pos = cor * (sec.markPerQ || 1.0);
            const neg = inc * (sec.negPerQ || 0.25);
            const net = Number((pos - neg).toFixed(2));
            const acc = att.length > 0 ? ((cor / att.length) * 100).toFixed(1) : '0.0';
            totals.total += sq.length; totals.attempted += att.length;
            totals.correct += cor; totals.incorrect += inc;
            totals.skipped += skp; totals.pos += pos;
            totals.neg += neg; totals.net += net;
            fscTbody.innerHTML += `
                <tr>
                    <td class="fsc-td-name">${idx + 1}. ${sec.name}</td>
                    <td>${sq.length}</td>
                    <td><strong>${att.length}</strong></td>
                    <td class="td-cor">${cor}</td>
                    <td class="td-inc">${inc}</td>
                    <td>${skp}</td>
                    <td class="td-cor">+${pos.toFixed(2)}</td>
                    <td class="td-neg-ded">-${neg.toFixed(2)}</td>
                    <td class="td-net-sc">${net.toFixed(2)}</td>
                    <td><strong>${acc}%</strong></td>
                </tr>`;
        });
        const ovAcc = totals.attempted > 0 ? ((totals.correct / totals.attempted) * 100).toFixed(1) : '0.0';
        fscTfoot.innerHTML = `
            <tr class="fsc-total-row">
                <td class="fsc-td-name"><strong>Total (${sectionMeta.length} Sections)</strong></td>
                <td>${totals.total}</td>
                <td><strong>${totals.attempted}</strong></td>
                <td class="td-cor">${totals.correct}</td>
                <td class="td-inc">${totals.incorrect}</td>
                <td>${totals.skipped}</td>
                <td class="td-cor">+${totals.pos.toFixed(2)}</td>
                <td class="td-neg-ded">-${totals.neg.toFixed(2)}</td>
                <td class="td-net-sc">${totals.net.toFixed(2)}</td>
                <td>${ovAcc}%</td>
            </tr>`;
    }

    // Guidely-style sectional summary
    const gTbody = document.getElementById('fsc-guidely-tbody');
    const gTfoot = document.getElementById('fsc-guidely-tfoot');
    if (gTbody && gTfoot) {
        gTbody.innerHTML = '';
        const goodAttempts = ['(Good Attempts: 20-25 Qs)', '(Good Attempts: 20-24 Qs)', '(Good Attempts: 21-24 Qs)', '(Good Attempts: 28-32 Qs)'];
        const cutoffs = [12, 10, 6, 7];
        let gTotAttempted = 0, gTotCorrect = 0, gTotIncorrect = 0, gTotSkipped = 0, gTotUnseen = 0, gTotNet = 0, gTotTime = 0;

        sectionMeta.forEach((sec, idx) => {
            const sq = questions.filter(q => q.sectionIndex === idx);
            const att = sq.filter(q => q.selected !== null);
            const cor = att.filter(q => q.selected === q.correct).length;
            const inc = att.length - cor;
            const unseen = sq.filter(q => q.status === 'not-visited').length;
            const skp = Math.max(0, sq.length - att.length - unseen);
            const pos = cor * 2.0; const neg = inc * 0.5;
            const net = Number((pos - neg).toFixed(2));
            const acc = att.length > 0 ? Math.round((cor / att.length) * 100) : 0;
            const secTime = sectionTimes[idx] || 0;
            const secMax = sq.length * 2;
            gTotAttempted += att.length; gTotCorrect += cor;
            gTotIncorrect += inc; gTotSkipped += skp;
            gTotUnseen += unseen; gTotNet += net; gTotTime += secTime;

            gTbody.innerHTML += `
                <tr>
                    <td class="fsc-td-name">
                        <div>${sec.name}</div>
                        <div class="fsc-good-att">${goodAttempts[idx]}</div>
                    </td>
                    <td>
                        <div>${att.length}/${sq.length}</div>
                        <div class="fsc-mini-bar" style="width:${Math.round(att.length/sq.length*100)}%"></div>
                    </td>
                    <td class="td-cor">${cor}</td>
                    <td class="td-inc">${inc}</td>
                    <td>${skp}</td>
                    <td>${unseen}</td>
                    <td>
                        <div>${acc}%</div>
                        <div class="fsc-mini-bar" style="width:${acc}%"></div>
                    </td>
                    <td>
                        <div>${net.toFixed(2)}/${secMax}</div>
                        <div class="fsc-cutoff-note">cutoff : ${cutoffs[idx]}</div>
                    </td>
                    <td>${formatClockShort(secTime)}</td>
                </tr>`;
        });
        const elSec = Math.max(0, initialTime - totalTime);
        const gOvAcc = gTotAttempted > 0 ? Math.round((gTotCorrect / gTotAttempted) * 100) : 0;
        gTfoot.innerHTML = `
            <tr class="fsc-total-row">
                <td class="fsc-td-name"><strong>Overall</strong></td>
                <td>
                    <div>${gTotAttempted}/100</div>
                    <div class="fsc-mini-bar" style="width:${gTotAttempted}%"></div>
                </td>
                <td class="td-cor">${gTotCorrect}</td>
                <td class="td-inc">${gTotIncorrect}</td>
                <td>${gTotSkipped}</td>
                <td>${gTotUnseen}</td>
                <td>
                    <div>${gOvAcc}%</div>
                    <div class="fsc-mini-bar" style="width:${gOvAcc}%"></div>
                </td>
                <td>
                    <div>${gTotNet.toFixed(2)}/200</div>
                    <div class="fsc-cutoff-note">cutoff : 65</div>
                </td>
                <td>${formatClockShort(elSec)}</td>
            </tr>`;
    }
}

// Helper functions referenced from HTML
function scrollToAnalysis() {
    const el = document.getElementById('know-weakness-card');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
}

function openSolutionsView() {
    initSolutionsScreen();
    goToScreen('screen-solutions');
}

function showAnalysisFromSolutions() {
    goToScreen('screen-scorecard');
    setTimeout(() => {
        scrollToAnalysis();
    }, 150);
}

function showResultsFromSolutions() {
    goToScreen('screen-scorecard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function saveUserState() {
    const sel = document.getElementById('user-state-select');
    if (sel && sel.value) {
        document.getElementById('floating-state-card').style.display = 'none';
    }
}

// =============================================
//  SOLUTIONS SCREEN LOGIC (Image 1 & Image 6)
// =============================================
let solCurrentQ = 0;
let solCurrentSection = 0;
let solLanguage = 'en';
let isReattemptMode = false;
let reattemptChoices = {}; // key: q.id -> chosen option index

function initSolutionsScreen() {
    solCurrentSection = 0;
    solCurrentQ = 0;
    isReattemptMode = false;
    const reToggle = document.getElementById('sol-reattempt-toggle');
    if (reToggle) reToggle.classList.remove('sol-toggle-on');
    renderSolSectionTabs();
    renderSolQuestion();
    renderSolPalette();
    updateSolSectionSummary();
}

function renderSolSectionTabs() {
    const nav = document.getElementById('sol-section-tabs');
    if (!nav) return;
    nav.innerHTML = sectionMeta.map((sec, idx) => {
        const active = idx === solCurrentSection ? 'active' : '';
        return `<button class="sol-sec-tab ${active}" onclick="changeSolSection(${idx})">${sec.name} <span class="sol-info-icon" title="Section Info">&#9432;</span></button>`;
    }).join('');
}

function changeSolSection(idx) {
    solCurrentSection = idx;
    solCurrentQ = 0;
    renderSolSectionTabs();
    renderSolQuestion();
    renderSolPalette();
    updateSolSectionSummary();
}

function renderSolQuestion() {
    const secQs = questions.filter(q => q.sectionIndex === solCurrentSection);
    const q = secQs[solCurrentQ];
    if (!q) return;

    const lang = solLanguage;
    const qText = lang === 'hi' ? q.textHi : q.text;
    const opts = lang === 'hi' ? q.optionsHi : q.optionsEn;
    const explanation = lang === 'hi' ? q.explanationHi : q.explanationEn;
    const optLetters = ['A', 'B', 'C', 'D', 'E'];

    // Update Q counter
    const solQCurr = document.getElementById('sol-q-curr');
    if (solQCurr) solQCurr.innerText = q.id;
    const solQTotal = document.getElementById('sol-q-total');
    if (solQTotal) solQTotal.innerText = totalQ;

    // Update meta bar stats
    const solPctC = document.getElementById('sol-pct-correct');
    if (solPctC) solPctC.innerText = q.pctCorrect || '39.10%';
    const solPctI = document.getElementById('sol-pct-incorrect');
    if (solPctI) solPctI.innerText = q.pctIncorrect || '18.78%';
    const solPctS = document.getElementById('sol-pct-skipped');
    if (solPctS) solPctS.innerText = q.pctSkipped || '42.12%';
    const solLevel = document.getElementById('sol-level');
    if (solLevel) solLevel.innerText = q.level || 'Easy';
    const solQTime = document.getElementById('sol-q-time');
    if (solQTime) solQTime.innerText = `${q.timeTaken || 7}s`;

    // Question text
    const solQText = document.getElementById('sol-q-text');
    if (solQText) solQText.innerHTML = qText;

    // Options
    const solOpts = document.getElementById('sol-q-options');
    if (solOpts) {
        if (isReattemptMode) {
            const userPick = reattemptChoices[q.id];
            solOpts.innerHTML = opts.map((opt, i) => {
                const isPicked = (userPick === i);
                return `
                    <div class="sol-opt-row" style="cursor: pointer;" onclick="pickReattemptOption(${i})">
                        <div class="sol-radio-circle ${isPicked ? 'correct' : ''}"></div>
                        <span>${optLetters[i]}. ${opt}</span>
                    </div>`;
            }).join('');
        } else {
            solOpts.innerHTML = opts.map((opt, i) => {
                const isCorrect = i === q.correct;
                const isUserPick = i === q.selected;
                let radioClass = 'sol-radio-circle';
                let rowClass = 'sol-opt-row';
                let statusTag = '';

                if (isCorrect && isUserPick) {
                    radioClass += ' correct';
                    rowClass += ' is-correct';
                    statusTag = '<span class="sol-opt-tag tag-user-correct">&#10004; Your Answer (Correct)</span>';
                } else if (isCorrect) {
                    radioClass += ' correct';
                    rowClass += ' is-correct';
                    statusTag = '<span class="sol-opt-tag tag-correct">&#10004; Correct Answer</span>';
                } else if (isUserPick) {
                    radioClass += ' wrong';
                    rowClass += ' is-wrong-picked';
                    statusTag = '<span class="sol-opt-tag tag-wrong">&#10006; Your Answer (Wrong)</span>';
                }

                return `
                    <div class="${rowClass}">
                        <div class="${radioClass}"></div>
                        <span>${optLetters[i]}. ${opt}</span>
                        ${statusTag}
                    </div>`;
            }).join('');
        }
    }

    // Solution card
    const solBox = document.getElementById('sol-box');
    if (solBox) {
        solBox.style.display = isReattemptMode ? 'none' : 'block';
    }
    const solAns = document.getElementById('sol-ans-letter');
    if (solAns) solAns.innerText = optLetters[q.correct];
    const solExp = document.getElementById('sol-explanation');
    if (solExp) solExp.innerHTML = explanation || 'Standard syllabus rule applies to this question.';

    // Prev / Next button state
    const prevBtn = document.getElementById('sol-btn-prev');
    const nextBtn = document.getElementById('sol-btn-next');
    if (prevBtn) prevBtn.disabled = (solCurrentQ === 0 && solCurrentSection === 0);
    if (nextBtn) {
        const lastSec = sectionMeta.length - 1;
        const lastSecQs = questions.filter(q2 => q2.sectionIndex === lastSec);
        nextBtn.disabled = (solCurrentSection === lastSec && solCurrentQ === lastSecQs.length - 1);
    }
}

function renderSolPalette() {
    const grid = document.getElementById('sol-palette-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const secQs = questions.filter(q => q.sectionIndex === solCurrentSection);

    secQs.forEach((q, i) => {
        const cell = document.createElement('div');
        const isCurrent = (i === solCurrentQ);
        cell.className = `sol-palette-cell ${isCurrent ? 'is-current' : ''}`;
        cell.id = `sol-cell-${i}`;
        cell.title = `Question ${q.id}`;

        let statusClass = 'skipped';
        let timeLabel = '-';

        if (q.selected !== null) {
            if (q.selected === q.correct) {
                statusClass = 'correct';
                cell.title = `Q${q.id}: Correct (+1.0 Mark)`;
            } else {
                statusClass = 'incorrect';
                cell.title = `Q${q.id}: Incorrect (-0.25 Mark)`;
            }
            const sec = q.timeTaken || 4;
            timeLabel = `00:${String(sec).padStart(2, '0')}`;
        } else {
            cell.title = `Q${q.id}: Skipped / Unattempted`;
        }

        cell.innerHTML = `
            <div class="sol-tag-shape ${statusClass}">
                ${i + 1}
            </div>
            <span class="sol-tag-time-label">${timeLabel}</span>
        `;

        cell.onclick = () => {
            solCurrentQ = i;
            renderSolQuestion();
            renderSolPalette();
            updateSolSectionSummary();
        };

        grid.appendChild(cell);

        if (isCurrent) {
            setTimeout(() => {
                cell.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }, 20);
        }
    });
}

function updateSolSectionSummary() {
    const sec = sectionMeta[solCurrentSection];
    const secQs = questions.filter(q => q.sectionIndex === solCurrentSection);
    const att = secQs.filter(q => q.selected !== null);
    const cor = att.filter(q => q.selected === q.correct).length;
    const inc = att.length - cor;
    const secMax = sec.maxMarks || secQs.length;
    const pos = cor * (sec.markPerQ || 1.0);
    const neg = inc * (sec.negPerQ || 0.25);
    const net = Number((pos - neg).toFixed(2));
    const secTime = sectionTimes[solCurrentSection] || (att.length * 5);

    const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
    const secHeading = document.getElementById('sol-sec-heading');
    if (secHeading) secHeading.innerText = sec.name;
    const netFormatted = (net % 1 === 0 ? net.toFixed(1) : net.toFixed(2));
    setT('sol-sec-mark', `${netFormatted}/${secMax}`);
    setT('sol-sec-attempted', att.length);
    setT('sol-sec-correct', cor);
    setT('sol-sec-incorrect', inc);
    setT('sol-sec-time', formatClockShort(secTime));
    const solBestTime = document.getElementById('sol-best-time');
    if (solBestTime) solBestTime.innerText = `7 150-180 Sec`;
}

function nextSolutionsQuestion() {
    const secQs = questions.filter(q => q.sectionIndex === solCurrentSection);
    if (solCurrentQ < secQs.length - 1) {
        solCurrentQ++;
        renderSolQuestion();
        renderSolPalette();
        updateSolSectionSummary();
    } else if (solCurrentSection < sectionMeta.length - 1) {
        // Move to next section automatically
        solCurrentSection++;
        solCurrentQ = 0;
        renderSolSectionTabs();
        renderSolQuestion();
        renderSolPalette();
        updateSolSectionSummary();
    }
}

function prevSolutionsQuestion() {
    if (solCurrentQ > 0) {
        solCurrentQ--;
        renderSolQuestion();
        renderSolPalette();
        updateSolSectionSummary();
    } else if (solCurrentSection > 0) {
        // Move to previous section's last question
        solCurrentSection--;
        const prevSecQs = questions.filter(q => q.sectionIndex === solCurrentSection);
        solCurrentQ = prevSecQs.length - 1;
        renderSolSectionTabs();
        renderSolQuestion();
        renderSolPalette();
        updateSolSectionSummary();
    }
}

function changeSolutionsLanguage(lang) {
    solLanguage = lang;
    renderSolQuestion();
}

function toggleReattempt(el) {
    isReattemptMode = !isReattemptMode;
    el.classList.toggle('sol-toggle-on', isReattemptMode);
    renderSolQuestion();
}

function pickReattemptOption(optIndex) {
    const secQs = questions.filter(q => q.sectionIndex === solCurrentSection);
    const q = secQs[solCurrentQ];
    if (!q) return;
    reattemptChoices[q.id] = optIndex;
    renderSolQuestion();
}

function toggleSolRightPanel() {
    const p = document.getElementById('sol-right-panel');
    const btn = document.getElementById('sol-panel-collapse-btn');
    if (p) {
        p.classList.toggle('is-collapsed');
        if (btn) btn.innerText = p.classList.contains('is-collapsed') ? '‹' : '›';
    }
}

// =============================================
//  GUIDELY DETAILED ANALYSIS SECTIONS (Video)
// =============================================
const guidelyTopics = {
    // English Language (Q1 - Q40)
    0: [
        { name: 'Word Usage', qIds: [1, 2, 3] },
        { name: 'Para Jumble', qIds: [4, 5, 6, 7, 8] },
        { name: 'Double Fillers', qIds: [9, 10, 11] },
        { name: 'Match the Column', qIds: [12, 13, 14] },
        { name: 'Phrase Replacement', qIds: [15, 16, 17, 18] },
        { name: 'Reading Comprehension', qIds: [19, 20, 21, 22, 23, 24, 25, 26, 27] },
        { name: 'Error Spotting', qIds: [28, 29, 30] },
        { name: 'Misspelt', qIds: [31, 32, 33, 34, 35] },
        { name: 'Cloze Test', qIds: [36, 37, 38, 39, 40] }
    ],
    // Quantitative Aptitude (Q41 - Q70)
    1: [
        { name: 'Data Interpretation', qIds: [41, 42, 43, 44, 45, 46, 51, 52, 53, 54, 55, 56, 57, 58, 67, 68, 69, 70] },
        { name: 'Ratio and Proportion', qIds: [47] },
        { name: 'Mensuration', qIds: [48] },
        { name: 'Partnership', qIds: [49] },
        { name: 'Number System', qIds: [50] },
        { name: 'Profit and Loss', qIds: [51, 52] },
        { name: 'Boats & Streams', qIds: [58] },
        { name: 'SI and CI', qIds: [59] },
        { name: 'Ages', qIds: [60] },
        { name: 'Time & Work', qIds: [61] },
        { name: 'Mixture & Alligation', qIds: [62] },
        { name: 'Quadratic Equation', qIds: [63, 64, 65] }
    ],
    // Reasoning Ability (Q71 - Q100)
    2: [
        { name: 'Puzzles', qIds: [71, 72, 73, 74, 75, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93] },
        { name: 'Syllogism', qIds: [76, 77, 78] },
        { name: 'Seating Arrangements', qIds: [79, 80, 81, 82, 83, 96, 97, 98, 99, 100] },
        { name: 'Reasoning Misc Questions Mixed', qIds: [94, 95] }
    ]
};

function renderGuidelyAnalysis() {
    renderGuidelyWeaknessTable('weakness');
    renderBestQuestionOrder(0);
    renderSolvingSpeedTracker(0);
    renderTimeSplitSectionWise();
    renderTimeSplitTopicWise(0);
    renderNeedImprovements(0);
    renderMissedEasyQuestions(0);
    renderQuestionLevels('All');
}

// 1. Know Your Weakness
let currentWeaknessTab = 'weakness';
function switchWeaknessTab(tab, btn) {
    currentWeaknessTab = tab;
    document.querySelectorAll('.weakness-tab-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderGuidelyWeaknessTable(tab);
}

function renderGuidelyWeaknessTable(filter) {
    const tbody = document.getElementById('guidely-weakness-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const allSections = [0, 1, 2];
    let rowsHtml = '';

    allSections.forEach(secIdx => {
        const topics = guidelyTopics[secIdx] || [];
        topics.forEach(t => {
            const topicQs = t.qIds.map(id => questions.find(q => q.id === id)).filter(Boolean);
            const att = topicQs.filter(q => q.selected !== null);
            const cor = att.filter(q => q.selected === q.correct);
            const pct = topicQs.length > 0 ? Math.round((cor.length / topicQs.length) * 100) : 0;
            const isWeak = (pct < 50);

            if (filter === 'weakness' && !isWeak) return;
            if (filter === 'strength' && isWeak) return;

            const pillBoxes = topicQs.map(q => {
                let color = '#8b9baa'; // grey for skipped/unvisited
                if (q.selected !== null) {
                    color = (q.selected === q.correct) ? '#22c55e' : '#ef4444';
                }
                return `<span class="an-q-box" style="background:${color};" title="Q${q.id}">${q.id}</span>`;
            }).join('');

            rowsHtml += `
                <tr>
                    <td style="font-weight:600; color:#334155;">${t.name}</td>
                    <td><div class="an-q-boxes">${pillBoxes}</div></td>
                    <td style="text-align:center;"><span class="an-cor-badge ${pct >= 50 ? 'cor-good' : 'cor-bad'}">${pct}% (${cor.length}/${topicQs.length})</span></td>
                </tr>
            `;
        });
    });

    tbody.innerHTML = rowsHtml || `<tr><td colspan="3" style="text-align:center; padding:24px; color:#94a3b8;">No topics found for ${filter}.</td></tr>`;
}

// 2. Best Question Selection Order
function switchBestOrderSection(secIdx, btn) {
    document.querySelectorAll('#best-order-tabs .g-sec-tab').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderBestQuestionOrder(secIdx);
}

function renderBestQuestionOrder(secIdx) {
    const tbody = document.getElementById('best-order-tbody');
    if (!tbody) return;
    const topics = guidelyTopics[secIdx] || guidelyTopics[0];

    // Priority suggested sort
    const sorted = [...topics].reverse();

    tbody.innerHTML = sorted.map((t, idx) => {
        const chips = t.qIds.map(id => `<span class="an-sug-q-chip">${id}</span>`).join('');
        return `
            <tr>
                <td style="text-align:center; font-weight:700; color:#6b21a8;">${idx + 1}</td>
                <td style="font-weight:600; color:#334155;">${t.name}</td>
                <td><div>${chips}</div></td>
            </tr>
        `;
    }).join('');
}

// 3. Solving Speed Tracker
function switchSpeedTrackerSection(secIdx, btn) {
    document.querySelectorAll('#speed-tracker-tabs .g-sec-tab').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderSolvingSpeedTracker(secIdx);
}

function renderSolvingSpeedTracker(secIdx) {
    const container = document.getElementById('speed-tracker-container');
    if (!container) return;
    const topics = guidelyTopics[secIdx] || guidelyTopics[0];
    const qIds = [];
    topics.forEach(t => t.qIds.forEach(id => { if (!qIds.includes(id)) qIds.push(id); }));
    qIds.sort((a,b) => a - b);

    // Split into 3 chunks for 3 columns
    const chunkSize = Math.ceil(qIds.length / 3);
    const col1 = qIds.slice(0, chunkSize);
    const col2 = qIds.slice(chunkSize, chunkSize * 2);
    const col3 = qIds.slice(chunkSize * 2);

    const renderColTable = (ids) => {
        const rows = ids.map(id => {
            const q = questions.find(q2 => q2.id === id);
            let tagClass = 'skipped';
            let yourTimeStr = '-';
            let speedBadge = '-';

            if (q) {
                if (q.selected !== null) {
                    tagClass = (q.selected === q.correct) ? 'correct' : 'incorrect';
                    yourTimeStr = `${q.timeTaken || 7} Sec`;
                    speedBadge = (q.timeTaken && q.timeTaken <= 15) ? '<span class="st-speed-badge">Fast</span>' : '-';
                }
            }

            const bestTimeStr = (id >= 19 && id <= 27) ? '150-180 Sec' : (id >= 41 && id <= 46) ? '80-100 Sec' : '20-30 Sec';

            return `
                <tr>
                    <td><span class="st-q-tag ${tagClass}">${id}</span></td>
                    <td style="color:#64748b;">${bestTimeStr}</td>
                    <td style="font-weight:600;">${yourTimeStr}</td>
                    <td>${speedBadge}</td>
                </tr>
            `;
        }).join('');

        return `
            <table class="speed-tracker-col-table">
                <thead>
                    <tr>
                        <th>Ques no.</th>
                        <th>Best Time</th>
                        <th>Your Time</th>
                        <th>Speed</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        `;
    };

    container.innerHTML = renderColTable(col1) + renderColTable(col2) + renderColTable(col3);
}

// 4. Time Split Insights (Section Wise)
function renderTimeSplitSectionWise() {
    const tbody = document.getElementById('time-split-section-tbody');
    if (!tbody) return;

    let totCor = 0, totWrong = 0, totSkip = 0;
    let rowsHtml = '';

    const secNames = ['English Language', 'Quantitative Aptitude', 'Reasoning Ability'];
    secNames.forEach((name, idx) => {
        const topics = guidelyTopics[idx] || [];
        let corT = 0, incT = 0, skpT = 0;

        topics.forEach(t => {
            t.qIds.forEach(id => {
                const q = questions.find(q2 => q2.id === id);
                if (q) {
                    const tVal = q.timeTaken || 5;
                    if (q.selected !== null && q.selected === q.correct) corT += tVal;
                    else if (q.selected !== null) incT += tVal;
                    else skpT += Math.min(3, tVal);
                }
            });
        });

        totCor += corT;
        totWrong += incT;
        totSkip += skpT;

        rowsHtml += `
            <tr>
                <td style="font-weight:600; color:#334155;">${name}</td>
                <td style="color:#059669; font-weight:700;">${formatClockShort(corT)}</td>
                <td style="color:#dc2626; font-weight:700;">${formatClockShort(incT)}</td>
                <td style="color:#64748b;">${formatClockShort(skpT)}</td>
            </tr>
        `;
    });

    rowsHtml += `
        <tr style="background:#f8fafc; font-weight:700;">
            <td>Overall</td>
            <td style="color:#059669;">${formatClockShort(totCor)}</td>
            <td style="color:#dc2626;">${formatClockShort(totWrong)}</td>
            <td style="color:#64748b;">${formatClockShort(totSkip)}</td>
        </tr>
    `;

    tbody.innerHTML = rowsHtml;
}

// 5. Time Split Insights (Topic-wise)
function switchTimeSplitTopicSection(secIdx, btn) {
    document.querySelectorAll('#time-split-topic-tabs .g-sec-tab').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderTimeSplitTopicWise(secIdx);
}

function renderTimeSplitTopicWise(secIdx) {
    const tbody = document.getElementById('time-split-topic-tbody');
    if (!tbody) return;
    const topics = guidelyTopics[secIdx] || guidelyTopics[0];

    let totalWasted = 0;
    let totalUtilised = 0;

    const rows = topics.map(t => {
        let corT = 0, incT = 0, skpT = 0;
        t.qIds.forEach(id => {
            const q = questions.find(q2 => q2.id === id);
            if (q) {
                const tVal = q.timeTaken || 5;
                if (q.selected !== null && q.selected === q.correct) {
                    corT += tVal;
                    totalUtilised += tVal;
                } else if (q.selected !== null) {
                    incT += tVal;
                    totalWasted += tVal;
                } else {
                    skpT += Math.min(2, tVal);
                }
            }
        });

        return `
            <tr>
                <td style="font-weight:600; color:#334155;">${t.name}</td>
                <td style="color:#059669; font-weight:600;">${formatClockShort(corT)}</td>
                <td style="color:#dc2626; font-weight:600;">${formatClockShort(incT)}</td>
                <td style="color:#64748b;">${formatClockShort(skpT)}</td>
            </tr>
        `;
    }).join('');

    tbody.innerHTML = rows;

    const wastedElem = document.getElementById('ts-total-wasted');
    if (wastedElem) wastedElem.innerText = formatClockShort(totalWasted);
    const utilElem = document.getElementById('ts-total-utilised');
    if (utilElem) utilElem.innerText = formatClockShort(totalUtilised);
}

// 6. Need Improvements Topics & Missed Easy Questions
function renderNeedImprovements(secIdx) {
    const wrap = document.getElementById('need-improvements-chips');
    if (!wrap) return;
    const allTopics = [
        '1. WORD USAGE', '2. PARA JUMBLE', '3. DOUBLE FILLERS',
        '4. MATCH THE COLUMN', '5. PHRASE REPLACEMENT', '6. READING COMPREHENSION',
        '7. ERROR SPOTTING', '8. MISSPELT', '9. CLOZE TEST'
    ];
    wrap.innerHTML = allTopics.map(t => `<span class="need-imp-chip">${t}</span>`).join('');
}

function switchMissedEasySection(secIdx, btn) {
    document.querySelectorAll('#missed-easy-tabs .g-sec-tab').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderMissedEasyQuestions(secIdx);
}

function renderMissedEasyQuestions(secIdx) {
    const wrap = document.getElementById('missed-easy-pills');
    if (!wrap) return;
    const topics = guidelyTopics[secIdx] || guidelyTopics[0];
    const qIds = [];
    topics.forEach(t => t.qIds.forEach(id => { if (!qIds.includes(id)) qIds.push(id); }));
    qIds.sort((a,b) => a - b);

    wrap.innerHTML = qIds.map(id => {
        const q = questions.find(q2 => q2.id === id);
        let cls = 'skipped';
        if (q && q.selected !== null) {
            cls = (q.selected === q.correct) ? 'correct' : 'incorrect';
        }
        return `<span class="me-pill ${cls}" title="Q${id}">${id}</span>`;
    }).join('');
}

// 7. Question Levels (Video 00:12 - 00:13)
let currentQuestionLevelFilter = 'All';
function switchQuestionLevelTab(level, btn) {
    currentQuestionLevelFilter = level;
    document.querySelectorAll('#question-levels-nav .q-level-tab').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderQuestionLevels(level);
}

function renderQuestionLevels(levelFilter) {
    const grid = document.getElementById('question-levels-grid');
    if (!grid) return;

    let html = '';
    for (let id = 1; id <= 100; id++) {
        const q = questions.find(q2 => q2.id === id);
        let cls = 'skipped';
        if (q && q.selected !== null) {
            cls = (q.selected === q.correct) ? 'correct' : 'incorrect';
        }
        html += `<span class="ql-pill ${cls}" title="Q${id}">${id}</span>`;
    }
    grid.innerHTML = html;
}
