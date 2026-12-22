// Anti-Inspect 
document.addEventListener('contextmenu', e => e.preventDefault());
document.onkeydown = function(e) {
    if(e.keyCode == 123 || (e.ctrlKey && e.shiftKey && (e.keyCode == 73 || e.keyCode == 74 || e.keyCode == 67)) || (e.ctrlKey && e.keyCode == 85)) return false;
};

let scrollWarningTimer = null;
let scrollWarnBarRaf = null;
let activeTouchScroll = null;

function isScrollRestrictedScreenActive() {
    return Boolean(document.querySelector('#screen-inst1.active, #screen-inst2.active, #screen-exam.active'));
}

function isTouchOnNativeScrollbar(target, clientX, clientY) {
    let node = target instanceof Element ? target : null;
    while (node && node !== document.documentElement) {
        const rect = node.getBoundingClientRect();
        if (node.scrollHeight > node.clientHeight && clientX >= rect.left + node.clientWidth && clientX <= rect.right) {
            return true;
        }
        if (node.scrollWidth > node.clientWidth && clientY >= rect.top + node.clientHeight && clientY <= rect.bottom) {
            return true;
        }
        node = node.parentElement;
    }
    return false;
}

function resetScrollWarnBar(toast) {
    const bar = toast.querySelector('.scroll-warn-timer-bar');
    if (!bar) return;
    bar.classList.remove('counting');
    if (scrollWarnBarRaf) {
        cancelAnimationFrame(scrollWarnBarRaf);
        scrollWarnBarRaf = null;
    }
    scrollWarnBarRaf = requestAnimationFrame(() => {
        scrollWarnBarRaf = requestAnimationFrame(() => {
            scrollWarnBarRaf = null;
            if (!toast.hidden) {
                bar.classList.add('counting');
            }
        });
    });
}

function showScrollWarningModal() {
    const toast = document.getElementById('modal-scroll-warning');
    if (!toast) return;
    if (scrollWarningTimer) {
        clearTimeout(scrollWarningTimer);
        scrollWarningTimer = null;
    }
    const alreadyVisible = !toast.hidden && toast.classList.contains('visible');
    if (!alreadyVisible) {
        toast.hidden = false;
        toast.classList.remove('visible');
        void toast.offsetWidth;
        toast.classList.add('visible');
    }
    resetScrollWarnBar(toast);
    scrollWarningTimer = setTimeout(closeScrollWarningModal, 4000);
}

function closeScrollWarningModal() {
    if (scrollWarningTimer) {
        clearTimeout(scrollWarningTimer);
        scrollWarningTimer = null;
    }
    if (scrollWarnBarRaf) {
        cancelAnimationFrame(scrollWarnBarRaf);
        scrollWarnBarRaf = null;
    }
    const toast = document.getElementById('modal-scroll-warning');
    if (!toast) return;
    const bar = toast.querySelector('.scroll-warn-timer-bar');
    if (bar) bar.classList.remove('counting');
    toast.classList.remove('visible');
    toast.hidden = true;
}

document.querySelectorAll(
    '#screen-inst1 .inst-container, ' +
    '#screen-inst2 .inst-container, ' +
    '#screen-inst2 .inst-declaration-section, ' +
    '#screen-exam .q-content, ' +
    '#screen-exam .palette-grid, ' +
    '#screen-exam .section-tabs, ' +
    '#modal-summary .modal-body, ' +
    '#modal-final-summary .modal-body, ' +
    '#modal-change-section .chg-sec-modal-content'
).forEach(container => {
    container.addEventListener('scroll', () => {
        const toast = document.getElementById('modal-scroll-warning');
        if (toast && !toast.hidden) {
            closeScrollWarningModal();
        }
    });
});

window.addEventListener('wheel', event => {
    if (!isScrollRestrictedScreenActive()) return;
    event.preventDefault();
    event.stopPropagation();
    showScrollWarningModal();
}, { passive: false, capture: true });

window.addEventListener('mousedown', event => {
    if (!isScrollRestrictedScreenActive()) return;
    if (event.button === 1) {
        event.preventDefault();
        showScrollWarningModal();
    }
}, { capture: true });

window.addEventListener('touchstart', event => {
    if (!isScrollRestrictedScreenActive() || event.touches.length !== 1) {
        activeTouchScroll = null;
        return;
    }
    const touch = event.touches[0];
    if (isTouchOnNativeScrollbar(event.target, touch.clientX, touch.clientY)) {
        activeTouchScroll = null;
        return;
    }
    activeTouchScroll = {
        startX: touch.clientX,
        startY: touch.clientY,
        warned: false
    };
}, { passive: true, capture: true });

window.addEventListener('touchmove', event => {
    if (!isScrollRestrictedScreenActive() || !activeTouchScroll || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const dist = Math.hypot(touch.clientX - activeTouchScroll.startX, touch.clientY - activeTouchScroll.startY);
    if (dist >= 4 && event.cancelable) {
        event.preventDefault();
        event.stopPropagation();
        if (!activeTouchScroll.warned) {
            activeTouchScroll.warned = true;
            showScrollWarningModal();
        }
    }
}, { passive: false, capture: true });

window.addEventListener('touchend', () => {
    activeTouchScroll = null;
}, { passive: true, capture: true });

window.addEventListener('touchcancel', () => {
    activeTouchScroll = null;
}, { passive: true, capture: true });

const THEME_STORAGE_KEY = 'testoThemeMode';

function getStoredThemeMode() {
    try {
        return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch (e) {
        return 'light';
    }
}

function setThemeMode(mode) {
    const resolved = mode === 'dark' ? 'dark' : 'light';
    const isDark = resolved === 'dark';
    document.documentElement.dataset.theme = resolved;
    if (document.body) {
        document.body.classList.add('theme-switching');
        document.body.classList.toggle('dark-mode', isDark);
        void document.body.offsetWidth;
        requestAnimationFrame(() => {
            if (document.body) document.body.classList.remove('theme-switching');
        });
    }
    document.querySelectorAll('.theme-mode-btn').forEach(btn => {
        const active = btn.dataset.themeChoice === resolved;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
    });
    try {
        localStorage.setItem(THEME_STORAGE_KEY, resolved);
    } catch (e) {
        // Ignore storage errors on restricted origins
    }
    return resolved;
}

function toggleThemeMode() {
    const isDark = document.body && document.body.classList.contains('dark-mode');
    return setThemeMode(isDark ? 'light' : 'dark');
}

setThemeMode(getStoredThemeMode());

function goToScreen(id) {
    closeScrollWarningModal();
    if (id !== 'screen-final-scorecard' && typeof hideScorecardFeatureGuide === 'function') {
        hideScorecardFeatureGuide();
    }
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}

function syncFullscreenState() {
    const isFs = Boolean(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: fullscreen)').matches)
    );
    if (document.body) {
        document.body.classList.toggle('exam-fullscreen', isFs);
    }
    const expandBtn = document.querySelector('#screen-exam .expand-btn');
    if (expandBtn) {
        expandBtn.textContent = isFs ? '⤡' : '⤢';
        expandBtn.title = isFs ? 'Exit Fullscreen' : 'Fullscreen';
        expandBtn.setAttribute('aria-pressed', String(isFs));
    }
    return isFs;
}

function toggleFullscreen() {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
    } else {
        document.exitFullscreen().catch(() => {});
    }
}

document.addEventListener('fullscreenchange', syncFullscreenState);
document.addEventListener('webkitfullscreenchange', syncFullscreenState);
window.addEventListener('resize', syncFullscreenState);
syncFullscreenState();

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

const instTranslations = {
    en: {
        inst1SubHeader: "Instructions",
        inst2SubHeader: "Other Important Instructions",
        metaQuestions: "Total Questions",
        metaMarks: "Maximum Marks",
        metaDuration: "Duration",
        metaDurationVal: "60 mins",
        textSizeLbl: "Text Size:",
        viewInLbl: "View in:",
        inst1MainLead: "Please read the instructions carefully",
        inst1GenHeading: "General Instructions:",
        instLead: "Please read the following instructions very carefully:",
        thSlNo: "SL No.",
        thName: "Name of test",
        thQuestions: "No of Questions",
        thMarks: "Max. Marks",
        thDuration: "Duration",
        sec0Name: "General Intelligence and Reasoning",
        sec1Name: "General Awareness",
        sec2Name: "Quantitative Aptitude",
        sec3Name: "English Comprehension",
        totalLbl: "Total",
        inst1Point1: "Total duration of examination is 60 minutes.",
        inst1Point2: "The clock will be set at the server. The countdown timer in the top right corner of screen will display the remaining time available for you to complete the examination. When the timer reaches zero, the examination will end by itself. You will not be required to end or submit your examination.",
        inst1Point3: "The Question Palette displayed on the right side of screen will show the status of each question using one of the following symbols:",
        sym1Desc: "You have not visited the question yet.",
        sym2Desc: "You have not answered the question.",
        sym3Desc: "You have answered the question.",
        sym4Desc: "You have NOT answered the question, but have marked the question for review.",
        sym5Desc: "The question(s) \"Answered and Marked for Review\" will be considered for evaluation.",
        inst1ReviewNote: "The Marked for Review status for a question simply indicates that you would like to look at that question again. <span class=\"inst-red-italic\">If a question is answered and Marked for Review, your answer for that question will be considered in the evaluation.</span>",
        inst1Point4: "You can click on the \">\" arrow which appears to the left of question palette to collapse the question palette thereby maximizing the question window. To view the question palette again, you can click on \"<\" which appears on the right side of question window.",
        inst1Point5: "You can click on your \"Profile\" image on top right corner of your screen to change the language during the exam for entire question paper. On clicking of Profile image you will get a drop-down to change the question content to the desired language.",
        inst1Point6: "You can click on <span class=\"inst-arrow-badge\" aria-hidden=\"true\">&#8595;</span> to navigate to the bottom and <span class=\"inst-arrow-badge\" aria-hidden=\"true\">&#8593;</span> to navigate to the top of the question area, without scrolling.",
        inst1NavQHeading: "Navigating to a Question:",
        inst1Point7: "To answer a question, do the following:",
        inst1Point7a: "Click on the question number in the Question Palette at the right of your screen to go to that numbered question directly. By selecting answer to this question and thereafter going to the next question directly from question palette does NOT save your answer to the current question.",
        inst1Point7b: "Click on <strong>Save &amp; Next</strong> to save your answer for the current question and then go to the next question.",
        inst1Point7c: "Click on <strong>Mark for Review &amp; Next</strong> to save your answer for the current question, mark it for review, and then go to the next question.",
        inst1AnsQHeading: "Answering a Question:",
        inst1Point8: "Procedure for answering a multiple choice type question:",
        inst1Point8a: "To select your answer, click on the button of one of the options",
        inst1Point8b: "To deselect your chosen answer, click on the button of the chosen option again or click on the <strong>Clear Response</strong> button",
        inst1Point8c: "To change your chosen answer, click on the button of another option",
        inst1Point8d: "To save your answer, you MUST click on the <strong>Save &amp; Next</strong> button",
        inst1Point8e: "To mark the question for review, click on the <strong>Mark for Review &amp; Next</strong> button.",
        inst1Point9: "To change your answer to a question that has already been answered, first select that question for answering and then follow the procedure for answering the question.",
        inst1NavSecHeading: "Navigating through sections:",
        inst1Point10: "Sections in this question paper are displayed on the top bar of the screen. Questions in a section can be viewed by clicking on the section name. The section you are currently viewing is highlighted.",
        inst1Point11: "After clicking the <strong>Save &amp; Next</strong> button on the last question for a section, you will automatically be taken to the first question of the next section.",
        inst1Point12: "You can shuffle between sections and questions anytime during the examination as per your convenience only during the time stipulated.",
        inst1Point13: "Candidate can view the corresponding section summary as part of the legend that appears in every section above the question palette.",
        inst1ImgHeading: "Instruction for images:",
        inst1Point14: "To zoom the image provided in the question roll the cursor over it.",
        inst2Point1: "You have <strong>60 minutes</strong> to complete the test.",
        inst2Point2: "The test contains a total of <strong>100 questions</strong> for <strong>200 Marks</strong>.",
        inst2Point3: "There is only one correct answer to each question. Click on the most appropriate option to mark it as your answer.",
        inst2Point4: "You will be awarded <strong>+2.00</strong> for each correct answer and <strong>-0.50</strong> will be deducted for each wrong answer.",
        inst2Point5: "This is a Mock test. Question Paper displayed is for practice purpose only.",
        chooseLangLbl: "Choose Your default Language:",
        langNote: "Please note all questions will appear in your default language. This language can be changed for a particular question later on.",
        declareText: "I have read and understood the instructions. All computer hardware allotted to me are in proper working condition. I declare that I am not in possession of / not wearing any / not carrying any prohibited gadget like mobile phone, bluetooth devices, etc. / any prohibited material with me into the examination hall."
    },
    hi: {
        inst1SubHeader: "निर्देश",
        inst2SubHeader: "अन्य महत्वपूर्ण निर्देश",
        metaQuestions: "कुल प्रश्न",
        metaMarks: "अधिकतम अंक",
        metaDuration: "अवधि",
        metaDurationVal: "60 मिनट",
        textSizeLbl: "टेक्स्ट आकार:",
        viewInLbl: "भाषा:",
        inst1MainLead: "कृपया निर्देशों को ध्यानपूर्वक पढ़ें",
        inst1GenHeading: "सामान्य निर्देश:",
        instLead: "कृपया निम्नलिखित निर्देशों को ध्यानपूर्वक पढ़ें:",
        thSlNo: "क्र.सं.",
        thName: "परीक्षा का नाम",
        thQuestions: "प्रश्नों की संख्या",
        thMarks: "अधिकतम अंक",
        thDuration: "अवधि",
        sec0Name: "सामान्य बुद्धिमत्ता और तर्कशक्ति",
        sec1Name: "सामान्य जागरूकता",
        sec2Name: "मात्रात्मक अभिक्षमता",
        sec3Name: "अंग्रेजी बोधगम्यता",
        totalLbl: "कुल",
        inst1Point1: "परीक्षा की कुल अवधि 60 मिनट है।",
        inst1Point2: "घड़ी सर्वर पर सेट की जाएगी। स्क्रीन के ऊपरी दाएँ कोने में उलटी गिनती टाइमर परीक्षा पूरी करने के लिए शेष समय दिखाएगा। जब टाइमर शून्य पर पहुँचेगा, परीक्षा स्वतः समाप्त हो जाएगी।",
        inst1Point3: "स्क्रीन के दाईं ओर प्रदर्शित प्रश्न पैलेट निम्नलिखित प्रतीकों का उपयोग करके प्रत्येक प्रश्न की स्थिति दिखाएगा:",
        sym1Desc: "आपने अभी तक इस प्रश्न को नहीं देखा है।",
        sym2Desc: "आपने इस प्रश्न का उत्तर नहीं दिया है।",
        sym3Desc: "आपने इस प्रश्न का उत्तर दे दिया है।",
        sym4Desc: "आपने इस प्रश्न का उत्तर नहीं दिया है, लेकिन इसे समीक्षा के लिए चिह्नित किया है।",
        sym5Desc: "\"उत्तर दिया गया और समीक्षा के लिए चिह्नित\" प्रश्न मूल्यांकन के लिए माने जाएँगे।",
        inst1ReviewNote: "समीक्षा के लिए चिह्नित स्थिति केवल यह दर्शाती है कि आप उस प्रश्न को फिर से देखना चाहते हैं। <span class=\"inst-red-italic\">यदि किसी प्रश्न का उत्तर दिया गया है और समीक्षा के लिए चिह्नित किया गया है, तो आपका उत्तर मूल्यांकन में शामिल किया जाएगा।</span>",
        inst1Point4: "प्रश्न विंडो को बड़ा करने के लिए आप प्रश्न पैलेट के बाईं ओर दिखाई देने वाले \">\" तीर पर क्लिक करके पैलेट को संक्षिप्त कर सकते हैं। इसे पुनः देखने के लिए \"<\" पर क्लिक करें।",
        inst1Point5: "पूरी परीक्षा के लिए भाषा बदलने हेतु आप स्क्रीन के ऊपरी दाएँ कोने में अपनी \"प्रोफ़ाइल\" या भाषा मेनू पर क्लिक कर सकते हैं।",
        inst1Point6: "बिना स्क्रॉल किए प्रश्न क्षेत्र के नीचे जाने के लिए <span class=\"inst-arrow-badge\" aria-hidden=\"true\">&#8595;</span> और ऊपर जाने के लिए <span class=\"inst-arrow-badge\" aria-hidden=\"true\">&#8593;</span> पर क्लिक करें।",
        inst1NavQHeading: "प्रश्न पर जाना:",
        inst1Point7: "किसी प्रश्न का उत्तर देने के लिए निम्नलिखित करें:",
        inst1Point7a: "सीधे उस प्रश्न पर जाने के लिए स्क्रीन के दाईं ओर प्रश्न पैलेट में प्रश्न संख्या पर क्लिक करें। उत्तर चुनने के बाद पैलेट से सीधे अगले प्रश्न पर जाने से वर्तमान प्रश्न का उत्तर सहेजा नहीं जाता है।",
        inst1Point7b: "वर्तमान प्रश्न का उत्तर सहेजने और अगले प्रश्न पर जाने के लिए <strong>Save &amp; Next</strong> पर क्लिक करें।",
        inst1Point7c: "वर्तमान प्रश्न का उत्तर सहेजने, समीक्षा के लिए चिह्नित करने और अगले प्रश्न पर जाने के लिए <strong>Mark for Review &amp; Next</strong> पर क्लिक करें।",
        inst1AnsQHeading: "प्रश्न का उत्तर देना:",
        inst1Point8: "बहुविकल्पीय प्रश्न का उत्तर देने की प्रक्रिया:",
        inst1Point8a: "अपना उत्तर चुनने के लिए किसी एक विकल्प के बटन पर क्लिक करें",
        inst1Point8b: "चुने हुए उत्तर को हटाने के लिए उसी विकल्प पर फिर क्लिक करें या <strong>Clear Response</strong> बटन पर क्लिक करें",
        inst1Point8c: "अपना चुना हुआ उत्तर बदलने के लिए दूसरे विकल्प के बटन पर क्लिक करें",
        inst1Point8d: "अपना उत्तर सहेजने के लिए आपको <strong>Save &amp; Next</strong> बटन पर अवश्य क्लिक करना होगा",
        inst1Point8e: "प्रश्न को समीक्षा के लिए चिह्नित करने हेतु <strong>Mark for Review &amp; Next</strong> बटन पर क्लिक करें।",
        inst1Point9: "पहले से उत्तर दिए गए प्रश्न का उत्तर बदलने के लिए पहले उस प्रश्न को चुनें और फिर उत्तर देने की प्रक्रिया का पालन करें।",
        inst1NavSecHeading: "खंडों के बीच जाना:",
        inst1Point10: "इस प्रश्न पत्र के खंड स्क्रीन के शीर्ष बार पर प्रदर्शित होते हैं। खंड नाम पर क्लिक करके उस खंड के प्रश्न देखे जा सकते हैं। वर्तमान खंड हाइलाइट रहता है।",
        inst1Point11: "किसी खंड के अंतिम प्रश्न पर <strong>Save &amp; Next</strong> पर क्लिक करने के बाद आप स्वतः अगले खंड के पहले प्रश्न पर पहुँच जाएँगे।",
        inst1Point12: "आप निर्धारित समय के भीतर अपनी सुविधा के अनुसार किसी भी समय खंडों और प्रश्नों के बीच जा सकते हैं।",
        inst1Point13: "अभ्यर्थी प्रश्न पैलेट के ऊपर प्रत्येक खंड में दिखाई देने वाले लेजेंड में संबंधित खंड सारांश देख सकते हैं।",
        inst1ImgHeading: "चित्रों के लिए निर्देश:",
        inst1Point14: "प्रश्न में दिए गए चित्र को ज़ूम करने के लिए कर्सर को उस पर ले जाएँ।",
        inst2Point1: "परीक्षा पूरी करने के लिए आपके पास <strong>60 मिनट</strong> हैं।",
        inst2Point2: "इस परीक्षा में <strong>200 अंकों</strong> के लिए कुल <strong>100 प्रश्न</strong> हैं।",
        inst2Point3: "प्रत्येक प्रश्न का केवल एक ही सही उत्तर है। अपना उत्तर चिह्नित करने के लिए सबसे उपयुक्त विकल्प पर क्लिक करें।",
        inst2Point4: "प्रत्येक सही उत्तर के लिए आपको <strong>+2.00</strong> अंक दिए जाएँगे और प्रत्येक गलत उत्तर के लिए <strong>-0.50</strong> अंक काटे जाएँगे।",
        inst2Point5: "यह एक मॉक टेस्ट है। प्रदर्शित प्रश्न पत्र केवल अभ्यास के उद्देश्य से है।",
        chooseLangLbl: "अपनी डिफ़ॉल्ट भाषा चुनें:",
        langNote: "कृपया ध्यान दें कि सभी प्रश्न आपकी डिफ़ॉल्ट भाषा में दिखाई देंगे। बाद में किसी विशेष प्रश्न के लिए इस भाषा को बदला जा सकता है।",
        declareText: "मैंने निर्देश पढ़ और समझ लिए हैं। मुझे आवंटित सभी कंप्यूटर हार्डवेयर सही कार्य स्थिति में हैं। मैं घोषणा करता/करती हूँ कि मेरे पास परीक्षा हॉल में मोबाइल फोन, ब्लूटूथ डिवाइस आदि जैसा कोई निषिद्ध उपकरण या सामग्री नहीं है।"
    }
};

function setExamTextSize(size) {
    const valid = ['sm', 'md', 'lg'].includes(size) ? size : 'md';
    const sel = document.getElementById('exam-text-size');
    if (sel) sel.value = valid;
    document.querySelectorAll('#screen-exam .q-content').forEach(el => {
        el.classList.remove('exam-size-sm', 'exam-size-md', 'exam-size-lg');
        el.classList.add(`exam-size-${valid}`);
    });
}

function setInstTextSize(size) {
    const valid = ['sm', 'md', 'lg'].includes(size) ? size : 'md';
    ['inst1-text-size', 'inst2-text-size'].forEach(id => {
        const sel = document.getElementById(id);
        if (sel) sel.value = valid;
    });
    document.querySelectorAll('#screen-inst1 .inst-container, #screen-inst2 .inst-container, #screen-inst2 .inst-declaration-section').forEach(el => {
        el.classList.remove('inst-size-sm', 'inst-size-md', 'inst-size-lg');
        el.classList.add(`inst-size-${valid}`);
    });
    setExamTextSize(valid);
}

function setInstDisplayLanguage(lang) {
    const target = lang === 'hi' ? 'hi' : 'en';
    const dict = instTranslations[target];
    if (!dict) return;

    ['inst1-view-lang', 'inst2-view-lang'].forEach(id => {
        const sel = document.getElementById(id);
        if (sel) sel.value = target;
    });

    document.querySelectorAll('#screen-inst1 [data-i18n], #screen-inst2 [data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (dict[key] !== undefined) el.innerText = dict[key];
    });
    document.querySelectorAll('#screen-inst1 [data-i18n-html], #screen-inst2 [data-i18n-html]').forEach(el => {
        const key = el.getAttribute('data-i18n-html');
        if (dict[key] !== undefined) el.innerHTML = dict[key];
    });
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
    { name: 'General Intelligence and Reasoning', total: 25 },
    { name: 'General Awareness', total: 25 },
    { name: 'Quantitative Aptitude', total: 25 },
    { name: 'English Comprehension', total: 25 }
];

const totalQ = 100;
let questions = [];
let currentSectionIndex = 0;
let currentQ = 0;
let sectionResults = [];
let sectionTimes = [];
let sectionPositions = [];
let totalTime = 60 * 60;
let initialTime = 60 * 60;
let sectionStartRemaining = initialTime;
let timerInterval = null;
let isPaused = false;

const questionBank = {
    // Section 0: General Intelligence and Reasoning
    0: [
        {
            textEn: "In a certain code language, 'LIGHT' is coded as 'MJHIU'. How will 'FLAME' be coded in that same language?",
            textHi: "एक निश्चित कूट भाषा में 'LIGHT' को 'MJHIU' लिखा जाता है। उसी भाषा में 'FLAME' को क्या लिखा जाएगा?",
            optionsEn: ["GMANE", "GMBND", "GMBNF", "HMCPE"],
            optionsHi: ["GMANE", "GMBND", "GMBNF", "HMCPE"],
            correct: 2,
            expEn: "Each letter is shifted forward by 1 (+1 in alphabet order): F->G, L->M, A->B, M->N, E->F. Therefore, 'FLAME' becomes 'GMBNF'.",
            expHi: "प्रत्येक अक्षर वर्णमाला में 1 स्थान आगे बढ़ता है (+1): F->G, L->M, A->B, M->N, E->F. अतः 'GMBNF' सही उत्तर है।"
        },
        {
            textEn: "Find the missing number in the following series: 3, 7, 15, 31, 63, ?",
            textHi: "निम्नलिखित श्रृंखला में लुप्त संख्या ज्ञात कीजिए: 3, 7, 15, 31, 63, ?",
            optionsEn: ["127", "125", "129", "131"],
            optionsHi: ["127", "125", "129", "131"],
            correct: 0,
            expEn: "The pattern is (Previous Number × 2) + 1: (3×2)+1=7, (7×2)+1=15, (15×2)+1=31, (31×2)+1=63, (63×2)+1 = 127.",
            expHi: "श्रृंखला का नियम (संख्या × 2) + 1 है: (63 × 2) + 1 = 127।"
        },
        {
            textEn: "Select the related word from the given alternatives: Book : Author :: Statue : ?",
            textHi: "दिए गए विकल्पों में से संबंधित शब्द का चयन कीजिए: पुस्तक : लेखक :: मूर्ति : ?",
            optionsEn: ["Painter", "Sculptor", "Mason", "Architect"],
            optionsHi: ["चित्रकार", "मूर्तिकार", "राजमिस्त्री", "वास्तुकार"],
            correct: 1,
            expEn: "Just as an Author writes/creates a Book, a Sculptor carves/creates a Statue.",
            expHi: "जिस प्रकार लेखक पुस्तक की रचना करता है, उसी प्रकार मूर्तिकार मूर्ति का निर्माण करता है।"
        },
        {
            textEn: "Statements: All roses are flowers. Some flowers are red. Conclusions: I. Some roses are red. II. All red things are flowers.",
            textHi: "कथन: सभी गुलाब फूल हैं। कुछ फूल लाल हैं। निष्कर्ष: I. कुछ गुलाब लाल हैं। II. सभी लाल चीजें फूल हैं।",
            optionsEn: ["Only conclusion I follows", "Only conclusion II follows", "Both follow", "Neither I nor II follows"],
            optionsHi: ["केवल निष्कर्ष I अनुसरण करता है", "केवल निष्कर्ष II अनुसरण करता है", "दोनों अनुसरण करते हैं", "न तो I और न ही II अनुसरण करता है"],
            correct: 3,
            expEn: "There is no direct relationship established between roses and red objects. Also not all red things are flowers. Hence neither follows.",
            expHi: "गुलाब और लाल के बीच कोई निश्चित संबंध नहीं है। अतः न तो I और न ही II अनुसरण करता है।"
        },
        {
            textEn: "Pointing to a man, a woman said, 'His mother is the only daughter of my mother.' How is the woman related to the man?",
            textHi: "एक पुरुष की ओर इशारा करते हुए एक महिला ने कहा, 'उसकी माँ मेरी माँ की इकलौती बेटी है।' वह महिला उस पुरुष से किस प्रकार संबंधित है?",
            optionsEn: ["Mother", "Sister", "Aunt", "Daughter"],
            optionsHi: ["माँ", "बहन", "मौसी/चाची", "बेटी"],
            correct: 0,
            expEn: "The only daughter of the woman's mother is the woman herself. Therefore, she is the man's Mother.",
            expHi: "महिला की माँ की इकलौती बेटी स्वयं वह महिला है। अतः वह उस पुरुष की माँ है।"
        }
    ],
    // Section 1: General Awareness
    1: [
        {
            textEn: "Which Article of the Constitution of India guarantees the 'Right to Equality before Law'?",
            textHi: "भारतीय संविधान का कौन सा अनुच्छेद 'विधि के समक्ष समानता' का अधिकार सुनिश्चित करता है?",
            optionsEn: ["Article 14", "Article 19", "Article 21", "Article 32"],
            optionsHi: ["अनुच्छेद 14", "अनुच्छेद 19", "अनुच्छेद 21", "अनुच्छेद 32"],
            correct: 0,
            expEn: "Article 14 of the Indian Constitution provides that the State shall not deny to any person equality before the law or equal protection of laws.",
            expHi: "भारतीय संविधान का अनुच्छेद 14 विधि के समक्ष समानता और विधियों के समान संरक्षण का अधिकार देता है।"
        },
        {
            textEn: "The famous Kaziranga National Park, known worldwide for the one-horned rhinoceros, is located in which Indian state?",
            textHi: "एक सींग वाले गैंडे के लिए विश्व प्रसिद्ध काजीरंगा राष्ट्रीय उद्यान किस भारतीय राज्य में स्थित है?",
            optionsEn: ["West Bengal", "Assam", "Odisha", "Madhya Pradesh"],
            optionsHi: ["पश्चिम बंगाल", "असम", "ओडिशा", "मध्य प्रदेश"],
            correct: 1,
            expEn: "Kaziranga National Park is a UNESCO World Heritage site situated in Assam, India.",
            expHi: "काजीरंगा राष्ट्रीय उद्यान भारत के असम राज्य में स्थित एक यूनेस्को विश्व धरोहर स्थल है।"
        },
        {
            textEn: "Which planet in our solar system is commonly referred to as the 'Red Planet'?",
            textHi: "हमारे सौरमंडल में किस ग्रह को सामान्यतः 'लाल ग्रह' कहा जाता है?",
            optionsEn: ["Venus", "Mercury", "Mars", "Jupiter"],
            optionsHi: ["शुक्र", "बुध", "मंगल", "बृहस्पति"],
            correct: 2,
            expEn: "Mars is known as the Red Planet because the iron oxide prevalent on its surface gives it a reddish appearance.",
            expHi: "मंगल ग्रह की सतह पर लौह ऑक्साइड (आयरन ऑक्साइड) की प्रचुरता के कारण यह लाल रंग का दिखाई देता है।"
        },
        {
            textEn: "Who among the following was the Chairman of the Drafting Committee of the Constituent Assembly?",
            textHi: "संविधान सभा की प्रारूप समिति (Drafting Committee) के अध्यक्ष निम्नलिखित में से कौन थे?",
            optionsEn: ["Dr. B. R. Ambedkar", "Dr. Rajendra Prasad", "Jawaharlal Nehru", "Sardar Vallabhbhai Patel"],
            optionsHi: ["डॉ. बी. आर. अम्बेडकर", "डॉ. राजेन्द्र प्रसाद", "जवाहरलाल नेहरू", "सरदार वल्लभभाई पटेल"],
            correct: 0,
            expEn: "Dr. Bhimrao Ramji Ambedkar was appointed Chairman of the Drafting Committee on August 29, 1947.",
            expHi: "डॉ. भीमराव अम्बेडकर 29 अगस्त 1947 को प्रारूप समिति के अध्यक्ष नियुक्त किए गए थे।"
        },
        {
            textEn: "Which enzyme present in human saliva helps in the digestion of starch?",
            textHi: "मानव लार में उपस्थित कौन सा एंजाइम स्टार्च के पाचन में सहायता करता है?",
            optionsEn: ["Pepsin", "Amylase (Ptyalin)", "Trypsin", "Lipase"],
            optionsHi: ["पेप्सिन", "एमाइलेज (टायलिन)", "ट्रिप्सिन", "लाइपेस"],
            correct: 1,
            expEn: "Salivary amylase (also called ptyalin) initiates carbohydrate digestion by breaking down starch into maltose.",
            expHi: "लार में पाया जाने वाला एंजाइम एमाइलेज (टायलिन) स्टार्च को माल्टोज शर्करा में तोड़ता है।"
        }
    ],
    // Section 2: Quantitative Aptitude
    2: [
        {
            textEn: "A shopkeeper marks an article at ₹800 and offers a discount of 15%. What is the selling price of the article?",
            textHi: "एक दुकानदार किसी वस्तु पर ₹800 अंकित करता है और 15% की छूट देता है। वस्तु का विक्रय मूल्य क्या है?",
            optionsEn: ["₹660", "₹680", "₹700", "₹720"],
            optionsHi: ["₹660", "₹680", "₹700", "₹720"],
            correct: 1,
            expEn: "Selling Price = Marked Price × (1 - Discount/100) = 800 × 0.85 = ₹680.",
            expHi: "विक्रय मूल्य = अंकित मूल्य × (1 - 15/100) = 800 × 0.85 = ₹680।"
        },
        {
            textEn: "The ratio of two numbers is 4 : 5. If their LCM is 180, what is the smaller number?",
            textHi: "दो संख्याओं का अनुपात 4 : 5 है। यदि उनका ल.स. (LCM) 180 है, तो छोटी संख्या क्या है?",
            optionsEn: ["36", "45", "30", "40"],
            optionsHi: ["36", "45", "30", "40"],
            correct: 0,
            expEn: "Let the numbers be 4x and 5x. LCM = 20x = 180 => x = 9. Smaller number = 4 × 9 = 36.",
            expHi: "माना संख्याएँ 4x और 5x हैं। LCM = 20x = 180 => x = 9। छोटी संख्या = 4 × 9 = 36।"
        },
        {
            textEn: "A train 150 meters long crosses a telegraph post in 9 seconds. What is the speed of the train in km/h?",
            textHi: "150 मीटर लंबी एक रेलगाड़ी एक खंभे को 9 सेकंड में पार करती है। रेलगाड़ी की गति किमी/घंटा में क्या है?",
            optionsEn: ["54 km/h", "60 km/h", "64 km/h", "72 km/h"],
            optionsHi: ["54 किमी/घंटा", "60 किमी/घंटा", "64 किमी/घंटा", "72 किमी/घंटा"],
            correct: 1,
            expEn: "Speed in m/s = 150 / 9 = 50/3 m/s. Speed in km/h = (50/3) × (18/5) = 60 km/h.",
            expHi: "गति m/s में = 150/9 m/s। किमी/घंटे में बदलने पर: (50/3) × (18/5) = 60 किमी/घंटा।"
        },
        {
            textEn: "What will be the compound interest on ₹12,000 for 2 years at 10% per annum compounded annually?",
            textHi: "₹12,000 पर 10% वार्षिक दर से 2 वर्ष का चक्रवृद्धि ब्याज कितना होगा?",
            optionsEn: ["₹2,400", "₹2,520", "₹2,640", "₹2,480"],
            optionsHi: ["₹2,400", "₹2,520", "₹2,640", "₹2,480"],
            correct: 1,
            expEn: "Amount = 12000 × (1.1)^2 = 12000 × 1.21 = ₹14,520. CI = 14520 - 12000 = ₹2,520.",
            expHi: "मिश्रधन = 12000 × (1.1)^2 = ₹14,520। चक्रवृद्धि ब्याज = 14,520 - 12,000 = ₹2,520।"
        },
        {
            textEn: "A and B can complete a work together in 12 days. If A alone can do it in 20 days, how many days will B alone take?",
            textHi: "A और B मिलकर एक काम को 12 दिनों में कर सकते हैं। यदि A अकेला इसे 20 दिनों में कर सकता है, तो B अकेला इसे कितने दिनों में पूरा करेगा?",
            optionsEn: ["24 days", "28 days", "30 days", "36 days"],
            optionsHi: ["24 दिन", "28 दिन", "30 दिन", "36 दिन"],
            correct: 2,
            expEn: "1/B = 1/12 - 1/20 = (5 - 3)/60 = 2/60 = 1/30. B will take 30 days.",
            expHi: "B का 1 दिन का काम = 1/12 - 1/20 = 2/60 = 1/30। अतः B अकेला 30 दिन लेगा।"
        }
    ],
    // Section 3: English Comprehension
    3: [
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
            timeTaken: 12
        },
        {
            textEn: "Select the most appropriate ANTONYM of the given word: 'TRANSPARENT'",
            textHi: "दिए गए शब्द का सबसे उपयुक्त विलोम शब्द चुनिए: 'TRANSPARENT'",
            optionsEn: ["Clear", "Lucid", "Opaque", "Vivid"],
            optionsHi: ["Clear", "Lucid", "Opaque", "Vivid"],
            correct: 2,
            expEn: "'Transparent' means allowing light to pass through so that objects behind can be distinctly seen. Its opposite is 'Opaque'.",
            expHi: "'Transparent' का अर्थ पारदर्शी होता है। इसका विपरीतार्थी शब्द 'Opaque' (अपारदर्शी) है।"
        },
        {
            textEn: "Select the correct meaning of the idiom: 'Spill the beans'",
            textHi: "दिए गए मुहावरे का सही अर्थ चुनिए: 'Spill the beans'",
            optionsEn: ["To drop food", "To reveal a secret", "To waste money", "To complete a task"],
            optionsHi: ["To drop food", "To reveal a secret", "To waste money", "To complete a task"],
            correct: 1,
            expEn: "The idiom 'Spill the beans' means to disclose a secret or reveal confidential information prematurely.",
            expHi: "'Spill the beans' का अर्थ रहस्य उजागर करना (to reveal a secret) होता है।"
        },
        {
            textEn: "Identify the segment containing a grammatical error: 'Each of the participants (A) / were given (B) / a certificate of appreciation. (C)'",
            textHi: "उस भाग की पहचान करें जिसमें व्याकरण संबंधी त्रुटि है: 'Each of the participants (A) / were given (B) / a certificate of appreciation. (C)'",
            optionsEn: ["Each of the participants", "were given", "a certificate of appreciation", "No error"],
            optionsHi: ["Each of the participants", "were given", "a certificate of appreciation", "No error"],
            correct: 1,
            expEn: "'Each' is a distributive pronoun that takes a singular verb. The correct phrase is 'was given' instead of 'were given'.",
            expHi: "'Each' एकवचन (singular) होता है, इसलिए यहाँ 'were given' के स्थान पर 'was given' होना चाहिए।"
        },
        {
            textEn: "Select the correctly spelt word from the options below:",
            textHi: "नीचे दिए गए विकल्पों में से सही वर्तनी वाले शब्द का चयन कीजिए:",
            optionsEn: ["Privilege", "Priviledge", "Previlege", "Preveledge"],
            optionsHi: ["Privilege", "Priviledge", "Previlege", "Preveledge"],
            correct: 0,
            expEn: "The correct spelling is 'Privilege' (P-R-I-V-I-L-E-G-E).",
            expHi: "सही वर्तनी 'Privilege' (विशेषाधिकार) है।"
        }
    ]
};

function buildQuestions() {
    questions = [];
    let qNumber = 0;
    sectionMeta.forEach((section, sectionIndex) => {
        const bank = questionBank[sectionIndex] || [];
        for (let i = 1; i <= section.total; i++) {
            qNumber++;
            const template = bank[(i - 1) % bank.length];
            const qVariant = Math.floor((i - 1) / bank.length) + 1;
            const prefixEn = qVariant > 1 ? `[Variant ${qVariant}] ` : '';
            const prefixHi = qVariant > 1 ? `[प्रकार ${qVariant}] ` : '';

            questions.push({
                id: qNumber,
                sectionIndex,
                sectionName: section.name,
                text: prefixEn + template.textEn,
                textHi: prefixHi + template.textHi,
                optionsEn: template.optionsEn,
                optionsHi: template.optionsHi,
                status: 'not-visited',
                selected: null,
                correct: template.correct,
                explanationEn: template.expEn,
                explanationHi: template.expHi,
                pctCorrect: template.pctCorrect || (35 + (i * 7) % 40) + ".10%",
                pctIncorrect: template.pctIncorrect || (15 + (i * 5) % 25) + ".78%",
                pctSkipped: template.pctSkipped || (20 + (i * 9) % 30) + ".12%",
                level: template.level || (i % 3 === 0 ? "Hard" : i % 2 === 0 ? "Moderate" : "Easy"),
                timeTaken: 0
            });
        }
    });
}
buildQuestions();

let pendingSectionIndex = null;
let pinnedInfoSectionIndex = null;

function hideSectionInfoPopover() {
    pinnedInfoSectionIndex = null;
    const popover = document.getElementById('section-info-popover');
    if (popover) {
        popover.hidden = true;
        delete popover.dataset.activeIndex;
    }
}

function showSectionInfoPopover(anchorEl, sectionIndex, pin = false) {
    const popover = document.getElementById('section-info-popover');
    const tabsBar = document.querySelector('.exam-section-tabs-bar');
    const sec = sectionMeta[sectionIndex];
    const tabAnchor = anchorEl?.closest('a[data-section-index]') || anchorEl;
    if (!popover || !tabsBar || !sec || !tabAnchor) return;

    const s = getSectionStatusCounts(sectionIndex);
    popover.innerHTML = `
        <div class="section-info-pop-title">${sec.name}</div>
        <div class="section-info-pop-list">
            <div class="section-info-pop-row"><span class="mini-shape answered">${s.ans}</span><span>Answered</span></div>
            <div class="section-info-pop-row"><span class="mini-shape not-answered">${s.notans}</span><span>Not Answered</span></div>
            <div class="section-info-pop-row"><span class="mini-shape marked">${s.mark}</span><span>Marked For Review</span></div>
            <div class="section-info-pop-row"><span class="mini-shape ans-marked">${s.ansmark}</span><span>Answered and Marked for Review</span></div>
            <div class="section-info-pop-row"><span class="mini-shape not-visited">${s.notvis}</span><span>Not Visited</span></div>
        </div>
    `;
    popover.hidden = false;
    popover.dataset.activeIndex = String(sectionIndex);
    if (pin) pinnedInfoSectionIndex = sectionIndex;

    const barRect = tabsBar.getBoundingClientRect();
    const tabRect = tabAnchor.getBoundingClientRect();
    const rawLeft = tabRect.left - barRect.left;
    const maxLeft = Math.max(8, barRect.width - popover.offsetWidth - 8);
    popover.style.left = `${Math.max(8, Math.min(rawLeft, maxLeft))}px`;
}

const sectionTabsEl = document.getElementById('section-tabs');
sectionTabsEl.addEventListener('click', event => {
    const infoBtn = event.target.closest('.section-info-btn[data-info-section]');
    if (infoBtn) {
        event.preventDefault();
        event.stopPropagation();
        const idx = Number(infoBtn.dataset.infoSection);
        if (pinnedInfoSectionIndex === idx) {
            hideSectionInfoPopover();
        } else {
            showSectionInfoPopover(infoBtn, idx, true);
        }
        return;
    }
    const tab = event.target.closest('a[data-section-index]');
    if (!tab) return;
    event.preventDefault();
    // Strict sequential flow: sections cannot be skipped ahead or revisited directly via tabs.
    const targetIndex = Number(tab.dataset.sectionIndex);
    if (targetIndex !== currentSectionIndex) {
        hideSectionInfoPopover();
    }
});

sectionTabsEl.addEventListener('keydown', event => {
    const infoBtn = event.target.closest('.section-info-btn[data-info-section]');
    if (!infoBtn) return;
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        const idx = Number(infoBtn.dataset.infoSection);
        if (pinnedInfoSectionIndex === idx) {
            hideSectionInfoPopover();
        } else {
            showSectionInfoPopover(infoBtn, idx, true);
        }
    }
});

sectionTabsEl.addEventListener('mouseover', event => {
    if (pinnedInfoSectionIndex !== null) return;
    const tab = event.target.closest('a[data-section-index]');
    if (!tab) {
        hideSectionInfoPopover();
        return;
    }
    showSectionInfoPopover(tab, Number(tab.dataset.sectionIndex), false);
});

sectionTabsEl.addEventListener('mouseleave', () => {
    if (pinnedInfoSectionIndex === null) {
        hideSectionInfoPopover();
    }
});

sectionTabsEl.addEventListener('scroll', () => {
    if (pinnedInfoSectionIndex === null) hideSectionInfoPopover();
});

document.addEventListener('click', event => {
    if (!event.target.closest('.exam-section-tabs-bar')) {
        hideSectionInfoPopover();
    }
});

document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    hideSectionInfoPopover();
    const chgModal = document.getElementById('modal-change-section');
    if (chgModal && chgModal.style.display === 'flex') {
        cancelChangeSection();
    }
    const sumModal = document.getElementById('modal-summary');
    if (sumModal && sumModal.style.display === 'flex') {
        closeModal('modal-summary');
    }
    const warnToast = document.getElementById('modal-scroll-warning');
    if (warnToast && !warnToast.hidden) {
        closeScrollWarningModal();
    }
});

const changeSectionModalEl = document.getElementById('modal-change-section');
if (changeSectionModalEl) {
    changeSectionModalEl.addEventListener('click', event => {
        if (event.target === changeSectionModalEl) {
            cancelChangeSection();
        }
    });
}

const summaryModalEl = document.getElementById('modal-summary');
if (summaryModalEl) {
    summaryModalEl.addEventListener('click', event => {
        if (event.target === summaryModalEl) {
            closeModal('modal-summary');
        }
    });
}

function getLanguageValue() { return examLanguageSelect ? examLanguageSelect.value : 'en'; }

function updateSectionHeader() {
    const section = sectionMeta[currentSectionIndex];
    const paletteHeading = document.querySelector('.palette-section-title');
    if (paletteHeading) paletteHeading.innerText = section.name;
    const tabs = document.getElementById('section-tabs');
    tabs.innerHTML = sectionMeta.map((item, index) => {
        const isCompleted = Boolean(sectionResults[index]);
        const isActive = index === currentSectionIndex;
        const state = isActive ? 'active' : isCompleted ? 'completed locked' : 'locked';
        const marker = isCompleted ? ' ✓' : '';
        return `<a class="section-tab ${state}" href="#section-${index + 1}" data-section-index="${index}" ${isActive ? 'aria-current="step"' : 'aria-disabled="true"'}><span>${item.name}${marker}</span><span class="section-info-btn" role="button" tabindex="0" data-info-section="${index}" aria-label="Section summary for ${item.name}">i</span></a>`;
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
    if (!sectionResults[currentSectionIndex] || sectionResults[sectionIndex]) return;
    sectionPositions[currentSectionIndex] = currentQ;
    saveActiveSectionTime();
    currentSectionIndex = sectionIndex;
    currentQ = sectionPositions[sectionIndex] || 0;
    const sectionQuestions = questions.filter(question => question.sectionIndex === currentSectionIndex);
    if (sectionQuestions[currentQ]?.status === 'not-visited') sectionQuestions[currentQ].status = 'not-answered';
    renderSectionQuestions();
    animateSectionChange();
}

function tickExamTimer() {
    if (isPaused) return;
    const examScreen = document.getElementById('screen-exam');
    if (examScreen && !examScreen.classList.contains('active')) return;
    totalTime--;
    const activeQ = questions.filter(q => q.sectionIndex === currentSectionIndex)[currentQ];
    if (activeQ) {
        activeQ.timeTaken = (activeQ.timeTaken || 0) + 1;
    }
    if (totalTime <= 0) {
        clearInterval(timerInterval);
        timerInterval = null;
        submitFinalSummary();
        return;
    }
    formatTimerDisplay();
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
        timerInterval = setInterval(tickExamTimer, 1000);
    }
}
pauseBtn.addEventListener('click', togglePause);

function resetExamPaletteState() {
    const layout = document.querySelector('#screen-exam .exam-layout');
    const btn = document.getElementById('exam-palette-toggle-btn');
    if (layout) layout.classList.remove('palette-collapsed');
    if (btn) {
        btn.innerHTML = '&#8250;';
        btn.title = 'Collapse Question Palette';
        btn.setAttribute('aria-expanded', 'true');
    }
}

function toggleExamPalette() {
    const layout = document.querySelector('#screen-exam .exam-layout');
    const btn = document.getElementById('exam-palette-toggle-btn');
    if (!layout || !btn) return;
    const collapsed = layout.classList.toggle('palette-collapsed');
    btn.innerHTML = collapsed ? '&#8249;' : '&#8250;';
    btn.title = collapsed ? 'Expand Question Palette' : 'Collapse Question Palette';
    btn.setAttribute('aria-expanded', String(!collapsed));
}

function startExam() {
    goToScreen('screen-exam');
    resetExamPaletteState();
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
    timerInterval = setInterval(tickExamTimer, 1000);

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
    document.getElementById('q-text').innerText = language === 'hi' ? q.textHi : q.text;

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

function showChangeSectionModal(targetIndex) {
    // Sections progress sequentially via Submit section; direct tab jumping is disabled.
    if (!Number.isInteger(targetIndex) || targetIndex < 0 || targetIndex >= sectionMeta.length || targetIndex === currentSectionIndex) return;
    if (!sectionResults[currentSectionIndex] || sectionResults[targetIndex]) return;
    const modal = document.getElementById('modal-change-section');
    if (!modal) {
        navigateToSection(targetIndex);
        return;
    }

    pendingSectionIndex = targetIndex;
    const section = sectionMeta[currentSectionIndex];
    const s = getSectionStatusCounts(currentSectionIndex);
    const attempted = s.ans + s.ansmark;
    const skipped = s.notans + s.mark;

    const nameEl = document.getElementById('chg-sec-name');
    const attemptedEl = document.getElementById('chg-sec-attempted');
    const skippedEl = document.getElementById('chg-sec-skipped');
    const notVisitedEl = document.getElementById('chg-sec-not-visited');
    const totalEl = document.getElementById('chg-sec-total');

    if (nameEl) nameEl.innerText = section.name;
    if (attemptedEl) attemptedEl.innerText = attempted;
    if (skippedEl) skippedEl.innerText = skipped;
    if (notVisitedEl) notVisitedEl.innerText = s.notvis;
    if (totalEl) totalEl.innerText = section.total;

    modal.style.display = 'flex';
}

function cancelChangeSection() {
    pendingSectionIndex = null;
    closeModal('modal-change-section');
}

function confirmChangeSection() {
    const targetIndex = pendingSectionIndex;
    pendingSectionIndex = null;
    closeModal('modal-change-section');
    if (Number.isInteger(targetIndex)) {
        navigateToSection(targetIndex);
    }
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
    const isLastSection = currentSectionIndex === sectionMeta.length - 1;
    const confirmText = document.getElementById('modal-confirm-text');
    if (confirmText) confirmText.innerText = isLastSection ? 'Do you want to submit this section and finish the exam?' : 'Do you want to submit this section?';
    const modSubmitBtn = document.querySelector('#modal-summary .btn-primary');
    if (modSubmitBtn) modSubmitBtn.innerText = isLastSection ? 'Submit Exam' : 'Submit section';
    document.getElementById('modal-summary').style.display = 'flex';
}

function showFinalSummaryModal() {
    const tbody = document.getElementById('final-summary-rows');
    tbody.innerHTML = '';
    if (!sectionResults[currentSectionIndex]) {
        saveActiveSectionTime();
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
    const el = document.getElementById(modalId);
    if (el) el.style.display = 'none';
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
        score: Number((correct * 2 - (attempted.length - correct) * 0.5).toFixed(2)),
        time: sectionTimes[sectionIndex] || 0
    };
}

function submitFinalSummary() {
    cancelChangeSection();
    hideSectionInfoPopover();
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

    cancelChangeSection();
    hideSectionInfoPopover();
    closeModal('modal-final-summary');
    closeModal('modal-summary');

    // Render complete scorecard and navigate
    renderScorecard();
    renderFinalScorecard();
    goToScreen('screen-final-scorecard');

    const scrollContainer = document.querySelector('.fsc-body');
    if (scrollContainer) scrollContainer.scrollTop = 0;
}

let currentReviewFilter = 'all'; // 'all', 'negative', 'correct', 'skipped'
let currentReviewSection = 'all'; // 'all', '0', '1', '2', '3'

/**
 * Computes overall exam score, accuracy, penalty ratio, percentile, and estimated rank.
 */
function computeExamScoreMetrics() {
    const totalAttempted = questions.filter(q => q.selected !== null).length;
    const correctCount = questions.filter(q => q.selected !== null && q.selected === q.correct).length;
    const incorrectCount = questions.filter(q => q.selected !== null && q.selected !== q.correct).length;
    const positiveMarks = correctCount * 2.0;
    const negativeDeduction = incorrectCount * 0.5;
    const netScore = Number((positiveMarks - negativeDeduction).toFixed(2));
    const accuracy = totalAttempted > 0 ? ((correctCount / totalAttempted) * 100).toFixed(1) : '0.0';
    const scorePercent = ((netScore / 200) * 100).toFixed(1);
    const lossRatio = positiveMarks > 0
        ? ((negativeDeduction / positiveMarks) * 100).toFixed(1)
        : (negativeDeduction > 0 ? '100.0' : '0.0');
    const percentileValue = totalAttempted > 0
        ? Math.min(99.9, Math.max(1.0, Number(((netScore / 200) * 88 + 10).toFixed(1))))
        : 0.0;
    const percentile = percentileValue.toFixed(1);
    const rank = totalAttempted > 0
        ? Math.max(1, Math.round(2500 * (1 - (percentileValue / 100))))
        : '--';

    return {
        totalAttempted,
        correctCount,
        incorrectCount,
        positiveMarks,
        negativeDeduction,
        netScore,
        accuracy,
        scorePercent,
        lossRatio,
        percentileValue,
        percentile,
        rank
    };
}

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
    const {
        totalAttempted,
        correctCount,
        incorrectCount,
        positiveMarks,
        negativeDeduction,
        netScore,
        accuracy,
        scorePercent,
        lossRatio,
        percentile,
        rank
    } = computeExamScoreMetrics();
    const skippedCount = totalQ - totalAttempted;

    // Unseen and Skipped calculation
    const unseenCount = questions.filter(q => q.status === 'not-visited').length;
    const calculatedSkipped = Math.max(0, totalQ - totalAttempted - unseenCount);

    // Utilized and Wasted Time calculations
    const utilizedSeconds = Math.round(elapsedSeconds * (totalAttempted > 0 ? (totalAttempted / totalQ) * 0.85 : 0));
    const wastedSeconds = Math.max(0, elapsedSeconds - utilizedSeconds);

    // Populate Key Metrics
    const netScoreElem = document.getElementById('sc-net-score');
    if (netScoreElem) netScoreElem.innerText = netScore.toFixed(2);

    const scorePercentElem = document.getElementById('sc-score-percent');
    if (scorePercentElem) scorePercentElem.innerText = `${scorePercent}% of maximum marks (200)`;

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
            '(Good Attempts: 20-25 Qs)',
            '(Good Attempts: 20-24 Qs)',
            '(Good Attempts: 21-24 Qs)',
            '(Good Attempts: 28-32 Qs)'
        ];
        const cutoffsMap = [12, 10, 6, 7];

        sectionMeta.forEach((sec, idx) => {
            const secQuestions = questions.filter(q => q.sectionIndex === idx);
            const attempted = secQuestions.filter(q => q.selected !== null);
            const correct = attempted.filter(q => q.selected === q.correct).length;
            const incorrect = attempted.length - correct;
            const unseen = secQuestions.filter(q => q.status === 'not-visited').length;
            const skipped = Math.max(0, secQuestions.length - attempted.length - unseen);
            const pos = correct * 2.0;
            const neg = incorrect * 0.5;
            const net = Number((pos - neg).toFixed(2));
            const acc = attempted.length > 0 ? Math.round((correct / attempted.length) * 100) : 0;
            const secTime = sectionTimes[idx] || 0;
            const secMax = secQuestions.length * 2;
            const attPct = Math.round((attempted.length / secQuestions.length) * 100);

            gTbody.innerHTML += `
                <tr>
                    <td>
                        <div>${idx + 1}. ${sec.name}</div>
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
                    <div>${netScore.toFixed(2)}/200</div>
                    <div class="cutoff-sub-note">cutoff : 65</div>
                </td>
                <td>${formatClockShort(elapsedSeconds)}</td>
            </tr>
        `;
    }

    // Negative Marking Spotlight Banner
    const bannerExplanation = document.getElementById('neg-banner-explanation');
    if (bannerExplanation) {
        bannerExplanation.innerHTML = `You attempted <strong>${incorrectCount} questions</strong> incorrectly, resulting in a direct penalty deduction of <strong style="color: #dc2626;">-${negativeDeduction.toFixed(2)} marks</strong> (-0.50 marks per wrong answer). Without negative marking penalties, your gross score would have been <strong style="color: #059669;">+${positiveMarks.toFixed(2)} / 200</strong>. Your overall accuracy is <strong>${accuracy}%</strong>.`;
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
            const pos = correct * 2.0;
            const neg = incorrect * 0.5;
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
                <td style="text-align: left; padding-left: 14px;">Total Summary (4 Sections)</td>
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

const FSC_GUIDE_ITEMS = {
    'guide-btn': {
        badge: 'HEADER • GUIDE MODE',
        title: 'Interactive Scorecard Guide',
        desc: 'Toggles hover-inspection mode across the Final Scorecard. When ON, hovering over any card, chart, button, or table pops up an explanation of what it measures.',
        tip: 'Click Guide again (or press Esc) anytime to turn Guide Mode off.'
    },
    'theme-switch': {
        badge: 'HEADER • APPEARANCE',
        title: 'Light & Dark Mode Switcher',
        desc: 'Switches the entire interface immediately between crisp daylight Light Mode and low-glare Charcoal Dark Mode. Your preference is saved automatically.',
        tip: 'Safe to toggle mid-review without losing any test data or simulator state.'
    },
    'print-btn': {
        badge: 'HEADER • EXPORT',
        title: 'Print / Save PDF Scorecard',
        desc: 'Opens the browser print view formatted cleanly for paper or PDF export—automatically hiding top controls, interactive sliders, and hover banners.',
        tip: 'Choose "Save as PDF" in the print dialog for a permanent mock report.'
    },
    'retake-btn': {
        badge: 'HEADER • RESET',
        title: 'Re-take Test',
        desc: 'Clears all selected answers, marked flags, question timers, and section locks, then returns you to Page 1 Instructions for a fresh attempt.',
        tip: 'Use View Solutions or View Analysis before resetting if you still want to review this attempt.'
    },
    'candidate-profile': {
        badge: 'OVERVIEW • #01',
        title: 'Candidate Profile & Exam Summary',
        desc: 'Displays candidate details, exam date, total active time taken, the qualifying cutoff (65.00 / 200), and your overall question attempt distribution.',
        tip: 'Keep an eye on total time used vs the 60-minute limit to spot pacing issues.'
    },
    'attempt-breakdown': {
        badge: 'OVERVIEW • #02',
        title: 'Question Attempt Breakdown Bar',
        desc: 'Proportional stacked bar splitting all 100 questions into Correct (green), Incorrect (red), Skipped (amber), and Unseen (grey).',
        tip: 'A large grey Unseen segment usually means you got stuck too long on an earlier section.'
    },
    'spotlight-card': {
        badge: 'OVERVIEW • #03',
        title: 'Overall Scorecard Spotlight',
        desc: 'Shows your percentage score ring, Net Score out of 200, live cutoff badge (Below Cutoff / Qualified / Elite), cutoff progress bar, and exact marks needed.',
        tip: 'Border and badge colors adapt automatically once your score crosses 65.00.'
    },
    'kpi-net': {
        badge: 'KPI • #04',
        title: 'Final Net Score',
        desc: 'Your official evaluated score out of 200: Total Positive Marks (+2.00 each) minus Total Negative Penalty (-0.50 each).',
        tip: 'Target at least 65.00 / 200 (32.5%) to clear the baseline qualifying cutoff.'
    },
    'kpi-pos': {
        badge: 'KPI • #05',
        title: 'Positive Marks Earned',
        desc: 'Gross marks gained solely from your correctly answered questions at +2.00 marks per question, before subtracting negative penalties.',
        tip: 'Compare Positive Marks vs Final Net Score to see how much accuracy cost you.'
    },
    'kpi-neg': {
        badge: 'KPI • #06',
        title: 'Negative Marking Penalty',
        desc: 'Total marks lost due to wrong answers at -0.50 per incorrect attempt (25% negative marking per wrong MCQ). Unattempted questions lose 0 marks.',
        tip: 'Blind guessing only breaks even above 20% odds—skip doubtful questions cleanly.'
    },
    'kpi-acc': {
        badge: 'KPI • #07',
        title: 'Accuracy Rate',
        desc: 'Percentage of your attempted questions that were correct: Correct / Total Attempted. Reflects precision rather than raw attempt count.',
        tip: 'Aim for 80%+ accuracy so positive marks aren\'t eroded by -0.50 deductions.'
    },
    'kpi-pct': {
        badge: 'KPI • #08',
        title: 'Estimated Percentile & Rank',
        desc: 'Simulated standing out of 2,500 candidates calibrated from your net score relative to typical SSC Selection Post cutoff and topper benchmarks.',
        tip: 'Test small score gains in the Recovery Simulator below to see how fast rank climbs.'
    },
    'cta-panel': {
        badge: 'ACTIONS • #09',
        title: 'Insights & Solutions Hub',
        desc: 'Your launchpad after viewing your score: fix specific wrong/skipped questions in one click, open deep analytics, or inspect full step-by-step solutions.',
        tip: 'Start with Fix Mistakes first—reviewing errors gives the quickest gain on your next mock.'
    },
    'cta-wrong': {
        badge: 'QUICK TRIAGE',
        title: 'Fix Mistakes Shortcut',
        desc: 'Opens the Solutions screen pre-filtered to ONLY the questions you got wrong (-0.50 each), so you can fix conceptual traps and silly mistakes fast.',
        tip: 'Check whether your mistakes were calculation slips or concept gaps.'
    },
    'cta-skipped': {
        badge: 'QUICK TRIAGE',
        title: 'Practice Skipped Shortcut',
        desc: 'Opens Solutions pre-filtered to every skipped or unseen question so you can solve unattempted problems without time pressure.',
        tip: 'Many skipped Qs are Easy—spotting those builds confidence and attempt speed.'
    },
    'cta-weakest': {
        badge: 'QUICK TRIAGE',
        title: 'Focus Weakest Section',
        desc: 'Detects which of the 4 sections yielded your lowest marks and jumps straight into its Solutions view.',
        tip: 'Pairs well with View Analysis -> Know Your Weakness for topic-level drills.'
    },
    'btn-analysis': {
        badge: 'DEEP DIVE',
        title: 'View Detailed Analysis',
        desc: 'Opens a 13-tab diagnostic dashboard covering Topic Weaknesses, Solving Speed Tracker, Time-Wasting Traps, Missed Easy Qs, Difficulty Levels, and Flashcards.',
        tip: 'Use this right after reviewing wrong answers to pinpoint slow or weak chapters.'
    },
    'btn-solutions': {
        badge: 'REVIEW',
        title: 'View Step-by-Step Solutions',
        desc: 'Opens full bilingual question-by-question explanations with correct/wrong option highlights, per-question time spent, and interactive Re-Attempt mode.',
        tip: 'Toggle Re-Attempt inside Solutions to re-solve tricky questions before seeing the key.'
    },
    'benchmark-card': {
        badge: 'BENCHMARK • #10',
        title: 'Score vs Cutoff & Topper Benchmark',
        desc: 'Compares your Net Score side-by-side against Qualifying Cutoff (65.00 / 32.5%) and Est. Topper Score (156.00 / 78.0%), plus Earned vs Penalty totals.',
        tip: 'Treat the Cutoff bar as Stage 1 and close half the remaining gap to Topper next.'
    },
    'time-card': {
        badge: 'PACE • #11',
        title: 'Time Efficiency & Solving Pace',
        desc: 'Splits active seconds across Productive (correct), Lost on Wrong, and Browsing/Skipped Qs, alongside your average pace per attempt vs the 36s/Q target.',
        tip: 'If Lost + Browsing exceeds Productive time, tighten your 30-second skip rule.'
    },
    'sim-card': {
        badge: 'SIMULATOR • #12',
        title: 'Interactive Score & Rank Simulator',
        desc: 'Interactive "What-If" planner showing how avoiding wrong guesses (+0.50 saved each) and solving a few extra easy questions (+2.00 each) lift your score and rank.',
        tip: 'Try the "0 Mistakes" preset first to see your penalty-free potential score.'
    },
    'sim-presets': {
        badge: 'SIMULATOR • PRESETS',
        title: 'One-Click Recovery Scenarios',
        desc: 'Instantly sets both sliders to test concrete goals: Actual Score, 0 Mistakes (removes all negative penalty), Clear Cutoff (65+), or Top Target (+20 Qs).',
        tip: 'Click Clear Cutoff to see the exact mix of fewer wrong guesses + extra solves needed.'
    },
    'sim-sliders': {
        badge: 'SIMULATOR • CONTROLS',
        title: 'Mistake Avoidance & Extra Solves Sliders',
        desc: 'Drag "Mistakes Avoided" (+0.50 per skipped wrong guess) and "Extra Correct Qs" (+2.00 per easy unseen Q solved) to preview custom improvement plans.',
        tip: 'Every 4 wrong guesses avoided recovers +2.00 marks—the same as 1 full correct answer.'
    },
    'sim-projection': {
        badge: 'SIMULATOR • OUTPUT',
        title: 'Projected Score, Percentile & Rank',
        desc: 'Real-time projection showing your simulated Score / 200, delta gain badge, estimated Percentile, Rank out of 2,500, and whether you clear Cutoff (65).',
        tip: 'Card accent turns emerald once your projected scenario clears the qualifying cutoff.'
    },
    'neg-impact': {
        badge: 'PENALTY AUDIT • #13',
        title: 'Negative Marking Impact Analysis',
        desc: 'Measures Gross Score Retained %, Score Deduction Ratio, and Net Final Score after subtracting -0.50 penalties across every incorrect attempt.',
        tip: 'Keep Gross Score Retained above 90% and Deduction Ratio below 10%.'
    },
    'neg-btn': {
        badge: 'PENALTY AUDIT • ACTION',
        title: 'Review Negative Questions',
        desc: 'Opens a focused diagnostic list of every question that cost you -0.50 marks, showing your wrong pick, the right answer, and exact solution notes.',
        tip: 'Reviewing negative-marked questions is the highest-ROI step after every mock.'
    },
    'sec-table': {
        badge: 'BREAKDOWN • #14',
        title: 'Sectional Summary & Marks Breakdown',
        desc: 'Unified 4-section table showing Attempted, Correct (+2), Incorrect (-0.5), Skipped, Unseen, Positive Marks, Negative Deducted, Net Score, Accuracy, and Time.',
        tip: 'Click any Section Name row (or "Solutions ->") to inspect that section directly.'
    }
};

let isScorecardGuideActive = false;
let activeFscGuideTarget = null;

function clearFscGuideHighlight() {
    if (activeFscGuideTarget) {
        activeFscGuideTarget.classList.remove('fsc-guide-hovered');
        activeFscGuideTarget = null;
    }
}

function hideScorecardFeatureGuide() {
    clearFscGuideHighlight();
    const popover = document.getElementById('fsc-guide-popover');
    if (popover) {
        popover.hidden = true;
        popover.setAttribute('aria-hidden', 'true');
        delete popover.dataset.guideKey;
    }
}

function positionScorecardGuidePopover(popover, targetEl, pointerX, pointerY) {
    const rect = targetEl.getBoundingClientRect();
    const popRect = popover.getBoundingClientRect();
    const popW = popRect.width || 330;
    const popH = popRect.height || 156;
    const gap = 12;
    const topBar = document.querySelector('#screen-final-scorecard .fsc-top-bar');
    const inTopBar = Boolean(targetEl.closest('.fsc-top-bar'));
    const minTop = inTopBar ? 12 : Math.max(12, (topBar ? topBar.getBoundingClientRect().bottom : 58) + 8);

    let left;
    if (rect.width > 560 && typeof pointerX === 'number') {
        const clampedX = Math.max(rect.left + 12, Math.min(rect.right - 12, pointerX));
        left = clampedX - popW / 2;
    } else {
        left = rect.left + rect.width / 2 - popW / 2;
    }
    left = Math.max(12, Math.min(window.innerWidth - popW - 12, left));

    let top = rect.top - popH - gap;
    let placeBelow = false;
    if (inTopBar || top < minTop) {
        const belowTop = rect.bottom + gap;
        if (belowTop + popH <= window.innerHeight - 12) {
            top = belowTop;
            placeBelow = true;
        } else if (typeof pointerY === 'number') {
            top = pointerY - popH - 16;
            if (top < minTop) {
                top = Math.min(window.innerHeight - popH - 12, pointerY + 18);
                placeBelow = true;
            }
        } else {
            top = Math.max(minTop, window.innerHeight - popH - 12);
        }
    }
    top = Math.max(12, Math.min(window.innerHeight - popH - 12, top));

    popover.style.left = `${Math.round(left)}px`;
    popover.style.top = `${Math.round(top)}px`;
    popover.dataset.placement = placeBelow ? 'bottom' : 'top';
}

function showScorecardFeatureGuide(targetEl, pointerX, pointerY) {
    if (!isScorecardGuideActive || !targetEl) {
        hideScorecardFeatureGuide();
        return;
    }
    const key = targetEl.dataset ? targetEl.dataset.fscGuide : '';
    const info = FSC_GUIDE_ITEMS[key];
    const popover = document.getElementById('fsc-guide-popover');
    if (!info || !popover) {
        hideScorecardFeatureGuide();
        return;
    }

    if (activeFscGuideTarget && activeFscGuideTarget !== targetEl) {
        activeFscGuideTarget.classList.remove('fsc-guide-hovered');
    }
    activeFscGuideTarget = targetEl;
    activeFscGuideTarget.classList.add('fsc-guide-hovered');

    const badgeEl = document.getElementById('fsc-guide-pop-badge');
    const titleEl = document.getElementById('fsc-guide-pop-title');
    const descEl = document.getElementById('fsc-guide-pop-desc');
    const tipEl = document.getElementById('fsc-guide-pop-tip');

    if (badgeEl) badgeEl.textContent = info.badge;
    if (titleEl) titleEl.textContent = info.title;
    if (descEl) descEl.textContent = info.desc;
    if (tipEl) tipEl.textContent = `Tip: ${info.tip}`;

    popover.dataset.guideKey = key;
    popover.hidden = false;
    popover.setAttribute('aria-hidden', 'false');
    positionScorecardGuidePopover(popover, targetEl, pointerX, pointerY);
}

function toggleScorecardGuide(forceState) {
    const screen = document.getElementById('screen-final-scorecard');
    const btn = document.getElementById('fsc-guide-btn');
    const pill = document.getElementById('fsc-guide-state-pill');
    const banner = document.getElementById('fsc-guide-banner');
    const nextState = typeof forceState === 'boolean' ? forceState : !isScorecardGuideActive;

    isScorecardGuideActive = nextState;
    if (screen) screen.classList.toggle('fsc-guide-active', nextState);
    if (btn) {
        btn.classList.toggle('active', nextState);
        btn.setAttribute('aria-pressed', String(nextState));
    }
    if (pill) pill.textContent = nextState ? 'ON' : 'OFF';
    if (banner) banner.hidden = !nextState;

    if (!nextState) {
        hideScorecardFeatureGuide();
    }
    return nextState;
}

(function initScorecardGuideListeners() {
    const fscScreen = document.getElementById('screen-final-scorecard');
    if (!fscScreen) return;

    fscScreen.addEventListener('mouseover', event => {
        if (!isScorecardGuideActive) return;
        const target = event.target.closest('[data-fsc-guide]');
        if (!target) {
            hideScorecardFeatureGuide();
            return;
        }
        if (target === activeFscGuideTarget && !document.getElementById('fsc-guide-popover')?.hidden) {
            return;
        }
        showScorecardFeatureGuide(target, event.clientX, event.clientY);
    });

    fscScreen.addEventListener('mouseleave', () => {
        if (isScorecardGuideActive) hideScorecardFeatureGuide();
    });

    fscScreen.addEventListener('focusin', event => {
        if (!isScorecardGuideActive) return;
        const target = event.target.closest('[data-fsc-guide]');
        if (target) showScorecardFeatureGuide(target);
    });

    fscScreen.addEventListener('focusout', event => {
        if (!isScorecardGuideActive) return;
        if (!event.relatedTarget || !fscScreen.contains(event.relatedTarget)) {
            hideScorecardFeatureGuide();
        }
    });

    const fscBody = fscScreen.querySelector('.fsc-body');
    if (fscBody) {
        fscBody.addEventListener('scroll', () => {
            if (isScorecardGuideActive) hideScorecardFeatureGuide();
        }, { passive: true });
    }

    fscScreen.addEventListener('click', event => {
        if (!isScorecardGuideActive) return;
        const isTouchEnv = window.matchMedia && window.matchMedia('(hover: none)').matches;
        if (!isTouchEnv || event.target.closest('button, a, input, select, label, .fsc-sec-link')) return;
        const target = event.target.closest('[data-fsc-guide]');
        if (!target) {
            hideScorecardFeatureGuide();
            return;
        }
        if (target === activeFscGuideTarget && !document.getElementById('fsc-guide-popover')?.hidden) {
            hideScorecardFeatureGuide();
            return;
        }
        showScorecardFeatureGuide(target, event.clientX, event.clientY);
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && isScorecardGuideActive && fscScreen.classList.contains('active')) {
            toggleScorecardGuide(false);
        }
    });
})();

function openNegativeQuestionsTab() {
    // Build a comprehensive, interactive diagnostic review page for all negative-marked questions
    const incorrectQs = questions.filter(q => q.selected !== null && q.selected !== q.correct);
    const optLetters = ['A','B','C','D','E'];
    const totalNeg = (incorrectQs.length * 0.5).toFixed(2);
    const totalAttempted = questions.filter(q => q.selected !== null).length;
    const correctCount = questions.filter(q => q.selected !== null && q.selected === q.correct).length;
    const grossScore = (correctCount * 2.0).toFixed(2);
    const netScore = (correctCount * 2.0 - incorrectQs.length * 0.5).toFixed(2);
    const totalTimeWastedSec = incorrectQs.reduce((sum, q) => sum + (q.timeTaken || 0), 0);
    const easyCount = incorrectQs.filter(q => q.level === 'Easy').length;
    const moderateCount = incorrectQs.filter(q => q.level === 'Moderate').length;
    const hardCount = incorrectQs.filter(q => q.level === 'Hard').length;
    const uniqueSecs = [...new Set(incorrectQs.map(q => q.sectionName))];

    // Build Question Cards HTML
    const cardsHtml = incorrectQs.map((q, idx) => {
        const userChoice = q.selected !== null ? optLetters[q.selected] : '-';
        const correctChoice = optLetters[q.correct];
        const timeSpent = q.timeTaken || 0;
        const benchmarkTime = Math.max(8, Math.round(timeSpent * 0.7));

        const opts = (q.optionsEn || []).map((opt, i) => {
            const isCorrect = i === q.correct;
            const isUserPick = i === q.selected;
            let rowCls = 'opt-row';
            let badgeHtml = '';
            let pctStat = (18 + ((i * 17) % 35)) + '%';

            if (isCorrect) {
                rowCls += ' is-correct';
                pctStat = q.pctCorrect || '42%';
                badgeHtml = `<span class="opt-badge badge-cor">✔ Correct Answer (${pctStat} of candidates)</span>`;
            } else if (isUserPick) {
                rowCls += ' is-wrong';
                pctStat = q.pctIncorrect || '38%';
                badgeHtml = `<span class="opt-badge badge-inc">✖ Your Choice — Trap Option (${pctStat} fell into trap)</span>`;
            } else {
                badgeHtml = `<span class="opt-badge badge-neutral">${pctStat}</span>`;
            }

            return `
                <div class="${rowCls}" data-opt-idx="${i}">
                    <span class="opt-letter">${optLetters[i]}.</span>
                    <span class="opt-text">${opt}</span>
                    ${badgeHtml}
                </div>
            `;
        }).join('');

        const explanation = q.explanationEn || 'Standard syllabus rule applies.';
        const diffBadgeCls = q.level === 'Easy' ? 'diff-easy' : (q.level === 'Hard' ? 'diff-hard' : 'diff-mod');

        return `
            <div class="neg-q-card" id="neg-card-${q.id}" data-qid="${q.id}" data-section="${q.sectionName}" data-difficulty="${q.level}">
                <div class="neg-card-top">
                    <div class="neg-card-top-left">
                        <span class="neg-penalty-chip">❌ Penalty: -0.50 Marks</span>
                        <span class="neg-sec-chip">${q.sectionName}</span>
                        <span class="diff-chip ${diffBadgeCls}">${q.level}</span>
                    </div>
                    <div class="neg-card-top-right">
                        <span class="time-spent-chip">⏱ Your Time: <strong>${timeSpent}s</strong> (Bench: ${benchmarkTime}s)</span>
                        <span class="q-num-chip">Q${q.id} of ${totalQ}</span>
                    </div>
                </div>

                <div class="neg-q-statement">${q.text}</div>

                <div class="neg-options-container">
                    ${opts}
                </div>

                <!-- Interactive Mistake Tagger -->
                <div class="mistake-tagger-box">
                    <span class="tagger-title">🎯 Why did you miss this? (Self-Diagnosis):</span>
                    <div class="tagger-buttons" data-qid="${q.id}">
                        <button class="tag-btn" onclick="toggleMistakeTag(${q.id}, 'Silly Mistake', this)">⚠️ Silly Mistake</button>
                        <button class="tag-btn" onclick="toggleMistakeTag(${q.id}, 'Trap Option', this)">🪤 Caught in Trap</button>
                        <button class="tag-btn" onclick="toggleMistakeTag(${q.id}, 'Time Pressure', this)">⏳ Time Pressure</button>
                        <button class="tag-btn" onclick="toggleMistakeTag(${q.id}, 'Misread Question', this)">📖 Misread Question</button>
                        <button class="tag-btn" onclick="toggleMistakeTag(${q.id}, 'Calculation Error', this)">🔢 Calculation Error</button>
                        <button class="tag-btn" onclick="toggleMistakeTag(${q.id}, 'Concept Gap', this)">💡 Concept Gap</button>
                    </div>
                </div>

                <!-- Explanation & Strategic Pro-Tip -->
                <div class="solution-expandable">
                    <div class="sol-header-bar">
                        <span class="sol-title">💡 Detailed Solution &amp; Exam Strategy</span>
                        <span class="sol-answer-tag">Correct Answer: <strong>Option ${correctChoice}</strong></span>
                    </div>
                    <div class="sol-explanation-text">${explanation}</div>
                    <div class="sol-pro-tip">
                        <strong>📌 Topper's Elimination Rule:</strong> Whenever you feel tempted by Option ${userChoice}, cross-verify the extreme wording or verify the inverse condition. Eliminating distractors saves -0.50 every single time!
                    </div>
                </div>
            </div>
        `;
    }).join('');

    // Generate Palette HTML
    const paletteHtml = incorrectQs.map(q => `
        <button class="palette-chip ${q.level === 'Easy' ? 'pal-easy' : (q.level === 'Hard' ? 'pal-hard' : 'pal-mod')}" 
                onclick="scrollToCard(${q.id})" title="Q${q.id} (${q.sectionName} - ${q.level})">
            Q${q.id}
        </button>
    `).join('');

    // Section Filters HTML
    const sectionFiltersHtml = uniqueSecs.map(secName => {
        const count = incorrectQs.filter(q => q.sectionName === secName).length;
        return `<button class="filter-chip" onclick="filterBySection('${secName}', this)">${secName} (${count})</button>`;
    }).join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Negative Marking In-Depth Diagnostic — SSC Mock Test 1</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Poppins:wght@600;700;800&display=swap" rel="stylesheet">
<style>
  * { margin:0; padding:0; box-sizing:border-box; font-family:'Inter',sans-serif; }
  body { background:#f1f5f9; color:#1e293b; padding:24px 28px 60px; line-height:1.5; }
  
  /* Top Main Banner */
  .page-header {
    background: linear-gradient(135deg, #b91c1c 0%, #dc2626 50%, #ea580c 100%);
    color: #ffffff;
    border-radius: 14px;
    padding: 22px 30px;
    margin-bottom: 22px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    box-shadow: 0 4px 16px rgba(220, 38, 38, 0.25);
    flex-wrap: wrap;
    gap: 16px;
  }
  .page-header h1 { font-size: 22px; font-weight: 800; display:flex; align-items:center; gap:10px; }
  .page-header p { font-size: 13.5px; opacity: 0.9; margin-top: 5px; }
  .header-actions { display: flex; gap: 10px; align-items: center; }
  .btn-hdr {
    background: #ffffff;
    color: #b91c1c;
    border: none;
    border-radius: 8px;
    padding: 9px 18px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    transition: 0.15s;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .btn-hdr:hover { background: #fee2e2; }
  .btn-hdr-alt {
    background: rgba(255, 255, 255, 0.2);
    color: #ffffff;
    border: 1px solid rgba(255, 255, 255, 0.4);
  }
  .btn-hdr-alt:hover { background: rgba(255, 255, 255, 0.35); }

  /* KPI Grid */
  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
    gap: 14px;
    margin-bottom: 22px;
  }
  .kpi-card {
    background: #ffffff;
    border-radius: 12px;
    padding: 16px 18px;
    box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    border-top: 3.5px solid #cbd5e1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .kpi-card.kpi-red { border-top-color: #ef4444; }
  .kpi-card.kpi-orange { border-top-color: #f97316; }
  .kpi-card.kpi-green { border-top-color: #10b981; }
  .kpi-card.kpi-purple { border-top-color: #8b5cf6; }
  .kpi-card.kpi-blue { border-top-color: #0284c7; }
  
  .kpi-lbl { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
  .kpi-val { font-size: 26px; font-weight: 800; margin: 4px 0; color: #0f172a; }
  .kpi-sub { font-size: 11.5px; color: #94a3b8; }

  /* Quick Jump Palette Bar */
  .palette-bar {
    background: #ffffff;
    border-radius: 12px;
    padding: 16px 20px;
    margin-bottom: 20px;
    box-shadow: 0 1px 4px rgba(0,0,0,0.06);
  }
  .palette-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    font-size: 13px;
    font-weight: 700;
    color: #334155;
  }
  .palette-chips-wrap {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .palette-chip {
    padding: 6px 12px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 700;
    border: none;
    cursor: pointer;
    background: #fee2e2;
    color: #991b1b;
    transition: transform 0.12s, box-shadow 0.12s;
  }
  .palette-chip:hover {
    transform: scale(1.1);
    box-shadow: 0 2px 6px rgba(239, 68, 68, 0.35);
  }
  .palette-chip.pal-easy { border-left: 3px solid #10b981; }
  .palette-chip.pal-mod { border-left: 3px solid #f59e0b; }
  .palette-chip.pal-hard { border-left: 3px solid #ef4444; }

  /* Filter & Search Bar */
  .filter-bar {
    background: #ffffff;
    border-radius: 12px;
    padding: 14px 20px;
    margin-bottom: 24px;
    box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
  }
  .filter-group { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .filter-chip {
    padding: 6px 14px;
    border: 1.5px solid #e2e8f0;
    border-radius: 20px;
    background: #f8fafc;
    font-size: 12px;
    font-weight: 600;
    color: #475569;
    cursor: pointer;
    transition: 0.15s;
  }
  .filter-chip.active { background: #dc2626; color: #fff; border-color: #dc2626; }
  .filter-chip:hover:not(.active) { background: #fee2e2; color: #991b1b; }
  .search-input {
    padding: 7px 14px;
    border: 1.5px solid #cbd5e1;
    border-radius: 8px;
    font-size: 12.5px;
    outline: none;
    min-width: 220px;
  }
  .search-input:focus { border-color: #dc2626; }

  /* Question Cards */
  .neg-q-card {
    background: #ffffff;
    border-radius: 12px;
    padding: 24px 28px;
    margin-bottom: 22px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.06);
    border-left: 5px solid #dc2626;
    transition: transform 0.2s, box-shadow 0.2s;
  }
  .neg-q-card.highlight-focus {
    box-shadow: 0 0 0 3px #dc2626, 0 6px 20px rgba(220, 38, 38, 0.25);
    transform: translateY(-2px);
  }
  .neg-card-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 14px;
    flex-wrap: wrap;
    gap: 10px;
  }
  .neg-card-top-left { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .neg-card-top-right { display: flex; align-items: center; gap: 10px; }
  
  .neg-penalty-chip { background: #fee2e2; color: #991b1b; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 800; }
  .neg-sec-chip { background: #f1f5f9; color: #334155; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; }
  .diff-chip { padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
  .diff-easy { background: #d1fae5; color: #065f46; }
  .diff-mod { background: #fef3c7; color: #92400e; }
  .diff-hard { background: #fee2e2; color: #991b1b; }
  
  .time-spent-chip { font-size: 12px; color: #64748b; background: #f8fafc; padding: 4px 10px; border-radius: 6px; border: 1px solid #e2e8f0; }
  .q-num-chip { font-size: 13px; font-weight: 800; color: #94a3b8; }

  .neg-q-statement {
    font-size: 15.5px;
    font-weight: 600;
    color: #0f172a;
    line-height: 1.65;
    margin-bottom: 18px;
  }

  /* Options list */
  .neg-options-container { display: flex; flex-direction: column; gap: 9px; margin-bottom: 18px; }
  .opt-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 16px;
    border-radius: 8px;
    border: 1.5px solid #e2e8f0;
    background: #ffffff;
    font-size: 14px;
    color: #334155;
    transition: 0.15s;
  }
  .opt-letter { font-weight: 800; min-width: 22px; color: #64748b; }
  .opt-text { flex: 1; }
  .opt-row.is-wrong {
    background: #fff5f5;
    border-color: #fca5a5;
    color: #991b1b;
  }
  .opt-row.is-correct {
    background: #f0fdf4;
    border-color: #86efac;
    color: #166534;
  }
  .opt-badge {
    font-size: 11.5px;
    font-weight: 700;
    padding: 3px 9px;
    border-radius: 12px;
    white-space: nowrap;
  }
  .badge-cor { background: #dcfce7; color: #166534; }
  .badge-inc { background: #fee2e2; color: #991b1b; }
  .badge-neutral { font-size: 11px; color: #94a3b8; }

  /* Self-Diagnosis Tagger */
  .mistake-tagger-box {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 12px 16px;
    margin-bottom: 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .tagger-title { font-size: 12px; font-weight: 700; color: #475569; }
  .tagger-buttons { display: flex; gap: 8px; flex-wrap: wrap; }
  .tag-btn {
    padding: 5px 11px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #ffffff;
    font-size: 11.5px;
    font-weight: 600;
    color: #475569;
    cursor: pointer;
    transition: 0.12s;
  }
  .tag-btn:hover { background: #f1f5f9; border-color: #94a3b8; }
  .tag-btn.tag-selected {
    background: #dc2626;
    color: #ffffff;
    border-color: #dc2626;
  }

  /* Solution Box */
  .solution-expandable {
    background: #fafafa;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 16px 20px;
  }
  .sol-header-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 8px;
  }
  .sol-title { font-size: 13.5px; font-weight: 800; color: #0f172a; }
  .sol-answer-tag { font-size: 12.5px; color: #166534; font-weight: 700; }
  .sol-explanation-text { font-size: 13.5px; color: #334155; line-height: 1.65; margin-bottom: 12px; }
  .sol-pro-tip {
    background: #eff6ff;
    border-left: 4px solid #3b82f6;
    padding: 10px 14px;
    border-radius: 0 6px 6px 0;
    font-size: 12.5px;
    color: #1e40af;
  }

  /* Re-attempt / Blind Practice Mode */
  body.reattempt-mode .opt-row.is-wrong { background: #ffffff !important; border-color: #e2e8f0 !important; color: #334155 !important; }
  body.reattempt-mode .opt-row.is-correct { background: #ffffff !important; border-color: #e2e8f0 !important; color: #334155 !important; }
  body.reattempt-mode .opt-badge { display: none !important; }
  body.reattempt-mode .solution-expandable { display: none; }
  body.reattempt-mode .mistake-tagger-box { display: none; }

  @media print {
    body { padding: 10px; background: #fff; }
    .page-header { background: #b91c1c !important; color: #fff !important; }
    .palette-bar, .filter-bar, .header-actions, .mistake-tagger-box { display: none !important; }
    .neg-q-card { box-shadow: none !important; border: 1px solid #ccc !important; page-break-inside: avoid; }
  }
</style>
</head>
<body>

<div class="page-header">
  <div>
    <h1>🔍 Negative Marking In-Depth Diagnostic &amp; Error Review</h1>
    <p>SSC Selection Post Phase 14 Mock Test - 1 &nbsp;•&nbsp; Candidate: <strong>KrishChoure</strong> &nbsp;•&nbsp; Penalty: <strong>-0.50 Marks / Incorrect Question</strong></p>
  </div>
  <div class="header-actions">
    <button class="btn-hdr btn-hdr-alt" onclick="toggleBlindReattempt()">🎯 Blind Re-attempt Mode</button>
    <button class="btn-hdr" onclick="window.print()">🖨️ Print / Save PDF</button>
  </div>
</div>

<!-- KPI Summary Cards -->
<div class="kpi-grid">
  <div class="kpi-card kpi-red">
    <span class="kpi-lbl">Wrong Answers</span>
    <div class="kpi-val" style="color:#dc2626">${incorrectQs.length}</div>
    <span class="kpi-sub">Total incorrect choices made</span>
  </div>
  <div class="kpi-card kpi-red">
    <span class="kpi-lbl">Total Penalty Deducted</span>
    <div class="kpi-val" style="color:#b91c1c">-${totalNeg}</div>
    <span class="kpi-sub">Direct marks lost from score</span>
  </div>
  <div class="kpi-card kpi-green">
    <span class="kpi-lbl">Recoverable Score</span>
    <div class="kpi-val" style="color:#059669">+${grossScore}</div>
    <span class="kpi-sub">Your score if left unattempted</span>
  </div>
  <div class="kpi-card kpi-orange">
    <span class="kpi-lbl">Time Lost in Errors</span>
    <div class="kpi-val" style="color:#ea580c">${Math.floor(totalTimeWastedSec/60)}m ${totalTimeWastedSec%60}s</div>
    <span class="kpi-sub">Time spent on wrong questions</span>
  </div>
  <div class="kpi-card kpi-purple">
    <span class="kpi-lbl">Critical Easy Losses</span>
    <div class="kpi-val" style="color:#7c3aed">${easyCount}</div>
    <span class="kpi-sub">Easy questions missed (Priority fix)</span>
  </div>
  <div class="kpi-card kpi-blue">
    <span class="kpi-lbl">Sections Impacted</span>
    <div class="kpi-val" style="color:#0284c7">${uniqueSecs.length} / 4</div>
    <span class="kpi-sub">Sections with negative marks</span>
  </div>
</div>

<!-- Quick Jump Palette Bar -->
<div class="palette-bar">
  <div class="palette-header">
    <span>📍 Quick Jump Palette (${incorrectQs.length} Negative Questions):</span>
    <span style="font-size:11.5px;color:#64748b;">🟢 Easy &nbsp; 🟡 Moderate &nbsp; 🔴 Hard</span>
  </div>
  <div class="palette-chips-wrap">
    ${paletteHtml || '<span>No questions</span>'}
  </div>
</div>

<!-- Filter & Search Toolbar -->
<div class="filter-bar">
  <div class="filter-group">
    <span style="font-size:12px;font-weight:700;color:#64748b;">Section:</span>
    <button class="filter-chip active" onclick="filterBySection('all', this)">All Sections (${incorrectQs.length})</button>
    ${sectionFiltersHtml}
  </div>
  <div class="filter-group">
    <span style="font-size:12px;font-weight:700;color:#64748b;">Difficulty:</span>
    <button class="filter-chip active" onclick="filterByDiff('all', this)">All</button>
    <button class="filter-chip" onclick="filterByDiff('Easy', this)">Easy (${easyCount})</button>
    <button class="filter-chip" onclick="filterByDiff('Moderate', this)">Moderate (${moderateCount})</button>
    <button class="filter-chip" onclick="filterByDiff('Hard', this)">Hard (${hardCount})</button>
  </div>
  <div class="filter-group">
    <input type="text" class="search-input" id="search-box" placeholder="🔍 Search question or keyword..." oninput="handleSearch(this.value)">
  </div>
</div>

<!-- Question Cards Container -->
<div id="cards-container">
  ${cardsHtml || '<div style="text-align:center;padding:50px;color:#64748b;font-size:16px;">🎉 Congratulations! You have zero negative marks in this mock test!</div>'}
</div>

<script>
  let currentSectionFilter = 'all';
  let currentDiffFilter = 'all';
  let currentSearchQuery = '';

  function scrollToCard(qid) {
    const card = document.getElementById('neg-card-' + qid);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('highlight-focus');
      setTimeout(() => card.classList.remove('highlight-focus'), 1600);
    }
  }

  function filterBySection(secName, btn) {
    currentSectionFilter = secName;
    document.querySelectorAll('.filter-bar .filter-group:first-child .filter-chip').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    applyFilters();
  }

  function filterByDiff(diff, btn) {
    currentDiffFilter = diff;
    document.querySelectorAll('.filter-bar .filter-group:nth-child(2) .filter-chip').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    applyFilters();
  }

  function handleSearch(query) {
    currentSearchQuery = query.toLowerCase().trim();
    applyFilters();
  }

  function applyFilters() {
    const cards = document.querySelectorAll('.neg-q-card');
    cards.forEach(card => {
      const cardSec = card.getAttribute('data-section');
      const cardDiff = card.getAttribute('data-difficulty');
      const cardText = card.innerText.toLowerCase();

      const matchesSec = currentSectionFilter === 'all' || cardSec === currentSectionFilter;
      const matchesDiff = currentDiffFilter === 'all' || cardDiff === currentDiffFilter;
      const matchesSearch = !currentSearchQuery || cardText.includes(currentSearchQuery);

      if (matchesSec && matchesDiff && matchesSearch) {
        card.style.display = 'block';
      } else {
        card.style.display = 'none';
      }
    });
  }

  function toggleMistakeTag(qid, tagName, btn) {
    btn.classList.toggle('tag-selected');
  }

  function toggleBlindReattempt() {
    document.body.classList.toggle('reattempt-mode');
    const isReattempt = document.body.classList.contains('reattempt-mode');
    alert(isReattempt ? '🎯 Blind Re-attempt Mode ON: Answers & Explanations are hidden. Try solving the questions again!' : 'Answers & Explanations revealed.');
  }
</script>

</body>
</html>`;

    const newTab = window.open('', '_blank');
    if (newTab) {
        newTab.document.write(html);
        newTab.document.close();
    }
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
    resetExamPaletteState();
    cancelChangeSection();
    hideSectionInfoPopover();
    if (typeof toggleScorecardGuide === 'function') {
        toggleScorecardGuide(false);
    }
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

    const {
        totalAttempted,
        correctCount,
        incorrectCount,
        positiveMarks,
        negativeDeduction,
        netScore,
        accuracy,
        scorePercent,
        lossRatio,
        percentile,
        rank
    } = computeExamScoreMetrics();
    const unseenCount = questions.filter(q => q.status === 'not-visited').length;
    const calculatedSkipped = Math.max(0, totalQ - totalAttempted - unseenCount);

    const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
    const setW = (id, pct) => { const el = document.getElementById(id); if (el) el.style.width = `${Math.max(0, Math.min(100, pct)).toFixed(2)}%`; };

    setT('fsc-net-score', netScore.toFixed(2));
    setT('fsc-score-of-total', `${scorePercent}% of maximum marks (200)`);
    setT('fsc-pos-marks', `+${positiveMarks.toFixed(2)}`);
    setT('fsc-pos-from', `From ${correctCount} correct answer${correctCount !== 1 ? 's' : ''}`);
    setT('fsc-neg-marks', `-${negativeDeduction.toFixed(2)}`);
    setT('fsc-neg-from', `Penalty from ${incorrectCount} incorrect answer${incorrectCount !== 1 ? 's' : ''}`);
    setT('fsc-accuracy', `${accuracy}%`);
    setT('fsc-acc-sub', `${totalAttempted} attempted of ${totalQ} Qs`);
    setT('fsc-percentile', `${percentile}%`);
    setT('fsc-rank', rank);
    setT('fsc-gross-score', `+${positiveMarks.toFixed(2)}`);
    setT('fsc-total-neg', `-${negativeDeduction.toFixed(2)}`);
    setT('fsc-net-final', netScore.toFixed(2));
    setT('fsc-deduction-ratio', `${lossRatio}%`);
    setT('fsc-neg-q-count', incorrectCount);
    setT('fsc-neg-q-word', incorrectCount === 1 ? 'Question' : 'Questions');

    // Hero Spotlight: dynamic theme, radial score ring, net score, and % progress
    const overallCutoff = 65;
    const pctVal = Number(scorePercent);
    const cutoffCleared = netScore >= overallCutoff;
    let spotTier = 'low';
    let ringGrad = ['#fb923c', '#f43f5e'];
    let verdictText = 'Low Score \u2022 Below Cutoff';
    let badgeMode = 'below';

    if (pctVal < 0) {
        spotTier = 'danger';
        ringGrad = ['#fda4af', '#f43f5e'];
        verdictText = 'Negative Score (< 0%)';
        badgeMode = 'danger';
    } else if (pctVal < 20) {
        spotTier = 'low';
        ringGrad = ['#fb923c', '#f43f5e'];
        verdictText = 'Needs Work \u2022 Below Cutoff';
        badgeMode = 'below';
    } else if (!cutoffCleared) {
        spotTier = 'close';
        ringGrad = ['#fde047', '#f59e0b'];
        verdictText = 'Close to Cutoff (65)';
        badgeMode = 'close';
    } else if (pctVal < 70) {
        spotTier = 'cleared';
        ringGrad = ['#34d399', '#38bdf8'];
        verdictText = '\u2713 Cutoff Cleared';
        badgeMode = 'cleared';
    } else {
        spotTier = 'elite';
        ringGrad = ['#fde047', '#34d399'];
        verdictText = `\u2605 Excellent (${scorePercent}%)`;
        badgeMode = 'elite';
    }

    const spotCard = document.getElementById('fsc-spotlight-card');
    if (spotCard) {
        spotCard.className = `fsc-spotlight-card fsc-spot-tier-${spotTier}`;
    }
    const stop1 = document.getElementById('fsc-ring-stop1');
    const stop2 = document.getElementById('fsc-ring-stop2');
    if (stop1) stop1.setAttribute('stop-color', ringGrad[0]);
    if (stop2) stop2.setAttribute('stop-color', ringGrad[1]);

    setT('fsc-hero-score', netScore.toFixed(2));
    setT('fsc-hero-pct', `${scorePercent}%`);
    const ringEl = document.getElementById('fsc-ring-circle');
    if (ringEl) {
        const circumference = 2 * Math.PI * 48; // ~301.59
        const ringPct = pctVal < 0
            ? Math.min(25, Math.max(4, Math.abs(pctVal)))
            : Math.max(0, Math.min(100, pctVal));
        ringEl.style.strokeDasharray = `${circumference.toFixed(2)}`;
        ringEl.style.strokeDashoffset = `${(circumference * (1 - ringPct / 100)).toFixed(2)}`;
    }
    const cutoffBadge = document.getElementById('fsc-cutoff-status');
    if (cutoffBadge) {
        cutoffBadge.className = `fsc-cutoff-badge ${badgeMode}`;
        cutoffBadge.innerText = verdictText;
    }

    const diffVal = Math.abs(netScore - overallCutoff).toFixed(2);
    const qsNeeded = Math.max(0, Math.ceil((overallCutoff - netScore) / 2));
    setT('fsc-cutoff-diff', cutoffCleared
        ? `+${diffVal} marks above the qualifying cutoff (${overallCutoff})`
        : `Need +${diffVal} more marks (~${qsNeeded} correct Q${qsNeeded !== 1 ? 's' : ''}) to qualify`
    );

    const barEl = document.getElementById('fsc-cutoff-bar');
    if (pctVal < 0) {
        setT('fsc-cutoff-left-lbl', 'Score Percentage (Cutoff: 32.5%)');
        setT('fsc-cutoff-right-lbl', `${scorePercent}%`);
        if (barEl) {
            barEl.style.width = `${Math.min(100, Math.max(6, Math.abs(pctVal))).toFixed(1)}%`;
        }
    } else if (cutoffCleared) {
        setT('fsc-cutoff-left-lbl', 'Overall Score Percentage (of 200)');
        setT('fsc-cutoff-right-lbl', `${scorePercent}%`);
        if (barEl) barEl.style.width = `${Math.max(2, Math.min(100, pctVal)).toFixed(1)}%`;
    } else {
        setT('fsc-cutoff-left-lbl', 'Score Percentage (Cutoff: 32.5%)');
        setT('fsc-cutoff-right-lbl', `${scorePercent}%`);
        if (barEl) barEl.style.width = pctVal > 0 ? `${Math.max(2, Math.min(100, pctVal)).toFixed(1)}%` : '0%';
    }

    if (cutoffCleared) {
        setT('fsc-spot-gap-lbl', 'Above Cutoff');
        setT('fsc-spot-gap-val', `+${diffVal}`);
        setT('fsc-spot-extra-lbl', 'Attempted');
        setT('fsc-spot-extra-val', `${totalAttempted} / ${totalQ}`);
    } else {
        setT('fsc-spot-gap-lbl', 'Marks Needed');
        setT('fsc-spot-gap-val', `+${diffVal}`);
        setT('fsc-spot-extra-lbl', 'Est. Target');
        setT('fsc-spot-extra-val', `~${qsNeeded} Correct Qs`);
    }

    // Question Attempt Distribution bar & legend
    setT('fsc-dist-summary', `${totalAttempted} Attempted \u2022 ${calculatedSkipped} Skipped \u2022 ${unseenCount} Unseen`);
    setT('fsc-dist-correct', correctCount);
    setT('fsc-dist-incorrect', incorrectCount);
    setT('fsc-dist-skipped', calculatedSkipped);
    setT('fsc-dist-unseen', unseenCount);
    setW('fsc-bar-correct', totalQ > 0 ? (correctCount / totalQ) * 100 : 0);
    setW('fsc-bar-incorrect', totalQ > 0 ? (incorrectCount / totalQ) * 100 : 0);
    setW('fsc-bar-skipped', totalQ > 0 ? (calculatedSkipped / totalQ) * 100 : 0);
    setW('fsc-bar-unseen', totalQ > 0 ? (unseenCount / totalQ) * 100 : 0);

    // Negative Marking Retention vs Loss bar
    const hasOnlyPenalty = positiveMarks === 0 && negativeDeduction > 0;
    const lossPctVal = positiveMarks > 0
        ? Math.min(100, Math.max(0, (negativeDeduction / positiveMarks) * 100))
        : (hasOnlyPenalty ? 100 : 0);
    const retainPctVal = positiveMarks > 0
        ? Math.max(0, 100 - lossPctVal)
        : (hasOnlyPenalty ? 0 : 100);
    const retainPill = document.getElementById('fsc-neg-retain-pill');
    if (retainPill) {
        retainPill.className = `fsc-neg-retain-pill ${hasOnlyPenalty ? 'is-loss' : ''}`;
        retainPill.innerText = positiveMarks > 0
            ? `${retainPctVal.toFixed(1)}% Gross Score Retained`
            : (hasOnlyPenalty ? `100.0% Penalty Loss (-${negativeDeduction.toFixed(2)} pts)` : 'No Negative Penalty Applied');
    }
    setW('fsc-neg-retain-bar', retainPctVal);
    setW('fsc-neg-loss-bar', lossPctVal);

    const negDesc = document.getElementById('fsc-neg-desc');
    if (negDesc) {
        negDesc.innerHTML = `You attempted <strong>${incorrectCount} question${incorrectCount !== 1 ? 's' : ''}</strong> incorrectly, resulting in a direct penalty deduction of <strong style="color:#e11d48">-${negativeDeduction.toFixed(2)} marks</strong> (-0.50 marks per wrong answer). Without negative marking penalties, your gross score would have been <strong style="color:#059669">+${positiveMarks.toFixed(2)} / 200</strong>. Your overall accuracy is <strong>${accuracy}%</strong>.`;
    }

    // Unified Sectional Summary & Marks Breakdown table
    const fscTbody = document.getElementById('fsc-section-tbody');
    const fscTfoot = document.getElementById('fsc-section-tfoot');
    if (fscTbody && fscTfoot) {
        fscTbody.innerHTML = '';
        const goodAttempts = ['(Good Attempts: 20-25 Qs)', '(Good Attempts: 20-24 Qs)', '(Good Attempts: 21-24 Qs)', '(Good Attempts: 28-32 Qs)'];
        const cutoffs = [12, 10, 6, 7];
        const totals = { total: 0, attempted: 0, correct: 0, incorrect: 0, skipped: 0, unseen: 0, pos: 0, neg: 0, net: 0 };

        sectionMeta.forEach((sec, idx) => {
            const sq = questions.filter(q => q.sectionIndex === idx);
            const att = sq.filter(q => q.selected !== null);
            const cor = att.filter(q => q.selected === q.correct).length;
            const inc = att.length - cor;
            const unseen = sq.filter(q => q.status === 'not-visited').length;
            const skp = Math.max(0, sq.length - att.length - unseen);
            const pos = cor * 2.0;
            const neg = inc * 0.5;
            const net = Number((pos - neg).toFixed(2));
            const acc = att.length > 0 ? ((cor / att.length) * 100).toFixed(1) : '0.0';
            const accBarPct = att.length > 0 ? Math.round((cor / att.length) * 100) : 0;
            const attBarPct = sq.length > 0 ? Math.round((att.length / sq.length) * 100) : 0;
            const secTime = sectionTimes[idx] || 0;
            const secMax = sq.length * 2;
            const secPassed = net >= cutoffs[idx];

            totals.total += sq.length;
            totals.attempted += att.length;
            totals.correct += cor;
            totals.incorrect += inc;
            totals.skipped += skp;
            totals.unseen += unseen;
            totals.pos += pos;
            totals.neg += neg;
            totals.net += net;

            fscTbody.innerHTML += `
                <tr>
                    <td class="fsc-td-name">
                        <button type="button" class="fsc-sec-link-btn" onclick="openSolutionsAtSection(${idx})">${idx + 1}. ${sec.name}</button>
                        <div class="fsc-good-att">${goodAttempts[idx]} &bull; <span class="fsc-sec-open-txt">Solutions &rarr;</span></div>
                    </td>
                    <td>
                        <div><strong>${att.length}/${sq.length}</strong></div>
                        <div class="fsc-mini-track"><div class="fsc-mini-bar fsc-mini-att" style="width:${attBarPct}%"></div></div>
                    </td>
                    <td class="td-cor">${cor}</td>
                    <td class="td-inc">${inc}</td>
                    <td>${skp}</td>
                    <td>${unseen}</td>
                    <td class="td-cor">+${pos.toFixed(2)}</td>
                    <td class="td-neg-ded">-${neg.toFixed(2)}</td>
                    <td class="td-net-sc">
                        <div>${net.toFixed(2)}<span class="fsc-net-den">/${secMax}</span></div>
                        <div class="fsc-cutoff-note ${secPassed ? 'passed' : ''}">cutoff : ${cutoffs[idx]}</div>
                    </td>
                    <td>
                        <div><strong>${acc}%</strong></div>
                        <div class="fsc-mini-track"><div class="fsc-mini-bar fsc-mini-acc" style="width:${accBarPct}%"></div></div>
                    </td>
                    <td class="fsc-td-time">${formatClockShort(secTime)}</td>
                </tr>`;
        });

        const elSec = Math.max(0, initialTime - totalTime);
        const ovAcc = totals.attempted > 0 ? ((totals.correct / totals.attempted) * 100).toFixed(1) : '0.0';
        const ovAccBar = totals.attempted > 0 ? Math.round((totals.correct / totals.attempted) * 100) : 0;
        const ovAttBar = totals.total > 0 ? Math.round((totals.attempted / totals.total) * 100) : 0;
        const ovPassed = totals.net >= overallCutoff;
        fscTfoot.innerHTML = `
            <tr class="fsc-total-row">
                <td class="fsc-td-name"><strong>Overall (${sectionMeta.length} Sections)</strong></td>
                <td>
                    <div><strong>${totals.attempted}/${totals.total}</strong></div>
                    <div class="fsc-mini-track"><div class="fsc-mini-bar fsc-mini-att" style="width:${ovAttBar}%"></div></div>
                </td>
                <td class="td-cor">${totals.correct}</td>
                <td class="td-inc">${totals.incorrect}</td>
                <td>${totals.skipped}</td>
                <td>${totals.unseen}</td>
                <td class="td-cor">+${totals.pos.toFixed(2)}</td>
                <td class="td-neg-ded">-${totals.neg.toFixed(2)}</td>
                <td class="td-net-sc">
                    <div>${totals.net.toFixed(2)}<span class="fsc-net-den">/${totals.total * 2}</span></div>
                    <div class="fsc-cutoff-note ${ovPassed ? 'passed' : ''}">cutoff : ${overallCutoff}</div>
                </td>
                <td>
                    <div><strong>${ovAcc}%</strong></div>
                    <div class="fsc-mini-track"><div class="fsc-mini-bar fsc-mini-acc" style="width:${ovAccBar}%"></div></div>
                </td>
                <td class="fsc-td-time">${formatClockShort(elSec)}</td>
            </tr>`;
        renderFscAnalyticsInsights({
            totalAttempted,
            correctCount,
            incorrectCount,
            positiveMarks,
            negativeDeduction,
            netScore,
            accuracy
        }, unseenCount, calculatedSkipped, elSec);
    }
}

let fscSimBase = { netScore: 0, incorrect: 0, remaining: 0, actualRank: 2500 };

function renderFscAnalyticsInsights(metrics, unseenCount, calculatedSkipped, elSec) {
    const { totalAttempted, correctCount, incorrectCount, positiveMarks, negativeDeduction, netScore } = metrics;
    const remaining = unseenCount + calculatedSkipped;
    const actualRankVal = totalAttempted > 0
        ? Math.max(1, Math.round(2500 * (1 - (Math.min(99.9, Math.max(1.0, Number(((netScore / 200) * 88 + 10).toFixed(1)))) / 100))))
        : 2500;
    fscSimBase = { netScore, incorrect: incorrectCount, remaining, actualRank: actualRankVal };

    const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };

    // Quick triage chips in CTA banner
    setT('fsc-qp-wrong', incorrectCount);
    setT('fsc-qp-skipped', calculatedSkipped);

    const cutoffs = [12, 10, 6, 7];
    const secStats = sectionMeta.map((sec, idx) => {
        const sq = questions.filter(q => q.sectionIndex === idx);
        const att = sq.filter(q => q.selected !== null);
        const cor = att.filter(q => q.selected === q.correct).length;
        const inc = att.length - cor;
        const net = Number((cor * 2 - inc * 0.5).toFixed(2));
        const secMax = sq.length * 2;
        const cleared = net >= cutoffs[idx];
        const cutoffGap = Number((cutoffs[idx] - net).toFixed(2));
        return { sec, idx, net, secMax, cleared, cutoffGap };
    });

    const prioritySec = [...secStats].sort((a, b) => {
        if (a.cleared !== b.cleared) return a.cleared ? 1 : -1;
        if (!a.cleared && b.cutoffGap !== a.cutoffGap) return b.cutoffGap - a.cutoffGap;
        return a.net - b.net;
    })[0];
    const weakestIdx = prioritySec ? prioritySec.idx : 0;
    const shortNames = ['Reasoning', 'Gen. Awareness', 'Quant. Aptitude', 'English'];
    const weakBtn = document.getElementById('fsc-jump-weakest');
    if (weakBtn && prioritySec) {
        const shortName = shortNames[weakestIdx] || prioritySec.sec.name;
        weakBtn.innerText = `Focus Priority: ${shortName} (${prioritySec.net.toFixed(1)}/${prioritySec.secMax}) \u2192`;
        weakBtn.setAttribute('onclick', `openSolutionsAtSection(${weakestIdx})`);
    }

    // 1. Score vs Cutoff & Topper Benchmark
    const cutoffTarget = 65;
    const topperTarget = 156;
    const tierPillEl = document.getElementById('fsc-bench-tier-pill');
    let benchTierTxt = 'Below Cutoff';
    let benchTierCls = 'fsc-badge-rose';
    if (netScore >= topperTarget) {
        benchTierTxt = 'Topper Zone';
        benchTierCls = 'fsc-badge-gold';
    } else if (netScore >= 110) {
        benchTierTxt = 'Selection Zone';
        benchTierCls = 'fsc-badge-emerald';
    } else if (netScore >= cutoffTarget) {
        benchTierTxt = 'Cutoff Cleared';
        benchTierCls = 'fsc-badge-blue';
    } else if (netScore < 0) {
        benchTierTxt = 'Negative Score';
        benchTierCls = 'fsc-badge-rose';
    }
    if (tierPillEl) {
        tierPillEl.className = `fsc-insight-badge ${benchTierCls}`;
        tierPillEl.innerText = benchTierTxt;
    }

    const benchBarsEl = document.getElementById('fsc-bench-bars');
    if (benchBarsEl) {
        const yourPct = Math.max(0, Math.min(100, (netScore / 200) * 100));
        const cutPct = (cutoffTarget / 200) * 100;
        const topPct = (topperTarget / 200) * 100;
        const yourBarCls = netScore >= cutoffTarget ? 'fsc-bfill-green' : (netScore < 0 ? 'fsc-bfill-red' : 'fsc-bfill-blue');
        const yourBarStyle = netScore > 0 ? `width: ${Math.max(2, yourPct).toFixed(1)}%` : 'width: 0%';

        benchBarsEl.innerHTML = `
            <div class="fsc-bench-row">
                <div class="fsc-bench-row-top">
                    <span>Your Net Score</span>
                    <strong class="${netScore < 0 ? 'fsc-red-val' : ''}">${netScore.toFixed(2)} / 200 (${((netScore / 200) * 100).toFixed(1)}%)</strong>
                </div>
                <div class="fsc-bench-track">
                    <div class="fsc-bench-fill ${yourBarCls}" style="${yourBarStyle}"></div>
                </div>
            </div>
            <div class="fsc-bench-row">
                <div class="fsc-bench-row-top">
                    <span>Qualifying Cutoff</span>
                    <strong>${cutoffTarget.toFixed(2)} / 200 (${cutPct.toFixed(1)}%)</strong>
                </div>
                <div class="fsc-bench-track">
                    <div class="fsc-bench-fill fsc-bfill-amber" style="width: ${cutPct.toFixed(1)}%"></div>
                </div>
            </div>
            <div class="fsc-bench-row">
                <div class="fsc-bench-row-top">
                    <span>Est. Topper Score</span>
                    <strong>${topperTarget.toFixed(2)} / 200 (${topPct.toFixed(1)}%)</strong>
                </div>
                <div class="fsc-bench-track">
                    <div class="fsc-bench-fill fsc-bfill-indigo" style="width: ${topPct.toFixed(1)}%"></div>
                </div>
            </div>`;
    }
    setT('fsc-bench-earned', `+${positiveMarks.toFixed(2)} (${correctCount} Q${correctCount !== 1 ? 's' : ''})`);
    setT('fsc-bench-lost', `-${negativeDeduction.toFixed(2)} (${incorrectCount} Q${incorrectCount !== 1 ? 's' : ''})`);

    // 2. Time Efficiency & Solving Pace (reconciles 100% with elapsedSec)
    const correctSec = questions.filter(q => q.selected !== null && q.selected === q.correct).reduce((s, q) => s + (q.timeTaken || 0), 0);
    const wrongSec = questions.filter(q => q.selected !== null && q.selected !== q.correct).reduce((s, q) => s + (q.timeTaken || 0), 0);
    const otherSec = Math.max(0, elSec - correctSec - wrongSec);
    const unusedSec = Math.max(0, initialTime - elSec);

    const avgPace = totalAttempted > 0 ? Math.round((correctSec + wrongSec) / totalAttempted) : 0;
    const paceBadge = document.getElementById('fsc-pace-badge');
    if (paceBadge) {
        if (totalAttempted === 0) {
            paceBadge.className = 'fsc-insight-badge fsc-badge-blue';
            paceBadge.innerText = 'Target: 36s / Q';
        } else if (correctCount === 0 || (avgPace < 12 && incorrectCount > correctCount)) {
            paceBadge.className = 'fsc-insight-badge fsc-badge-rose';
            paceBadge.innerText = `Pace: ${avgPace}s / Q (Rushed)`;
        } else if (avgPace <= 36) {
            paceBadge.className = 'fsc-insight-badge fsc-badge-emerald';
            paceBadge.innerText = `Pace: ${avgPace}s / Q (Fast)`;
        } else if (avgPace <= 50) {
            paceBadge.className = 'fsc-insight-badge fsc-badge-gold';
            paceBadge.innerText = `Pace: ${avgPace}s / Q (Steady)`;
        } else {
            paceBadge.className = 'fsc-insight-badge fsc-badge-rose';
            paceBadge.innerText = `Pace: ${avgPace}s / Q (Slow)`;
        }
    }

    setT('fsc-time-used-lbl', `Time Used: ${formatClockShort(elSec)}`);
    setT('fsc-time-unused-lbl', `Unused: ${formatClockShort(unusedSec)}`);
    const barBase = elSec > 0 ? elSec : 1;
    const tCorBar = document.getElementById('fsc-tbar-cor');
    const tIncBar = document.getElementById('fsc-tbar-inc');
    const tSkpBar = document.getElementById('fsc-tbar-skp');
    if (tCorBar) tCorBar.style.width = `${((correctSec / barBase) * 100).toFixed(1)}%`;
    if (tIncBar) tIncBar.style.width = `${((wrongSec / barBase) * 100).toFixed(1)}%`;
    if (tSkpBar) tSkpBar.style.width = `${((otherSec / barBase) * 100).toFixed(1)}%`;

    const timeRowsEl = document.getElementById('fsc-time-rows');
    if (timeRowsEl) {
        const pctOfUsed = secVal => elSec > 0 ? Math.round((secVal / elSec) * 100) : 0;
        timeRowsEl.innerHTML = `
            <div class="fsc-time-row">
                <span class="fsc-tdot fsc-tdot-cor"></span>
                <span class="fsc-tlabel">Productive Time (${correctCount} Correct)</span>
                <span class="fsc-tval"><strong>${formatClockShort(correctSec)}</strong> <small>(${pctOfUsed(correctSec)}%)</small></span>
                <span class="fsc-toutcome green">+${positiveMarks.toFixed(2)} pts</span>
            </div>
            <div class="fsc-time-row">
                <span class="fsc-tdot fsc-tdot-inc"></span>
                <span class="fsc-tlabel">Lost on Wrong (${incorrectCount} Mistakes)</span>
                <span class="fsc-tval"><strong>${formatClockShort(wrongSec)}</strong> <small>(${pctOfUsed(wrongSec)}%)</small></span>
                <span class="fsc-toutcome rose">-${negativeDeduction.toFixed(2)} pts</span>
            </div>
            <div class="fsc-time-row">
                <span class="fsc-tdot fsc-tdot-skp"></span>
                <span class="fsc-tlabel">Browsing / Skipped Qs</span>
                <span class="fsc-tval"><strong>${formatClockShort(otherSec)}</strong> <small>(${pctOfUsed(otherSec)}%)</small></span>
                <span class="fsc-toutcome muted">0.00 pts</span>
            </div>`;
    }

    const verdictEl = document.getElementById('fsc-time-verdict');
    if (verdictEl) {
        let msg = '';
        if (unusedSec >= 1200 && remaining > 10) {
            msg = `You finished with <strong>${formatClockShort(unusedSec)}</strong> left and <strong>${remaining}</strong> unattempted Qs &mdash; use extra time to solve more.`;
        } else if (wrongSec > correctSec && incorrectCount > 0) {
            msg = `More active time went to wrong answers (${formatClockShort(wrongSec)}) than right ones (${formatClockShort(correctSec)}).`;
        } else if (totalAttempted > 0) {
            msg = `Your average pace is <strong>${avgPace}s / Q</strong> against the 36s/Q full-paper target.`;
        } else {
            msg = `Spend ~36 seconds per question to attempt all 100 questions within 60 minutes.`;
        }
        verdictEl.innerHTML = `<span>${msg}</span><button type="button" class="fsc-time-link" onclick="openAnalysisView()">Time Breakdown &rarr;</button>`;
    }

    // 3. Configure Score & Rank Boost Simulator sliders
    const avoidSlider = document.getElementById('fsc-sim-avoid');
    const extraSlider = document.getElementById('fsc-sim-extra');
    const maxExtra = Math.min(60, remaining);
    if (avoidSlider) {
        avoidSlider.max = String(incorrectCount);
        avoidSlider.value = '0';
        avoidSlider.disabled = incorrectCount === 0;
    }
    if (extraSlider) {
        extraSlider.max = String(maxExtra);
        extraSlider.value = '0';
        extraSlider.disabled = maxExtra === 0;
    }
    setT('fsc-sim-avoid-max', `Max: ${incorrectCount} wrong`);
    setT('fsc-sim-extra-max', `Max: ${maxExtra} Qs`);
    const cutoffPresetBtn = document.getElementById('fsc-sim-cutoff-btn');
    if (cutoffPresetBtn) {
        cutoffPresetBtn.innerText = netScore >= 65 ? '+10 Correct' : 'Clear Cutoff (65)';
    }
    document.querySelectorAll('.fsc-sim-preset').forEach((b, i) => b.classList.toggle('active', i === 0));
    updateScoreSimulator(true);
}

function updateScoreSimulator(fromPreset = false) {
    const avoidEl = document.getElementById('fsc-sim-avoid');
    const extraEl = document.getElementById('fsc-sim-extra');
    if (!avoidEl || !extraEl) return;
    if (!fromPreset) {
        document.querySelectorAll('.fsc-sim-preset').forEach(b => b.classList.remove('active'));
    }

    const avoid = parseInt(avoidEl.value || '0', 10);
    const extra = parseInt(extraEl.value || '0', 10);
    const maxAvoid = parseInt(avoidEl.max || '0', 10);
    const maxExtra = parseInt(extraEl.max || '0', 10);

    // Paint filled slider tracks dynamically
    const avoidTrackPct = maxAvoid > 0 ? Math.round((avoid / maxAvoid) * 100) : 0;
    const extraTrackPct = maxExtra > 0 ? Math.round((extra / maxExtra) * 100) : 0;
    avoidEl.style.background = `linear-gradient(90deg, #e11d48 ${avoidTrackPct}%, #e2e8f0 ${avoidTrackPct}%)`;
    extraEl.style.background = `linear-gradient(90deg, #10b981 ${extraTrackPct}%, #e2e8f0 ${extraTrackPct}%)`;

    const avoidGain = avoid * 0.5;
    const extraGain = extra * 2.0;
    const totalGain = avoidGain + extraGain;
    const simScore = Math.min(200, Number((fscSimBase.netScore + totalGain).toFixed(2)));
    const simScorePct = ((simScore / 200) * 100).toFixed(1);
    const simPctVal = Math.min(99.9, Math.max(1.0, Number(((simScore / 200) * 88 + 10).toFixed(1))));
    const simRank = Math.max(1, Math.round(2500 * (1 - simPctVal / 100)));

    const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
    setT('fsc-sim-avoid-val', `${avoid}/${maxAvoid} (+${avoidGain.toFixed(2)})`);
    setT('fsc-sim-extra-val', `${extra}/${maxExtra} (+${extraGain.toFixed(2)})`);
    setT('fsc-sim-score', simScore.toFixed(2));
    setT('fsc-sim-score-pct', `${simScorePct}%`);

    const deltaEl = document.getElementById('fsc-sim-delta');
    if (deltaEl) {
        if (totalGain > 0) {
            deltaEl.className = 'fsc-sim-delta is-gain';
            deltaEl.innerText = `+${totalGain.toFixed(2)} pts`;
        } else {
            deltaEl.className = 'fsc-sim-delta is-neutral';
            deltaEl.innerText = 'Actual Score';
        }
    }

    const simRight = document.getElementById('fsc-sim-right');
    if (simRight) {
        const tierCls = simScore < 0 ? 'sim-tier-neg' : simScore < 65 ? 'sim-tier-below' : simScore >= 140 ? 'sim-tier-elite' : 'sim-tier-cleared';
        simRight.className = `fsc-sim-right ${tierCls}`;
    }
    const simBar = document.getElementById('fsc-sim-bar');
    if (simBar) {
        const barW = Math.max(0, Math.min(100, Number(simScorePct)));
        simBar.style.width = `${simScore > 0 ? Math.max(2, barW) : 0}%`;
    }

    setT('fsc-sim-pct', `${simPctVal.toFixed(1)}%`);
    const rankGain = fscSimBase.actualRank - simRank;
    setT('fsc-sim-rank', rankGain > 0 ? `#${simRank} (\u25b2${rankGain})` : `#${simRank}`);
    const cutEl = document.getElementById('fsc-sim-cut');
    if (cutEl) {
        if (simScore >= 65) {
            cutEl.innerText = `Cleared (+${(simScore - 65).toFixed(1)})`;
            cutEl.className = 'fsc-green-val';
        } else {
            cutEl.innerText = `Need ${(65 - simScore).toFixed(1)}`;
            cutEl.className = 'fsc-orange-val';
        }
    }
}

function applySimPreset(mode, btnEl) {
    const avoidEl = document.getElementById('fsc-sim-avoid');
    const extraEl = document.getElementById('fsc-sim-extra');
    if (!avoidEl || !extraEl) return;
    const maxAvoid = parseInt(avoidEl.max || '0', 10);
    const maxExtra = parseInt(extraEl.max || '0', 10);

    if (mode === 'actual') {
        avoidEl.value = '0';
        extraEl.value = '0';
    } else if (mode === 'zero-neg') {
        avoidEl.value = String(maxAvoid);
        extraEl.value = '0';
    } else if (mode === 'cutoff') {
        if (fscSimBase.netScore >= 65) {
            avoidEl.value = '0';
            extraEl.value = String(Math.min(10, maxExtra));
        } else {
            const afterAvoid = fscSimBase.netScore + maxAvoid * 0.5;
            const neededExtra = Math.max(0, Math.ceil((65 - afterAvoid) / 2));
            avoidEl.value = String(maxAvoid);
            extraEl.value = String(Math.min(neededExtra, maxExtra));
        }
    } else if (mode === 'boost') {
        avoidEl.value = String(maxAvoid);
        extraEl.value = String(Math.min(20, maxExtra));
    }
    document.querySelectorAll('.fsc-sim-preset').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
    updateScoreSimulator(true);
}

function openSolutionsAtSection(secIdx, qIdxInSection = 0) {
    initSolutionsScreen();
    changeSolSection(secIdx);
    if (qIdxInSection > 0) {
        solCurrentQ = qIdxInSection;
        renderSolQuestion();
        renderSolPalette();
    }
    goToScreen('screen-solutions');
}

function openSolutionsFiltered(filterType) {
    let targetQ = null;
    if (filterType === 'wrong') {
        targetQ = questions.find(q => q.selected !== null && q.selected !== q.correct);
    } else if (filterType === 'skipped') {
        targetQ = questions.find(q => q.selected === null && q.status !== 'not-visited') || questions.find(q => q.selected === null);
    }
    if (targetQ) {
        const secQs = questions.filter(q => q.sectionIndex === targetQ.sectionIndex);
        const qIdx = Math.max(0, secQs.findIndex(q => q.id === targetQ.id));
        openSolutionsAtSection(targetQ.sectionIndex, qIdx);
    } else {
        openSolutionsView();
    }
}

// Helper functions referenced from HTML
function scrollToAnalysis() {
    openAnalysisView();
}

function openSolutionsView() {
    initSolutionsScreen();
    goToScreen('screen-solutions');
}

function openAnalysisView() {
    renderAnalysisPage();
    goToScreen('screen-analysis');
}

function showAnalysisFromSolutions() {
    openAnalysisView();
}

function showResultsFromSolutions() {
    goToScreen('screen-final-scorecard');
}

function switchWeaknessTab(tab) {
    document.querySelectorAll('.weakness-tab-btn').forEach(b => b.classList.remove('active'));
    const btn = document.getElementById(`tab-btn-${tab}`);
    if (btn) btn.classList.add('active');
}

function saveUserState() {
    const sel = document.getElementById('user-state-select');
    if (sel && sel.value) {
        document.getElementById('floating-state-card').style.display = 'none';
    }
}

// Solutions screen setup
let solCurrentQ = 0;
let solCurrentSection = 0;
let solLanguage = 'en';
let solReattemptActive = false;
let solReattemptSelections = {};
let solBookmarks = new Set();

function initSolutionsScreen() {
    solCurrentSection = 0;
    solCurrentQ = 0;
    solReattemptActive = false;
    solReattemptSelections = {};
    const toggleBtn = document.getElementById('sol-reattempt-toggle');
    if (toggleBtn) {
        toggleBtn.classList.remove('sol-toggle-on');
        toggleBtn.setAttribute('aria-checked', 'false');
    }
    const shell = document.getElementById('sol-shell');
    if (shell) shell.classList.remove('palette-collapsed');
    const collapseBtn = document.getElementById('sol-collapse-btn');
    if (collapseBtn) {
        collapseBtn.innerHTML = '&#8250;';
        collapseBtn.setAttribute('aria-expanded', 'true');
    }
    renderSolSectionTabs();
    renderSolQuestion();
    renderSolPalette();
    updateSolSectionSummary();
}

function hideSolSectionInfoPopover() {
    const popover = document.getElementById('sol-section-info-popover');
    if (popover) {
        popover.hidden = true;
        delete popover.dataset.activeIndex;
    }
}

function showSolSectionInfoPopover(tabEl, sectionIndex) {
    const popover = document.getElementById('sol-section-info-popover');
    const tabsRow = document.querySelector('#screen-solutions .sol-tabs-row');
    const sec = sectionMeta[sectionIndex];
    if (!popover || !tabsRow || !sec || !tabEl) return;

    const secQs = questions.filter(q => q.sectionIndex === sectionIndex);
    const att = secQs.filter(q => q.selected !== null);
    const cor = att.filter(q => q.selected === q.correct).length;
    const inc = att.length - cor;
    const skp = secQs.length - att.length;
    const net = Number((cor * 2.0 - inc * 0.5).toFixed(2));

    popover.innerHTML = `
        <div class="section-info-pop-title">${sec.name}</div>
        <div class="section-info-pop-list">
            <div class="section-info-pop-row"><span class="mini-shape answered">${cor}</span><span>Correct (+2)</span></div>
            <div class="section-info-pop-row"><span class="mini-shape not-answered">${inc}</span><span>Incorrect (-0.5)</span></div>
            <div class="section-info-pop-row"><span class="mini-shape not-visited">${skp}</span><span>Skipped</span></div>
            <div class="section-info-pop-row"><strong>Mark: ${net.toFixed(1)}/${secQs.length * 2}</strong></div>
        </div>
    `;
    popover.hidden = false;
    popover.dataset.activeIndex = String(sectionIndex);

    const rowRect = tabsRow.getBoundingClientRect();
    const tabRect = tabEl.getBoundingClientRect();
    const rawLeft = tabRect.left - rowRect.left;
    const maxLeft = Math.max(8, rowRect.width - popover.offsetWidth - 8);
    popover.style.left = `${Math.max(8, Math.min(rawLeft, maxLeft))}px`;
}

const solTabsEl = document.getElementById('sol-section-tabs');
if (solTabsEl) {
    solTabsEl.addEventListener('mouseover', event => {
        const tab = event.target.closest('.sol-sec-tab[data-sol-section]');
        if (!tab) {
            hideSolSectionInfoPopover();
            return;
        }
        showSolSectionInfoPopover(tab, Number(tab.dataset.solSection));
    });
    solTabsEl.addEventListener('mouseleave', hideSolSectionInfoPopover);
    solTabsEl.addEventListener('scroll', hideSolSectionInfoPopover);
}

function renderSolSectionTabs() {
    const nav = document.getElementById('sol-section-tabs');
    if (!nav) return;
    nav.innerHTML = sectionMeta.map((sec, idx) => {
        const active = idx === solCurrentSection ? 'active' : '';
        return `<button type="button" class="sol-sec-tab ${active}" data-sol-section="${idx}" onclick="changeSolSection(${idx})"><span>${sec.name}</span><span class="sol-info-icon" aria-hidden="true">i</span></button>`;
    }).join('');
}

function changeSolSection(idx) {
    hideSolSectionInfoPopover();
    solCurrentSection = idx;
    solCurrentQ = 0;
    renderSolSectionTabs();
    renderSolQuestion();
    renderSolPalette();
    updateSolSectionSummary();
}

function selectSolReattemptOption(qId, optIndex) {
    if (!solReattemptActive) return;
    solReattemptSelections[qId] = optIndex;
    renderSolQuestion();
}

function toggleSolBookmark() {
    const secQs = questions.filter(q => q.sectionIndex === solCurrentSection);
    const q = secQs[solCurrentQ];
    if (!q) return;
    if (solBookmarks.has(q.id)) solBookmarks.delete(q.id);
    else solBookmarks.add(q.id);
    renderSolQuestion();
}

function reportSolQuestion() {
    const btn = document.getElementById('sol-report-btn');
    if (!btn) return;
    btn.title = 'Reported for review';
    btn.style.color = '#dc2626';
    setTimeout(() => {
        if (btn) {
            btn.title = 'Report Question';
            btn.style.color = '';
        }
    }, 1500);
}

function toggleSolPalette() {
    const shell = document.getElementById('sol-shell');
    const btn = document.getElementById('sol-collapse-btn');
    if (!shell || !btn) return;
    const collapsed = shell.classList.toggle('palette-collapsed');
    btn.innerHTML = collapsed ? '&#8249;' : '&#8250;';
    btn.setAttribute('aria-expanded', String(!collapsed));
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

    // Update meta bar
    const solPctC = document.getElementById('sol-pct-correct');
    if (solPctC) solPctC.innerText = q.pctCorrect || '---';
    const solPctI = document.getElementById('sol-pct-incorrect');
    if (solPctI) solPctI.innerText = q.pctIncorrect || '---';
    const solPctS = document.getElementById('sol-pct-skipped');
    if (solPctS) solPctS.innerText = q.pctSkipped || '---';
    const solLevel = document.getElementById('sol-level');
    if (solLevel) solLevel.innerText = q.level || 'Easy';
    const solQTime = document.getElementById('sol-q-time');
    if (solQTime) solQTime.innerText = `${q.timeTaken || 0}s`;

    const bookmarkBtn = document.getElementById('sol-bookmark-btn');
    if (bookmarkBtn) {
        const isBookmarked = solBookmarks.has(q.id);
        bookmarkBtn.classList.toggle('bookmarked', isBookmarked);
        bookmarkBtn.setAttribute('aria-pressed', String(isBookmarked));
    }

    // Question text
    const solQText = document.getElementById('sol-q-text');
    if (solQText) solQText.innerHTML = qText;

    const hasReattemptPick = solReattemptActive && Number.isInteger(solReattemptSelections[q.id]);
    const activePick = solReattemptActive ? (hasReattemptPick ? solReattemptSelections[q.id] : null) : q.selected;
    const revealSolution = !solReattemptActive || hasReattemptPick;

    // Options - support both evaluation view and interactive Re-Attempt mode
    const solOpts = document.getElementById('sol-q-options');
    if (solOpts) {
        solOpts.innerHTML = opts.map((opt, i) => {
            const isCorrect = i === q.correct;
            const isUserPick = i === activePick;
            let radioClass = 'sol-radio-circle';
            let rowClass = 'sol-opt-row';
            let statusTag = '';

            if (solReattemptActive && !hasReattemptPick) {
                rowClass += ' reattempt-choice';
            } else if (isCorrect && isUserPick) {
                radioClass += ' correct';
                rowClass += ' is-correct';
                statusTag = '<span class="sol-opt-tag tag-user-correct">✔ Your Answer (Correct)</span>';
            } else if (isCorrect) {
                radioClass += ' correct';
                rowClass += ' is-correct';
                statusTag = '<span class="sol-opt-tag tag-correct">✔ Correct Answer</span>';
            } else if (isUserPick) {
                radioClass += ' wrong';
                rowClass += ' is-wrong-picked';
                statusTag = '<span class="sol-opt-tag tag-wrong">✖ Your Answer (Wrong)</span>';
            }

            const clickAttr = solReattemptActive && !hasReattemptPick ? ` onclick="selectSolReattemptOption(${q.id}, ${i})"` : '';
            return `
                <div class="${rowClass}"${clickAttr}>
                    <div class="${radioClass}"></div>
                    <span>${optLetters[i]}. ${opt}</span>
                    ${statusTag}
                </div>`;
        }).join('');
    }

    // Solution / Explanation
    const solBox = document.getElementById('sol-box');
    if (solBox) solBox.hidden = !revealSolution;
    const solAns = document.getElementById('sol-ans-letter');
    if (solAns) solAns.innerText = optLetters[q.correct];
    const solExp = document.getElementById('sol-explanation');
    if (solExp) solExp.innerHTML = explanation || 'Standard syllabus rule applies.';

    // Update Prev/Next button state
    const prevBtn = document.getElementById('sol-btn-prev');
    const nextBtn = document.getElementById('sol-btn-next');
    if (prevBtn) prevBtn.disabled = (solCurrentQ === 0 && solCurrentSection === 0);
    if (nextBtn) {
        const totalSecQs = questions.filter(q2 => q2.sectionIndex === solCurrentSection).length;
        nextBtn.disabled = (solCurrentQ === totalSecQs - 1 && solCurrentSection === sectionMeta.length - 1);
    }
}

function renderSolPalette() {
    const grid = document.getElementById('sol-palette-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const secQs = questions.filter(q => q.sectionIndex === solCurrentSection);

    secQs.forEach((q, i) => {
        const cell = document.createElement('div');
        cell.className = 'sol-palette-cell';

        const shape = document.createElement('div');
        shape.className = 'sol-tag-shape';
        shape.innerText = q.id;

        // Color based on answer status
        if (q.selected === null) {
            shape.classList.add('skipped');
        } else if (q.selected === q.correct) {
            shape.classList.add('correct');
        } else {
            shape.classList.add('incorrect');
        }

        // Current question highlight
        if (i === solCurrentQ) {
            cell.classList.add('active-cell');
            shape.classList.add('current-pal-q');
        }

        const timeLabel = document.createElement('div');
        timeLabel.className = 'sol-tag-time-label';
        timeLabel.innerText = q.timeTaken ? `${String(Math.floor(q.timeTaken/60)).padStart(2,'0')}:${String(q.timeTaken%60).padStart(2,'0')}` : '-';

        cell.onclick = () => {
            solCurrentQ = i;
            renderSolQuestion();
            renderSolPalette();
            updateSolSectionSummary();
            cell.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        };

        cell.appendChild(shape);
        cell.appendChild(timeLabel);
        grid.appendChild(cell);
    });

    const currentCells = grid.querySelectorAll('.current-pal-q');
    if (currentCells.length > 0) {
        currentCells[0].parentElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

function updateSolSectionSummary() {
    const secQs = questions.filter(q => q.sectionIndex === solCurrentSection);
    const att = secQs.filter(q => q.selected !== null);
    const cor = att.filter(q => q.selected === q.correct).length;
    const inc = att.length - cor;
    const secMax = secQs.length * 2;
    const pos = cor * 2.0;
    const neg = inc * 0.5;
    const net = Number((pos - neg).toFixed(2));
    const secTime = sectionTimes[solCurrentSection] || 0;

    const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
    const secHeading = document.getElementById('sol-sec-heading');
    if (secHeading) secHeading.innerText = sectionMeta[solCurrentSection].name;
    setT('sol-sec-mark', `${net.toFixed(1)}/${secMax}`);
    setT('sol-sec-attempted', att.length);
    setT('sol-sec-correct', cor);
    setT('sol-sec-incorrect', inc);
    setT('sol-sec-time', formatClockShort(secTime));
}

function nextSolutionsQuestion() {
    const secQs = questions.filter(q => q.sectionIndex === solCurrentSection);
    if (solCurrentQ < secQs.length - 1) {
        solCurrentQ++;
        renderSolQuestion();
        renderSolPalette();
        updateSolSectionSummary();
    } else if (solCurrentSection < sectionMeta.length - 1) {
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
    solReattemptActive = !solReattemptActive;
    solReattemptSelections = {};
    if (el) {
        el.classList.toggle('sol-toggle-on', solReattemptActive);
        el.setAttribute('aria-checked', String(solReattemptActive));
    }
    renderSolQuestion();
}

// =============================================
//  VIEW ANALYSIS - 6 STEP JOURNEY
// =============================================
let currentAnalysisTab = 0;
let currentAnalysisSection = 0;

function renderAnalysisPage() {
    currentAnalysisTab = 0;
    currentAnalysisSection = 0;
    updateAnalysisSectionBtns();
    renderAllAnalysisTabs();
    switchAnalysisTab(0);
}

function switchAnalysisTab(idx) {
    currentAnalysisTab = idx;
    document.querySelectorAll('.analysis-tab').forEach((b, i) => b.classList.toggle('active', i === idx));
    document.querySelectorAll('.analysis-pane').forEach((p, i) => p.classList.toggle('active', i === idx));
}

function advanceAnalysisTab() {
    if (currentAnalysisTab < 12) {
        switchAnalysisTab(currentAnalysisTab + 1);
    } else {
        // Wrap to first tab and advance section
        currentAnalysisTab = 0;
        currentAnalysisSection = (currentAnalysisSection + 1) % sectionMeta.length;
        updateAnalysisSectionBtns();
        renderAllAnalysisTabs();
        switchAnalysisTab(0);
    }
}

function switchAnalysisSection(idx) {
    currentAnalysisSection = idx;
    updateAnalysisSectionBtns();
    renderAllAnalysisTabs();
}

function nextAnalysisSection() {
    currentAnalysisSection = (currentAnalysisSection + 1) % sectionMeta.length;
    updateAnalysisSectionBtns();
    renderAllAnalysisTabs();
}

function prevAnalysisSection() {
    currentAnalysisSection = (currentAnalysisSection - 1 + sectionMeta.length) % sectionMeta.length;
    updateAnalysisSectionBtns();
    renderAllAnalysisTabs();
}

function updateAnalysisSectionBtns() {
    const wrap = document.getElementById('an-sec-buttons-wrap');
    if (wrap) {
        wrap.innerHTML = sectionMeta.map((sec, i) => `
            <button class="an-sec-btn ${i === currentAnalysisSection ? 'active' : ''}" onclick="switchAnalysisSection(${i})">
                ${i + 1}. ${sec.name}
            </button>
        `).join('');
    }
}

function switchWeaknessSubTab(tab, el) {
    document.querySelectorAll('.an-wk-tab').forEach(b => b.classList.remove('active'));
    if (el) el.classList.add('active');
    renderWeaknessTable(tab === 'weakness');
}

function renderAllAnalysisTabs() {
    renderWeaknessTable(true);
    renderBestOrderTab();
    renderTimeInsightsTab();
    renderTimeSplitTab();
    renderNeedImprovementTab();
    renderQuestionLevelsTab();
    renderAccuracyAnalysisTab();
    renderNegativeMarkingTab();
    renderAttemptVsSkipTab();
    renderScoreImprovementTab();
    renderSmartPracticeTab();
    renderRankPercentileTab();
    renderTimeWastingTab();
}

// Topic data per section accurately aligned with the 4 test sections
function getTopicData(secIdx) {
    const topicsBySec = [
        // Section 0: General Intelligence and Reasoning
        ['Coding-Decoding', 'Number & Letter Series', 'Analogy & Classification', 'Syllogism', 'Blood Relations', 'Direction Sense', 'Puzzles & Seating'],
        // Section 1: General Awareness
        ['Polity & Constitution', 'Modern Indian History', 'Physical & World Geography', 'General Science & Biology', 'Current Affairs & Sports', 'Indian Economy'],
        // Section 2: Quantitative Aptitude
        ['Profit, Loss & Discount', 'Ratio & Proportion', 'Time, Work & Efficiency', 'Speed, Distance & Trains', 'Compound & Simple Interest', 'Data Interpretation'],
        // Section 3: English Comprehension
        ['Vocabulary & Word Usage', 'Synonyms & Antonyms', 'Idioms & Phrases', 'Error Spotting (Grammar)', 'Fill in the Blanks', 'Reading Comprehension']
    ];
    const topics = topicsBySec[secIdx] || topicsBySec[0];
    const secQs = questions.filter(q => q.sectionIndex === secIdx);
    const qsPerTopic = Math.ceil(secQs.length / topics.length);

    return topics.map((name, ti) => {
        const topicQs = secQs.slice(ti * qsPerTopic, (ti + 1) * qsPerTopic);
        const att = topicQs.filter(q => q.selected !== null);
        const cor = att.filter(q => q.selected === q.correct);
        const inc = att.length - cor.length;
        return { name, total: topicQs.length, attempted: att.length, correct: cor.length, incorrect: inc, questions: topicQs };
    });
}

// TAB 0: Know Your Weakness - Displays question number badges clearly inside each box
function renderWeaknessTable(isWeakness) {
    const tbody = document.getElementById('an-weakness-tbody');
    if (!tbody) return;
    const topics = getTopicData(currentAnalysisSection);

    tbody.innerHTML = topics.map(t => {
        // Generate numbered and colored question badges
        const boxes = t.questions.map(q => {
            let color = '#94a3b8'; // skipped
            let status = 'Unattempted';
            if (q.selected !== null) {
                if (q.selected === q.correct) {
                    color = '#22c55e'; // correct
                    status = 'Correct (+2)';
                } else {
                    color = '#ef4444'; // wrong
                    status = 'Incorrect (-0.5)';
                }
            }
            return `<span class="an-q-box" style="background:${color}" title="Q${q.id}: ${status}" onclick="jumpToQuestionSolutions(${q.id})">Q${q.id}</span>`;
        }).join('');

        const corPct = t.attempted > 0 ? Math.round((t.correct / t.attempted) * 100) : 0;
        const isWeak = corPct < 50 || t.attempted === 0;
        if (isWeakness && !isWeak) return '';
        if (!isWeakness && isWeak) return '';

        return `<tr>
            <td class="an-topic-name">${t.name}</td>
            <td><div class="an-q-boxes">${boxes}</div></td>
            <td><span class="an-cor-badge ${corPct >= 50 ? 'cor-good' : 'cor-bad'}">${t.correct}/${t.total} (${corPct}%)</span></td>
        </tr>`;
    }).join('');

    if (!tbody.innerHTML.trim()) {
        tbody.innerHTML = `<tr><td colspan="3" style="text-align:center;color:#94a3b8;padding:24px;">No ${isWeakness ? 'weaknesses' : 'strengths'} recorded for this section. Great performance!</td></tr>`;
    }
}

// Helper to jump to a question solution from analysis
function jumpToQuestionSolutions(qid) {
    const targetQ = questions.find(q => q.id === qid);
    if (!targetQ) return;
    solCurrentSection = targetQ.sectionIndex;
    const secQs = questions.filter(q => q.sectionIndex === solCurrentSection);
    solCurrentQ = secQs.findIndex(q => q.id === qid);
    if (solCurrentQ === -1) solCurrentQ = 0;
    openSolutionsView();
}

// TAB 1: Best Question Order
function renderBestOrderTab() {
    const topics = getTopicData(currentAnalysisSection);
    const sorted = [...topics].sort((a,b) => (b.correct/Math.max(b.total,1)) - (a.correct/Math.max(a.total,1)));

    const orderCol = document.getElementById('an-order-col');
    const topicCol = document.getElementById('an-topic-col');
    const sugCol = document.getElementById('an-suggested-col');
    if (!orderCol || !topicCol || !sugCol) return;

    orderCol.innerHTML = sorted.map((_,i) => `<div class="an-order-num"><span class="order-circle-badge">${i+1}</span></div>`).join('');
    topicCol.innerHTML = sorted.map(t => {
        const corPct = t.attempted > 0 ? Math.round((t.correct / t.attempted) * 100) : 0;
        return `
            <div class="an-topic-item">
                <div class="topic-item-title">${t.name}</div>
                <div class="topic-item-meta">Accuracy: <strong>${corPct}%</strong> • ${t.correct}/${t.total} Solved Correctly</div>
            </div>`;
    }).join('');

    sugCol.innerHTML = sorted.map(t => {
        const boxes = t.questions.map(q => {
            let color = '#94a3b8';
            let label = 'Skipped';
            if (q.selected !== null) {
                if (q.selected === q.correct) {
                    color = '#22c55e';
                    label = 'Correct (+2)';
                } else {
                    color = '#ef4444';
                    label = 'Wrong (-0.5)';
                }
            }
            return `<span class="an-q-box" style="background:${color}" title="Q${q.id}: ${label} - Click to inspect" onclick="jumpToQuestionSolutions(${q.id})">Q${q.id}</span>`;
        }).join('');
        return `<div class="an-sug-row"><div class="an-q-boxes">${boxes}</div></div>`;
    }).join('');
}

// TAB 2: Solving Speed Tracker (Shows all questions of this section)
function renderTimeInsightsTab() {
    const tbody = document.getElementById('an-time-tbody');
    const speedKpi = document.getElementById('speed-kpi-summary');
    if (!tbody) return;
    const secQs = questions.filter(q => q.sectionIndex === currentAnalysisSection);

    let fastCount = 0, normalCount = 0, slowCount = 0;
    let totalTimeTaken = 0;

    const rowsHtml = secQs.map(q => {
        const yourTime = q.timeTaken || 0;
        totalTimeTaken += yourTime;
        const bestTime = Math.max(5, Math.round(yourTime * 0.7));
        
        let speedBadge = '';
        if (yourTime <= bestTime) {
            fastCount++;
            speedBadge = '<span class="speed-pill pill-fast">⚡ Fast Pace</span>';
        } else if (yourTime <= Math.round(bestTime * 1.5)) {
            normalCount++;
            speedBadge = '<span class="speed-pill pill-normal">⏱ Optimal Speed</span>';
        } else {
            slowCount++;
            speedBadge = '<span class="speed-pill pill-slow">🐢 Overtime Drag</span>';
        }

        const ansYour = q.selected !== null ? yourTime + 's' : '0s (Skip)';
        const ansBest = q.selected !== null ? bestTime + 's' : '-';
        const pacingNote = yourTime <= bestTime ? 'Excellent speed & efficiency' : (yourTime <= Math.round(bestTime * 1.5) ? 'Balanced exam pacing' : 'Time-sink risk: wasted seconds');

        return `<tr>
            <td><strong class="speed-q-badge" onclick="jumpToQuestionSolutions(${q.id})">Q${q.id}</strong></td>
            <td><strong class="speed-bench-num">${bestTime}s</strong></td>
            <td><strong class="speed-val">${yourTime}s</strong></td>
            <td>${speedBadge}</td>
            <td>${ansBest}</td>
            <td><strong>${ansYour}</strong></td>
            <td><span class="pacing-eval-text">${pacingNote}</span></td>
        </tr>`;
    }).join('');

    tbody.innerHTML = rowsHtml;

    if (speedKpi) {
        const avgTime = secQs.length > 0 ? Math.round(totalTimeTaken / secQs.length) : 0;
        speedKpi.innerHTML = `
            <div class="speed-kpi-card kpi-fast">
                <span class="speed-kpi-lbl">Fast Answers</span>
                <div class="speed-kpi-num">${fastCount} Qs</div>
                <span class="speed-kpi-sub">Completed faster than benchmark</span>
            </div>
            <div class="speed-kpi-card kpi-normal">
                <span class="speed-kpi-lbl">Optimal Speed</span>
                <div class="speed-kpi-num">${normalCount} Qs</div>
                <span class="speed-kpi-sub">Within ideal time range</span>
            </div>
            <div class="speed-kpi-card kpi-slow">
                <span class="speed-kpi-lbl">Overtime Drag</span>
                <div class="speed-kpi-num">${slowCount} Qs</div>
                <span class="speed-kpi-sub">High time-sink questions</span>
            </div>
            <div class="speed-kpi-card kpi-avg">
                <span class="speed-kpi-lbl">Average Speed</span>
                <div class="speed-kpi-num">${avgTime}s / Q</div>
                <span class="speed-kpi-sub">Section average timing</span>
            </div>
        `;
    }
}

// TAB 3: Time Split
function renderTimeSplitTab() {
    const tbody = document.getElementById('an-split-tbody');
    const topicsDiv = document.getElementById('an-split-topics');
    if (!tbody || !topicsDiv) return;

    tbody.innerHTML = '';
    let totCor = 0, totWrong = 0, totSkip = 0;
    sectionMeta.forEach((sec, idx) => {
        const sq = questions.filter(q => q.sectionIndex === idx);
        const corQs = sq.filter(q => q.selected !== null && q.selected === q.correct);
        const incQs = sq.filter(q => q.selected !== null && q.selected !== q.correct);
        const skpQs = sq.filter(q => q.selected === null);
        const corT = corQs.reduce((s,q) => s+(q.timeTaken||0), 0);
        const incT = incQs.reduce((s,q) => s+(q.timeTaken||0), 0);
        const skpT = skpQs.reduce((s,q) => s+(q.timeTaken||0), 0);
        totCor += corT; totWrong += incT; totSkip += skpT;
        tbody.innerHTML += `<tr>
            <td><strong>${idx + 1}. ${sec.name}</strong></td>
            <td style="color:#059669;font-weight:800;font-size:15px;">${formatClockShort(corT)}</td>
            <td style="color:#dc2626;font-weight:800;font-size:15px;">${formatClockShort(incT)}</td>
            <td style="color:#64748b;font-weight:700;font-size:15px;">${formatClockShort(skpT)}</td>
        </tr>`;
    });
    tbody.innerHTML += `<tr style="font-weight:800;background:#f0f9ff;font-size:16px;">
        <td>Total (Overall 4 Sections)</td>
        <td style="color:#059669;font-weight:800">${formatClockShort(totCor)}</td>
        <td style="color:#dc2626;font-weight:800">${formatClockShort(totWrong)}</td>
        <td style="color:#64748b;font-weight:800">${formatClockShort(totSkip)}</td>
    </tr>`;

    const topics = getTopicData(currentAnalysisSection);
    topicsDiv.innerHTML = topics.map(t => {
        const corT = t.questions.filter(q => q.selected !== null && q.selected === q.correct).reduce((s,q)=>s+(q.timeTaken||0),0);
        const incT = t.questions.filter(q => q.selected !== null && q.selected !== q.correct).reduce((s,q)=>s+(q.timeTaken||0),0);
        const skpT = t.questions.filter(q => q.selected === null).reduce((s,q)=>s+(q.timeTaken||0),0);
        return `<div class="an-split-topic-card">
            <div class="an-split-topic-name">${t.name}</div>
            <div class="an-split-badges-wrap">
                <span class="an-split-time cor-time">✔ Correct: ${formatClockShort(corT)}</span>
                <span class="an-split-time inc-time">✖ Wrong: ${formatClockShort(incT)}</span>
                <span class="an-split-time skp-time">⚪ Skipped: ${formatClockShort(skpT)}</span>
            </div>
        </div>`;
    }).join('');
}

// TAB 4: Need Improvement + Missed Easy
function renderNeedImprovementTab() {
    const chipsDiv = document.getElementById('an-improve-chips');
    const missedTabs = document.getElementById('an-missed-section-tabs');
    const missedGrid = document.getElementById('an-missed-grid');
    if (!chipsDiv || !missedGrid) return;

    // Improvement chips (topics with <50% accuracy)
    const topics = getTopicData(currentAnalysisSection);
    const weakTopics = topics.filter(t => t.attempted === 0 || (t.correct / t.total) < 0.5);
    chipsDiv.innerHTML = weakTopics.map(t =>
        `<span class="an-improve-chip">${t.name} <strong>(${t.correct}/${t.total} Correct)</strong></span>`
    ).join('') || '<span style="color:#059669;font-weight:700;font-size:15px;">Great accuracy across all topics in this section! 🎉</span>';

    // Section tabs for missed easy questions
    if (missedTabs) {
        missedTabs.innerHTML = sectionMeta.map((sec, idx) =>
            `<button class="an-missed-sec-btn ${idx === currentAnalysisSection ? 'active' : ''}" onclick="switchMissedSection(${idx})">${idx + 1}. ${sec.name}</button>`
        ).join('');
    }

    renderMissedGrid(currentAnalysisSection);
}

function switchMissedSection(idx) {
    document.querySelectorAll('.an-missed-sec-btn').forEach((b,i) => b.classList.toggle('active', i===idx));
    renderMissedGrid(idx);
}

function renderMissedGrid(secIdx) {
    const grid = document.getElementById('an-missed-grid');
    if (!grid) return;
    const easyMissed = questions.filter(q =>
        q.sectionIndex === secIdx &&
        (q.level === 'Easy') &&
        (q.selected === null || q.selected !== q.correct)
    );
    grid.innerHTML = easyMissed.map(q => {
        const isWrong = q.selected !== null;
        return `
            <div class="an-q-box-large ${isWrong ? 'box-wrong' : 'box-skipped'}" 
                 title="Q${q.id}: Easy Level Question (${isWrong ? 'Wrong Choice -0.5' : 'Skipped'}) - Click to view solution" 
                 onclick="jumpToQuestionSolutions(${q.id})">
                <span class="an-large-qnum">Q${q.id}</span>
                <span class="an-large-qtype">${isWrong ? 'WRONG' : 'SKIPPED'}</span>
            </div>
        `;
    }).join('') || '<div class="missed-empty-banner">🎉 Outstanding! You did not miss any Easy questions in this section! Zero marks leaked on fundamental questions.</div>';
}

// TAB 5: Question Levels
function renderQuestionLevelsTab() {
    const row = document.getElementById('an-levels-row');
    const tbody = document.getElementById('an-levels-tbody');
    if (!row || !tbody) return;

    const secQs = questions.filter(q => q.sectionIndex === currentAnalysisSection);

    // Visual grid
    row.innerHTML = secQs.map(q => {
        let bg = '#94a3b8';
        if (q.selected !== null && q.selected === q.correct) bg = '#22c55e';
        else if (q.selected !== null) bg = '#ef4444';

        let border = '2px solid transparent';
        if (q.level === 'Easy') border = '2px solid #22c55e';
        else if (q.level === 'Moderate') border = '2px solid #f59e0b';
        else if (q.level === 'Hard') border = '2px solid #ef4444';

        return `<div class="an-level-q-box" style="background:${bg};border:${border};cursor:pointer;" title="Q${q.id} - ${q.level} (Click to inspect)" onclick="jumpToQuestionSolutions(${q.id})">Q${q.id}</div>`;
    }).join('');

    // Summary table
    const levels = ['Easy', 'Moderate', 'Hard'];
    tbody.innerHTML = levels.map(lv => {
        const lvQs = secQs.filter(q => q.level === lv);
        const cor = lvQs.filter(q => q.selected !== null && q.selected === q.correct).length;
        const inc = lvQs.filter(q => q.selected !== null && q.selected !== q.correct).length;
        const skp = lvQs.filter(q => q.selected === null).length;
        const acc = lvQs.length > 0 ? Math.round(((cor) / lvQs.length) * 100) : 0;
        const lvColor = lv === 'Easy' ? '#22c55e' : lv === 'Moderate' ? '#f59e0b' : '#ef4444';
        return `<tr>
            <td><span style="color:${lvColor};font-weight:700">${lv}</span></td>
            <td>${lvQs.length}</td>
            <td style="color:#059669;font-weight:700">${cor}</td>
            <td style="color:#dc2626;font-weight:700">${inc}</td>
            <td>${skp}</td>
            <td><strong>${acc}%</strong></td>
        </tr>`;
    }).join('');
}

// =============================================
// TAB 6: Accuracy Analysis (Compares correct answers with attempted answers)
// =============================================
function renderAccuracyAnalysisTab() {
    const kpiWrap = document.getElementById('an-acc-kpis');
    const tbody = document.getElementById('an-acc-tbody');
    const diag = document.getElementById('an-acc-diagnostic');
    if (!tbody) return;

    const totalAtt = questions.filter(q => q.selected !== null).length;
    const totalCor = questions.filter(q => q.selected !== null && q.selected === q.correct).length;
    const totalInc = questions.filter(q => q.selected !== null && q.selected !== q.correct).length;
    const overallAcc = totalAtt > 0 ? ((totalCor / totalAtt) * 100).toFixed(1) : '0.0';

    if (kpiWrap) {
        kpiWrap.innerHTML = `
            <div class="speed-kpi-card ${Number(overallAcc) >= 70 ? 'kpi-fast' : 'kpi-slow'}">
                <span class="kpi-label">Overall Accuracy Rate</span>
                <span class="kpi-num" style="color:${Number(overallAcc) >= 70 ? '#15803d' : '#b91c1c'}">${overallAcc}%</span>
                <span class="speed-pill ${Number(overallAcc) >= 70 ? 'pill-fast' : 'pill-slow'}">${Number(overallAcc) >= 70 ? 'High Precision' : 'Heavy Guess Penalty'}</span>
            </div>
            <div class="speed-kpi-card kpi-normal">
                <span class="kpi-label">Effective Answers</span>
                <span class="kpi-num" style="color:#0369a1">${totalCor} <span style="font-size:16px;font-weight:600">/ ${totalAtt} Qs</span></span>
                <span class="speed-pill pill-normal">+${(totalCor * 2.0).toFixed(1)} Positive Marks Earned</span>
            </div>
            <div class="speed-kpi-card kpi-slow">
                <span class="kpi-label">Ineffective Attempts</span>
                <span class="kpi-num" style="color:#b91c1c">${totalInc} <span style="font-size:16px;font-weight:600">Incorrect</span></span>
                <span class="speed-pill pill-slow">-${(totalInc * 0.5).toFixed(1)} Negative Penalty</span>
            </div>
            <div class="speed-kpi-card kpi-avg">
                <span class="kpi-label">Topper Accuracy Gap</span>
                <span class="kpi-num" style="color:#7c3aed">${Math.max(0, (88.0 - Number(overallAcc))).toFixed(1)}%</span>
                <span class="speed-pill" style="background:#ede9fe;color:#6d28d9;border:1px solid #c4b5fd">Target: 88.0% Accuracy</span>
            </div>
        `;
    }

    tbody.innerHTML = sectionMeta.map((sec, idx) => {
        const sq = questions.filter(q => q.sectionIndex === idx);
        const att = sq.filter(q => q.selected !== null).length;
        const cor = sq.filter(q => q.selected !== null && q.selected === q.correct).length;
        const inc = sq.filter(q => q.selected !== null && q.selected !== q.correct).length;
        const accVal = att > 0 ? ((cor / att) * 100).toFixed(1) : '0.0';
        const numAcc = Number(accVal);
        let statusBadge = '<span class="speed-pill pill-slow">Needs Immediate Focus</span>';
        if (numAcc >= 80) statusBadge = '<span class="speed-pill pill-fast">Excellent Precision</span>';
        else if (numAcc >= 55) statusBadge = '<span class="speed-pill pill-normal">Moderate Precision</span>';

        return `
            <tr ${idx === currentAnalysisSection ? 'style="background:#fdf4ff;"' : ''}>
                <td><strong>${idx + 1}. ${sec.name}</strong> ${idx === currentAnalysisSection ? '<span style="font-size:11px;background:#7c3aed;color:#fff;padding:2px 8px;border-radius:10px;margin-left:6px;">Viewing</span>' : ''}</td>
                <td>${sq.length}</td>
                <td><strong>${att}</strong></td>
                <td style="color:#059669;font-weight:800">${cor}</td>
                <td style="color:#dc2626;font-weight:800">${inc}</td>
                <td>
                    <span style="font-size:16px;font-weight:800;color:${numAcc >= 70 ? '#059669' : '#dc2626'}">${accVal}%</span>
                    <div style="width:100%;background:#e2e8f0;height:6px;border-radius:3px;margin-top:4px;overflow:hidden;">
                        <div style="width:${accVal}%;background:${numAcc >= 70 ? '#22c55e' : '#ef4444'};height:100%;"></div>
                    </div>
                </td>
                <td style="font-weight:700;color:#64748b">85.0% - 90.0%</td>
                <td>${statusBadge}</td>
            </tr>
        `;
    }).join('');

    tbody.innerHTML += `
        <tr style="font-weight:800;background:#f8fafc;border-top:2.5px solid #cbd5e1;font-size:15px;">
            <td>Total (All 4 Sections Combined)</td>
            <td>100</td>
            <td>${totalAtt}</td>
            <td style="color:#059669">${totalCor}</td>
            <td style="color:#dc2626">${totalInc}</td>
            <td style="color:${Number(overallAcc) >= 70 ? '#059669' : '#dc2626'};font-size:17px;">${overallAcc}%</td>
            <td style="color:#64748b">88.0%</td>
            <td>${Number(overallAcc) >= 70 ? '<span class="speed-pill pill-fast">Healthy Precision</span>' : '<span class="speed-pill pill-slow">Heavy Leakage</span>'}</td>
        </tr>
    `;

    if (diag) {
        diag.innerHTML = `
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:18px; margin-top:14px;">
                <div style="padding:18px 22px; border-radius:12px; background:#fff1f2; border:1.5px solid #fecdd3;">
                    <div style="font-size:15.5px; font-weight:800; color:#9f1239; margin-bottom:8px;">⚠️ The Accuracy Hazard (Current Result)</div>
                    <p style="font-size:14px; color:#4c0519; margin:0; line-height:1.55;">
                        You attempted <strong>${totalAtt} questions</strong>, but <strong>${totalInc} attempts were wrong</strong>. Those mistakes resulted in a direct deduction penalty of <strong>-${(totalInc * 0.5).toFixed(2)} marks</strong>, eroding over half of your earned score!
                    </p>
                </div>
                <div style="padding:18px 22px; border-radius:12px; background:#ecfdf5; border:1.5px solid #a7f3d0;">
                    <div style="font-size:15.5px; font-weight:800; color:#065f46; margin-bottom:8px;">💡 High-Precision Strategy</div>
                    <p style="font-size:14px; color:#064e3b; margin:0; line-height:1.55;">
                        Toppers in competitive exams do not guess blindly. If you eliminate unverified guesses and only submit questions where your confidence is ≥80%, your net score immediately leaps forward because <strong>no negative marks are subtracted</strong>.
                    </p>
                </div>
            </div>
        `;
    }
}

// =============================================
// TAB 7: Negative Marking Analysis (Shows marks lost due to incorrect responses)
// =============================================
function renderNegativeMarkingTab() {
    const kpiWrap = document.getElementById('an-neg-kpis');
    const tbody = document.getElementById('an-neg-tbody');
    const simWrap = document.getElementById('an-neg-simulator');
    const palette = document.getElementById('an-neg-palette');
    if (!tbody) return;

    const wrongQs = questions.filter(q => q.selected !== null && q.selected !== q.correct);
    const correctCount = questions.filter(q => q.selected !== null && q.selected === q.correct).length;
    const totalDeducted = wrongQs.length * 0.5;
    const grossScore = correctCount * 2.0;
    const netScore = Number((grossScore - totalDeducted).toFixed(2));
    const lossRatio = grossScore > 0 ? ((totalDeducted / grossScore) * 100).toFixed(1) : '0.0';

    if (kpiWrap) {
        kpiWrap.innerHTML = `
            <div class="speed-kpi-card kpi-slow">
                <span class="kpi-label">Total Negative Penalty</span>
                <span class="kpi-num" style="color:#b91c1c">-${totalDeducted.toFixed(2)}</span>
                <span class="speed-pill pill-slow">Deducted from gross score</span>
            </div>
            <div class="speed-kpi-card kpi-fast">
                <span class="kpi-label">Gross Score (Zero Penalties)</span>
                <span class="kpi-num" style="color:#15803d">+${grossScore.toFixed(2)}</span>
                <span class="speed-pill pill-fast">From ${correctCount} correct answers</span>
            </div>
            <div class="speed-kpi-card kpi-normal">
                <span class="kpi-label">Net Final Awarded</span>
                <span class="kpi-num" style="color:#0369a1">${netScore.toFixed(2)}</span>
                <span class="speed-pill pill-normal">Gross - Penalty Deductions</span>
            </div>
            <div class="speed-kpi-card kpi-avg">
                <span class="kpi-label">Penalty-To-Gross Loss Ratio</span>
                <span class="kpi-num" style="color:#7c3aed">${lossRatio}%</span>
                <span class="speed-pill" style="background:#ede9fe;color:#6d28d9;border:1px solid #c4b5fd">Portion of Marks Erased</span>
            </div>
        `;
    }

    tbody.innerHTML = sectionMeta.map((sec, idx) => {
        const sq = questions.filter(q => q.sectionIndex === idx);
        const sqCor = sq.filter(q => q.selected !== null && q.selected === q.correct).length;
        const sqInc = sq.filter(q => q.selected !== null && q.selected !== q.correct).length;
        const secGross = sqCor * 2.0;
        const secDeduct = sqInc * 0.5;
        const secNet = (secGross - secDeduct).toFixed(2);
        const secRatio = secGross > 0 ? ((secDeduct / secGross) * 100).toFixed(1) : '0.0';

        return `
            <tr ${idx === currentAnalysisSection ? 'style="background:#fdf4ff;"' : ''}>
                <td><strong>${idx + 1}. ${sec.name}</strong></td>
                <td style="color:#dc2626;font-weight:800">${sqInc}</td>
                <td>-0.50</td>
                <td style="color:#dc2626;font-weight:800">-${secDeduct.toFixed(2)}</td>
                <td style="color:#059669;font-weight:700">+${secGross.toFixed(2)}</td>
                <td style="font-weight:800;color:${Number(secNet) >= 0 ? '#0f172a' : '#dc2626'}">${secNet}</td>
                <td><span class="speed-pill ${Number(secRatio) > 40 ? 'pill-slow' : 'pill-normal'}">${secRatio}%</span></td>
            </tr>
        `;
    }).join('');

    tbody.innerHTML += `
        <tr style="font-weight:800;background:#f8fafc;border-top:2.5px solid #cbd5e1;font-size:15px;">
            <td>Total Across All 4 Sections</td>
            <td style="color:#dc2626">${wrongQs.length}</td>
            <td>-0.50</td>
            <td style="color:#dc2626">-${totalDeducted.toFixed(2)}</td>
            <td style="color:#059669">+${grossScore.toFixed(2)}</td>
            <td style="font-size:17px;color:${netScore >= 0 ? '#0f172a' : '#dc2626'}">${netScore.toFixed(2)}</td>
            <td><span class="speed-pill pill-slow">${lossRatio}%</span></td>
        </tr>
    `;

    if (simWrap) {
        simWrap.innerHTML = `
            <div style="background:#f8fafc; border-radius:12px; padding:18px; border:1px solid #e2e8f0;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                    <span style="font-weight:700; color:#475569;">Actual Score (With Penalties):</span>
                    <span style="font-size:18px; font-weight:800; color:#dc2626;">${netScore.toFixed(2)} / 200</span>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                    <span style="font-weight:700; color:#475569;">Recoverable Penalty Marks:</span>
                    <span style="font-size:18px; font-weight:800; color:#059669;">+${totalDeducted.toFixed(2)}</span>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; padding-top:12px; border-top:2px solid #e2e8f0; margin-bottom:14px;">
                    <span style="font-weight:800; color:#0f172a;">Potential Score If Skipped Wrong Qs:</span>
                    <span style="font-size:22px; font-weight:800; color:#7c3aed;">${grossScore.toFixed(2)} / 200</span>
                </div>
                <button onclick="openNegativeQuestionsTab()" style="width:100%; padding:10px; background:#ef4444; color:#fff; border:none; border-radius:8px; font-size:14px; font-weight:700; cursor:pointer; box-shadow:0 2px 6px rgba(239,68,68,0.3);">
                    🔍 Review Negative Marked Questions in Dedicated Tab
                </button>
            </div>
        `;
    }

    if (palette) {
        if (wrongQs.length === 0) {
            palette.innerHTML = `<span style="color:#059669;font-weight:700;font-size:15px;">🎉 Outstanding! Zero incorrect responses in this mock test!</span>`;
        } else {
            palette.innerHTML = wrongQs.map(q => `
                <div class="an-q-box" style="background:#ef4444; width:auto; padding:0 10px; min-width:44px;" 
                     title="Q${q.id} (-0.50): Click to review mistake & solution" 
                     onclick="jumpToQuestionSolutions(${q.id})">
                    Q${q.id} <span style="font-size:10px; opacity:0.85; margin-left:3px;">-0.5</span>
                </div>
            `).join('');
        }
    }
}

// =============================================
// TAB 8: Attempt vs Skip Analysis (Compares attempted and unattempted questions)
// =============================================
function renderAttemptVsSkipTab() {
    const kpiWrap = document.getElementById('an-skip-kpis');
    const spectrum = document.getElementById('an-skip-spectrum');
    const tbody = document.getElementById('an-skip-tbody');
    if (!tbody) return;

    const totalAtt = questions.filter(q => q.selected !== null).length;
    const totalCor = questions.filter(q => q.selected !== null && q.selected === q.correct).length;
    const totalInc = questions.filter(q => q.selected !== null && q.selected !== q.correct).length;
    const totalUnseen = questions.filter(q => q.status === 'not-visited').length;
    const totalSkipped = Math.max(0, totalQ - totalAtt - totalUnseen);
    const attPct = ((totalAtt / totalQ) * 100).toFixed(1);
    const skipPct = (((totalSkipped + totalUnseen) / totalQ) * 100).toFixed(1);
    const yieldPct = totalAtt > 0 ? ((totalCor / totalAtt) * 100).toFixed(1) : '0.0';

    if (kpiWrap) {
        kpiWrap.innerHTML = `
            <div class="speed-kpi-card kpi-normal">
                <span class="kpi-label">Total Attempted</span>
                <span class="kpi-num" style="color:#0369a1">${totalAtt} <span style="font-size:16px;font-weight:600">/ 100 (${attPct}%)</span></span>
                <span class="speed-pill pill-normal">Active Exam Attempts</span>
            </div>
            <div class="speed-kpi-card kpi-avg">
                <span class="kpi-label">Skipped & Unvisited</span>
                <span class="kpi-num" style="color:#7c3aed">${totalSkipped + totalUnseen} <span style="font-size:16px;font-weight:600">/ 100 (${skipPct}%)</span></span>
                <span class="speed-pill" style="background:#ede9fe;color:#6d28d9;border:1px solid #c4b5fd">Zero Penalty Incurred</span>
            </div>
            <div class="speed-kpi-card ${Number(yieldPct) >= 70 ? 'kpi-fast' : 'kpi-slow'}">
                <span class="kpi-label">Attempt Productivity</span>
                <span class="kpi-num" style="color:${Number(yieldPct) >= 70 ? '#15803d' : '#b91c1c'}">${yieldPct}%</span>
                <span class="speed-pill ${Number(yieldPct) >= 70 ? 'pill-fast' : 'pill-slow'}">Correct Yield per Attempt</span>
            </div>
            <div class="speed-kpi-card kpi-slow">
                <span class="kpi-label">Missed Easy Opportunities</span>
                <span class="kpi-num" style="color:#b91c1c">${questions.filter(q => q.level === 'Easy' && q.selected === null).length} <span style="font-size:16px;font-weight:600">Easy Qs Skipped</span></span>
                <span class="speed-pill pill-slow">High-Yield Questions Left</span>
            </div>
        `;
    }

    if (spectrum) {
        const corWidth = (totalCor / totalQ) * 100;
        const incWidth = (totalInc / totalQ) * 100;
        const skpWidth = (totalSkipped / totalQ) * 100;
        const unsWidth = (totalUnseen / totalQ) * 100;

        spectrum.innerHTML = `
            <div style="display:flex; height:32px; border-radius:10px; overflow:hidden; box-shadow:0 2px 6px rgba(0,0,0,0.1); margin-bottom:12px;">
                <div style="width:${corWidth}%; background:#22c55e;" title="Correct Attempts: ${totalCor}%"></div>
                <div style="width:${incWidth}%; background:#ef4444;" title="Incorrect Attempts: ${totalInc}%"></div>
                <div style="width:${skpWidth}%; background:#f59e0b;" title="Skipped Questions: ${totalSkipped}%"></div>
                <div style="width:${unsWidth}%; background:#94a3b8;" title="Unvisited Questions: ${totalUnseen}%"></div>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:16px; font-size:13.5px; font-weight:600; color:#334155;">
                <span style="display:flex; align-items:center; gap:6px;"><span style="width:12px; height:12px; border-radius:3px; background:#22c55e;"></span> Correct Attempts: <strong>${totalCor}%</strong></span>
                <span style="display:flex; align-items:center; gap:6px;"><span style="width:12px; height:12px; border-radius:3px; background:#ef4444;"></span> Incorrect Attempts: <strong>${totalInc}%</strong></span>
                <span style="display:flex; align-items:center; gap:6px;"><span style="width:12px; height:12px; border-radius:3px; background:#f59e0b;"></span> Intentionally Skipped: <strong>${totalSkipped}%</strong></span>
                <span style="display:flex; align-items:center; gap:6px;"><span style="width:12px; height:12px; border-radius:3px; background:#94a3b8;"></span> Unvisited / Time Out: <strong>${totalUnseen}%</strong></span>
            </div>
        `;
    }

    tbody.innerHTML = sectionMeta.map((sec, idx) => {
        const sq = questions.filter(q => q.sectionIndex === idx);
        const att = sq.filter(q => q.selected !== null).length;
        const uns = sq.filter(q => q.status === 'not-visited').length;
        const skp = Math.max(0, sq.length - att - uns);
        const attRate = ((att / sq.length) * 100).toFixed(1);
        const skpRate = (((skp + uns) / sq.length) * 100).toFixed(1);
        let evalRating = '<span class="speed-pill pill-normal">Balanced Strategy</span>';
        if (Number(attRate) >= 70) evalRating = '<span class="speed-pill pill-slow">Aggressive Attempting</span>';
        else if (Number(attRate) < 30) evalRating = '<span class="speed-pill pill-avg">Conservative / Timed Out</span>';

        return `
            <tr ${idx === currentAnalysisSection ? 'style="background:#fdf4ff;"' : ''}>
                <td><strong>${idx + 1}. ${sec.name}</strong></td>
                <td>${sq.length}</td>
                <td><strong>${att}</strong></td>
                <td>${skp}</td>
                <td>${uns}</td>
                <td style="font-weight:800;color:#0369a1">${attRate}%</td>
                <td style="font-weight:700;color:#64748b">${skpRate}%</td>
                <td>${evalRating}</td>
            </tr>
        `;
    }).join('');
}

// =============================================
// TAB 9: Score Improvement Insights (Tracks progress across multiple mock tests)
// =============================================
function renderScoreImprovementTab() {
    const kpiWrap = document.getElementById('an-mock-growth-kpis');
    const tbody = document.getElementById('an-mock-history-tbody');
    const roadmap = document.getElementById('an-mock-roadmap');
    if (!tbody) return;

    const totalAtt = questions.filter(q => q.selected !== null).length;
    const totalCor = questions.filter(q => q.selected !== null && q.selected === q.correct).length;
    const totalInc = questions.filter(q => q.selected !== null && q.selected !== q.correct).length;
    const currentNet = Number((totalCor * 2.0 - totalInc * 0.5).toFixed(2));
    const currentAcc = totalAtt > 0 ? ((totalCor / totalAtt) * 100).toFixed(1) : '0.0';
    const cutoffScore = 65.00;
    const scoreGap = Number((cutoffScore - currentNet).toFixed(2));

    if (kpiWrap) {
        kpiWrap.innerHTML = `
            <div class="speed-kpi-card kpi-avg">
                <span class="kpi-label">Desired Exam Cutoff</span>
                <span class="kpi-num" style="color:#7c3aed">${cutoffScore.toFixed(2)}</span>
                <span class="speed-pill" style="background:#ede9fe;color:#6d28d9;border:1px solid #c4b5fd">Qualifying Benchmark</span>
            </div>
            <div class="speed-kpi-card ${currentNet >= cutoffScore ? 'kpi-fast' : 'kpi-slow'}">
                <span class="kpi-label">Current Cutoff Deficit</span>
                <span class="kpi-num" style="color:${currentNet >= cutoffScore ? '#15803d' : '#b91c1c'}">${currentNet >= cutoffScore ? 'Cleared! 🎉' : `-${scoreGap.toFixed(2)} Marks`}</span>
                <span class="speed-pill ${currentNet >= cutoffScore ? 'pill-fast' : 'pill-slow'}">${currentNet >= cutoffScore ? 'Cutoff Met' : 'Gap to Bridge'}</span>
            </div>
            <div class="speed-kpi-card kpi-normal">
                <span class="kpi-label">Next Target (Mock 2)</span>
                <span class="kpi-num" style="color:#0369a1">+35.00 <span style="font-size:16px;font-weight:600">Marks</span></span>
                <span class="speed-pill pill-normal">Revision Milestone</span>
            </div>
            <div class="speed-kpi-card kpi-fast">
                <span class="kpi-label">Estimated Practice Needed</span>
                <span class="kpi-num" style="color:#15803d">14 - 18 <span style="font-size:16px;font-weight:600">Hours</span></span>
                <span class="speed-pill pill-fast">Targeted Topic Drills</span>
            </div>
        `;
    }

    tbody.innerHTML = `
        <tr style="background:#fff1f2;">
            <td><strong>Mock Test 1 (Current Diagnostic)</strong></td>
            <td>${totalAtt} Qs</td>
            <td><strong style="color:${Number(currentAcc) >= 70 ? '#059669' : '#dc2626'}">${currentAcc}%</strong></td>
            <td style="color:#059669;font-weight:800">+${(totalCor * 2.0).toFixed(2)}</td>
            <td style="color:#dc2626;font-weight:800">-${(totalInc * 0.5).toFixed(2)}</td>
            <td><strong style="font-size:16px;color:${currentNet >= cutoffScore ? '#059669' : '#dc2626'}">${currentNet.toFixed(2)}</strong></td>
            <td><span class="speed-pill pill-slow">Below Cutoff</span></td>
        </tr>
        <tr>
            <td><strong>Mock Test 2 (Projected Revision Stage)</strong></td>
            <td>38 Qs</td>
            <td><strong style="color:#059669">68.4%</strong></td>
            <td style="color:#059669;font-weight:800">+52.00</td>
            <td style="color:#dc2626;font-weight:800">-6.00</td>
            <td><strong style="font-size:16px;color:#0369a1">+46.00</strong></td>
            <td><span class="speed-pill pill-normal">Approaching Cutoff</span></td>
        </tr>
        <tr style="background:#f0fdf4;">
            <td><strong>Mock Test 3 (Final Readiness Target)</strong></td>
            <td>46 Qs</td>
            <td><strong style="color:#059669">84.8%</strong></td>
            <td style="color:#059669;font-weight:800">+78.00</td>
            <td style="color:#dc2626;font-weight:800">-3.50</td>
            <td><strong style="font-size:17px;color:#059669">+74.50</strong></td>
            <td><span class="speed-pill pill-fast">Cutoff Cleared! ✅</span></td>
        </tr>
    `;

    if (roadmap) {
        roadmap.innerHTML = `
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:16px; margin-top:14px;">
                <div style="padding:18px; border-radius:12px; background:#fff; border:1.5px solid #e2e8f0; box-shadow:0 2px 8px rgba(0,0,0,0.04);">
                    <div style="font-size:13px; font-weight:800; color:#7c3aed; text-transform:uppercase; letter-spacing:0.5px;">Phase 1: Days 1 to 4</div>
                    <div style="font-size:16px; font-weight:800; color:#0f172a; margin:4px 0 8px;">Eliminate Negative Penalties</div>
                    <p style="font-size:13.5px; color:#64748b; line-height:1.5; margin:0;">
                        Stop all 50/50 guesses. Cutting ${totalInc} wrong guesses to zero immediately saves <strong>+${(totalInc * 0.5).toFixed(2)} marks</strong> with zero extra studying.
                    </p>
                </div>
                <div style="padding:18px; border-radius:12px; background:#fff; border:1.5px solid #e2e8f0; box-shadow:0 2px 8px rgba(0,0,0,0.04);">
                    <div style="font-size:13px; font-weight:800; color:#7c3aed; text-transform:uppercase; letter-spacing:0.5px;">Phase 2: Days 5 to 9</div>
                    <div style="font-size:16px; font-weight:800; color:#0f172a; margin:4px 0 8px;">Harvest Easy Question Bank</div>
                    <p style="font-size:13.5px; color:#64748b; line-height:1.5; margin:0;">
                        Ensure every Easy-level question across all 4 sections is attempted. Solving 15 more easy questions adds <strong>+30.00 marks</strong> directly to your score.
                    </p>
                </div>
                <div style="padding:18px; border-radius:12px; background:#fff; border:1.5px solid #e2e8f0; box-shadow:0 2px 8px rgba(0,0,0,0.04);">
                    <div style="font-size:13px; font-weight:800; color:#7c3aed; text-transform:uppercase; letter-spacing:0.5px;">Phase 3: Days 10 to 14</div>
                    <div style="font-size:16px; font-weight:800; color:#0f172a; margin:4px 0 8px;">Speed Optimization & Re-Test</div>
                    <p style="font-size:13.5px; color:#64748b; line-height:1.5; margin:0;">
                        Run timed 20-minute sectional speed drills to bring average question solving time down to 45 seconds, pushing your final score past <strong>70+ marks</strong>.
                    </p>
                </div>
            </div>
        `;
    }
}

// =============================================
// TAB 10: Smart Practice Recommendations (Suggests topics and questions to practice next)
// =============================================
function renderSmartPracticeTab() {
    const prioritiesWrap = document.getElementById('an-smart-priorities');
    const tbody = document.getElementById('an-smart-practice-tbody');
    if (!tbody) return;

    // Collect topics across all 4 sections
    let allTopics = [];
    sectionMeta.forEach((sec, sIdx) => {
        const topList = getTopicData(sIdx);
        topList.forEach(t => {
            allTopics.push({ ...t, sectionIndex: sIdx, sectionName: sec.name });
        });
    });

    // Sort by most errors first
    allTopics.sort((a, b) => b.incorrect - a.incorrect);
    const topPriorities = allTopics.slice(0, 3);

    if (prioritiesWrap) {
        prioritiesWrap.innerHTML = topPriorities.map((t, idx) => `
            <div style="background:#ffffff; border-radius:14px; padding:20px; border:1.5px solid #e2e8f0; box-shadow:0 4px 12px rgba(0,0,0,0.04);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span style="font-size:12px; font-weight:800; background:#fef2f2; color:#dc2626; padding:3px 10px; border-radius:12px; border:1px solid #fecaca;">
                        Priority #${idx + 1} High ROI
                    </span>
                    <span style="font-size:13px; font-weight:700; color:#7c3aed;">${t.sectionName}</span>
                </div>
                <div style="font-size:17px; font-weight:800; color:#0f172a; margin-bottom:6px;">${t.name}</div>
                <p style="font-size:13.5px; color:#64748b; margin-bottom:14px; line-height:1.45;">
                    You answered <strong>${t.incorrect} question${t.incorrect !== 1 ? 's' : ''} wrong</strong> in this topic. Mastering this concept will yield an immediate <strong>+${(t.incorrect * 2.5).toFixed(1)} marks turnaround</strong>.
                </p>
                <button onclick="alert('Launching practice drill: ' + '${t.name}')" style="width:100%; padding:9px; background:#7c3aed; color:#fff; border:none; border-radius:8px; font-size:13.5px; font-weight:700; cursor:pointer;">
                    ⚡ Practice 15 Questions in ${t.name}
                </button>
            </div>
        `).join('');
    }

    tbody.innerHTML = allTopics.slice(0, 8).map(t => {
        const potentialGain = (t.incorrect * 2.5).toFixed(1);
        return `
            <tr>
                <td><strong>${t.name}</strong></td>
                <td><span style="color:#64748b;font-weight:600;">${t.sectionName}</span></td>
                <td style="color:#dc2626;font-weight:800">${t.incorrect} Mistakes</td>
                <td style="color:#059669;font-weight:800">+${potentialGain} Marks</td>
                <td>20 Questions High-Yield Drill</td>
                <td>
                    <button onclick="alert('Practice Drill: ' + '${t.name}')" style="padding:6px 14px; border:1.5px solid #7c3aed; border-radius:6px; background:#fff; color:#7c3aed; font-size:12.5px; font-weight:700; cursor:pointer;">
                        Start Drill →
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// =============================================
// TAB 11: Rank & Percentile Analysis (Shows relative performance when comparison data is available)
// =============================================
function renderRankPercentileTab() {
    const kpiWrap = document.getElementById('an-rank-kpis');
    const spectrum = document.getElementById('an-rank-spectrum');
    const tbody = document.getElementById('an-rank-tbody');
    if (!tbody) return;

    const {
        totalAttempted: totalAtt,
        correctCount: totalCor,
        incorrectCount: totalInc,
        netScore,
        accuracy,
        percentileValue,
        percentile,
        rank
    } = computeExamScoreMetrics();

    if (kpiWrap) {
        kpiWrap.innerHTML = `
            <div class="speed-kpi-card kpi-normal">
                <span class="kpi-label">Estimated All-India Rank</span>
                <span class="kpi-num" style="color:#0369a1">#${rank} <span style="font-size:16px;font-weight:600">/ 2,500</span></span>
                <span class="speed-pill pill-normal">Based on 2,500 test takers</span>
            </div>
            <div class="speed-kpi-card ${percentileValue >= 75 ? 'kpi-fast' : 'kpi-slow'}">
                <span class="kpi-label">Your Percentile</span>
                <span class="kpi-num" style="color:${percentileValue >= 75 ? '#15803d' : '#b91c1c'}">${percentile}%ile</span>
                <span class="speed-pill ${percentileValue >= 75 ? 'pill-fast' : 'pill-slow'}">Better than ${percentile}% candidates</span>
            </div>
            <div class="speed-kpi-card kpi-avg">
                <span class="kpi-label">Cutoff Percentile Threshold</span>
                <span class="kpi-num" style="color:#7c3aed">78.5%ile</span>
                <span class="speed-pill" style="background:#ede9fe;color:#6d28d9;border:1px solid #c4b5fd">Cutoff Score: 65.00</span>
            </div>
            <div class="speed-kpi-card kpi-fast">
                <span class="kpi-label">Exam Topper Score</span>
                <span class="kpi-num" style="color:#15803d">94.00 <span style="font-size:16px;font-weight:600">/ 200</span></span>
                <span class="speed-pill pill-fast">99.8% Percentile Benchmark</span>
            </div>
        `;
    }

    if (spectrum) {
        spectrum.innerHTML = `
            <div style="background:#f8fafc; border-radius:14px; padding:20px; border:1px solid #e2e8f0;">
                <div style="font-size:15px; font-weight:800; color:#0f172a; margin-bottom:12px;">Candidate Performance Spectrum (2,500 Aspirants)</div>
                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:14px;">
                    <div style="padding:14px; border-radius:10px; background:#fff; border:1.5px solid #22c55e;">
                        <div style="font-size:12px; font-weight:800; color:#15803d;">Top 5% (Topper Tier)</div>
                        <div style="font-size:20px; font-weight:800; color:#0f172a; margin:4px 0;">85 - 100 Marks</div>
                        <div style="font-size:12.5px; color:#64748b;">95%+ Percentile • Top 125</div>
                    </div>
                    <div style="padding:14px; border-radius:10px; background:#fff; border:1.5px solid #3b82f6;">
                        <div style="font-size:12px; font-weight:800; color:#1d4ed8;">Cutoff Qualifier Tier</div>
                        <div style="font-size:20px; font-weight:800; color:#0f172a; margin:4px 0;">65 - 84.5 Marks</div>
                        <div style="font-size:12.5px; color:#64748b;">78% - 94% Percentile</div>
                    </div>
                    <div style="padding:14px; border-radius:10px; background:#fff; border:1.5px solid #f59e0b;">
                        <div style="font-size:12px; font-weight:800; color:#b45309;">Average Aspirant Tier</div>
                        <div style="font-size:20px; font-weight:800; color:#0f172a; margin:4px 0;">45 - 64.5 Marks</div>
                        <div style="font-size:12.5px; color:#64748b;">50% - 77% Percentile</div>
                    </div>
                    <div style="padding:14px; border-radius:10px; background:#fff; border:1.5px solid #ef4444;">
                        <div style="font-size:12px; font-weight:800; color:#b91c1c;">Foundation Tier (You Are Here)</div>
                        <div style="font-size:20px; font-weight:800; color:#dc2626; margin:4px 0;">${netScore.toFixed(2)} Marks</div>
                        <div style="font-size:12.5px; color:#64748b;">${percentile}% Percentile • Rank #${rank}</div>
                    </div>
                </div>
            </div>
        `;
    }

    tbody.innerHTML = `
        <tr>
            <td><strong>Net Awarded Marks</strong></td>
            <td><strong style="color:${netScore >= 65 ? '#059669' : '#dc2626'}">${netScore.toFixed(2)} / 200</strong></td>
            <td>52.50 / 200</td>
            <td style="color:#059669;font-weight:800">94.00 / 200</td>
            <td style="color:#dc2626;font-weight:800">-${(94.00 - netScore).toFixed(2)} Marks</td>
        </tr>
        <tr>
            <td><strong>Total Questions Attempted</strong></td>
            <td><strong>${totalAtt} / 100</strong></td>
            <td>58 / 100</td>
            <td style="color:#059669;font-weight:800">62 / 100</td>
            <td style="color:#64748b">${62 - totalAtt} Attempts</td>
        </tr>
        <tr>
            <td><strong>Overall Accuracy Rate</strong></td>
            <td><strong style="color:${Number(accuracy) >= 70 ? '#059669' : '#dc2626'}">${accuracy}%</strong></td>
            <td>71.5%</td>
            <td style="color:#059669;font-weight:800">92.0%</td>
            <td style="color:#dc2626;font-weight:800">-${(92.0 - Number(accuracy)).toFixed(1)}%</td>
        </tr>
        <tr>
            <td><strong>Negative Marks Penalty</strong></td>
            <td><strong style="color:#dc2626">-${(totalInc * 0.5).toFixed(2)}</strong></td>
            <td>-4.50</td>
            <td style="color:#059669;font-weight:800">-1.50</td>
            <td style="color:#dc2626;font-weight:800">+${((totalInc * 0.5) - 1.50).toFixed(2)} Extra Loss</td>
        </tr>
    `;
}

// =============================================
// TAB 12: Time-Wasting Questions (Identifies questions that consumed excessive time relative to the marks earned)
// =============================================
function renderTimeWastingTab() {
    const kpiWrap = document.getElementById('an-waste-kpis');
    const tbody = document.getElementById('an-waste-tbody');
    const rules = document.getElementById('an-waste-rules');
    if (!tbody) return;

    // Filter questions that consumed excessive time (>30 seconds) but yielded zero or negative marks
    const trapQs = questions.filter(q => {
        const isIneffective = (q.selected === null) || (q.selected !== q.correct);
        return isIneffective && (q.timeTaken || 0) >= 30;
    }).sort((a, b) => (b.timeTaken || 0) - (a.timeTaken || 0));

    // If few, expand to all questions that were wrong or skipped
    const displayList = trapQs.length >= 3 ? trapQs : questions.filter(q => q.selected !== null && q.selected !== q.correct).slice(0, 10);
    const totalWastedSec = displayList.reduce((acc, q) => acc + (q.timeTaken || 0), 0);
    const avgWasted = displayList.length > 0 ? Math.round(totalWastedSec / displayList.length) : 0;
    const oppQs = (totalWastedSec / 45).toFixed(1);

    if (kpiWrap) {
        kpiWrap.innerHTML = `
            <div class="speed-kpi-card kpi-slow">
                <span class="kpi-label">Total Time Sunk in Traps</span>
                <span class="kpi-num" style="color:#b91c1c">${formatClockShort(totalWastedSec)}</span>
                <span class="speed-pill pill-slow">Spent on 0-yield questions</span>
            </div>
            <div class="speed-kpi-card kpi-avg">
                <span class="kpi-label">Time-Trap Questions Count</span>
                <span class="kpi-num" style="color:#7c3aed">${displayList.length} <span style="font-size:16px;font-weight:600">Questions</span></span>
                <span class="speed-pill" style="background:#ede9fe;color:#6d28d9;border:1px solid #c4b5fd">High-time, zero-mark traps</span>
            </div>
            <div class="speed-kpi-card kpi-normal">
                <span class="kpi-label">Average Time per Trap</span>
                <span class="kpi-num" style="color:#0369a1">${avgWasted}s <span style="font-size:16px;font-weight:600">/ Question</span></span>
                <span class="speed-pill pill-normal">Benchmark: ≤ 30s</span>
            </div>
            <div class="speed-kpi-card kpi-fast">
                <span class="kpi-label">Lost Opportunity Cost</span>
                <span class="kpi-num" style="color:#15803d">~${oppQs} <span style="font-size:16px;font-weight:600">Easy Qs</span></span>
                <span class="speed-pill pill-fast">Could have been solved</span>
            </div>
        `;
    }

    if (displayList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:20px;color:#059669;font-weight:700;">🎉 No time-wasting trap questions detected! Superb pace discipline.</td></tr>`;
    } else {
        tbody.innerHTML = displayList.map(q => {
            const isWrong = q.selected !== null && q.selected !== q.correct;
            const outcomeBadge = isWrong 
                ? '<span class="speed-pill pill-slow">Wrong (-0.50)</span>' 
                : '<span class="speed-pill pill-avg">Skipped (0)</span>';
            const marksLost = isWrong ? '-0.50 Marks' : '0 Marks (+Time Lost)';
            const timeVal = q.timeTaken || 0;
            const bench = q.level === 'Easy' ? 25 : q.level === 'Moderate' ? 45 : 70;
            const excess = Math.max(0, timeVal - bench);
            const severity = timeVal >= 60 ? '<span class="speed-pill pill-slow">Severe Trap</span>' : '<span class="speed-pill pill-normal">Moderate Drag</span>';

            return `
                <tr>
                    <td><strong class="speed-q-badge" onclick="jumpToQuestionSolutions(${q.id})">Q${q.id}</strong></td>
                    <td><strong>${q.sectionName}</strong></td>
                    <td><span class="speed-pill ${q.level === 'Easy' ? 'pill-fast' : q.level === 'Moderate' ? 'pill-normal' : 'pill-slow'}">${q.level}</span></td>
                    <td style="color:#dc2626;font-weight:800">${timeVal}s</td>
                    <td style="color:#64748b;font-weight:700">${bench}s</td>
                    <td><strong style="color:#dc2626">+${excess}s</strong></td>
                    <td>${outcomeBadge}</td>
                    <td>${severity}</td>
                    <td>
                        <button onclick="jumpToQuestionSolutions(${q.id})" style="padding:6px 14px; background:#7c3aed; color:#fff; border:none; border-radius:6px; font-size:12.5px; font-weight:700; cursor:pointer;">
                            View Solution →
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    if (rules) {
        rules.innerHTML = `
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:16px; margin-top:14px;">
                <div style="padding:16px 20px; border-radius:12px; background:#fff; border:1.5px solid #e2e8f0;">
                    <div style="font-size:15px; font-weight:800; color:#7c3aed; margin-bottom:6px;">Rule 1: The 30-Second Triage</div>
                    <p style="font-size:13.5px; color:#475569; margin:0; line-height:1.5;">
                        If you have read a question for 30 seconds and still do not see the clear mathematical step or logic path, skip immediately. Never linger hoping inspiration will strike.
                    </p>
                </div>
                <div style="padding:16px 20px; border-radius:12px; background:#fff; border:1.5px solid #e2e8f0;">
                    <div style="font-size:15px; font-weight:800; color:#7c3aed; margin-bottom:6px;">Rule 2: Never Dig Sunk Costs</div>
                    <p style="font-size:13.5px; color:#475569; margin:0; line-height:1.5;">
                        Spent 60 seconds on a puzzle and options don't match? Cut your losses immediately! Spending another 2 minutes to "save" that question will cost you 4 easy questions down the line.
                    </p>
                </div>
            </div>
        `;
    }
}