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
    '#screen-exam .q-passage-pane, ' +
    '#screen-exam .q-question-pane, ' +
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
const DEFAULT_SECTION_META = [
    { name: 'General Intelligence and Reasoning', total: 25, durationMin: 15, marksPerQuestion: 2, negativeMarks: 0.5, cutoff: 12 },
    { name: 'General Awareness', total: 25, durationMin: 15, marksPerQuestion: 2, negativeMarks: 0.5, cutoff: 10 },
    { name: 'Quantitative Aptitude', total: 25, durationMin: 15, marksPerQuestion: 2, negativeMarks: 0.5, cutoff: 6 },
    { name: 'English Comprehension', total: 25, durationMin: 15, marksPerQuestion: 2, negativeMarks: 0.5, cutoff: 7 }
];

let sectionMeta = DEFAULT_SECTION_META.map(s => ({ ...s }));
let totalQ = 100;
let activePaperId = 'ssc-selection-post';
let customLoadedPaperPayload = null;
let activePaperMeta = {
    id: 'ssc-selection-post',
    title: 'SSC Selection Post Phase 14 Mock Test - 1',
    subtitle: 'SSC Selection Post Phase 14 • Tier-1 Mock Exam 01 • Reg ID: SSC-2026-98124',
    totalQ: 100,
    maxMarks: 200,
    durationSeconds: 60 * 60,
    cutoffScore: 65,
    topperScore: 156,
    defaultPositiveMark: 2,
    defaultNegativeMark: 0.5,
    isDefaultBuiltin: true,
    detectionStats: null
};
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
        },
        {
            passageId: 's3-rc-microforest',
            textEn: "According to the passage, how do urban micro-forests differ structurally from conventional ornamental parks?",
            textHi: "गद्यांश के अनुसार, शहरी सूक्ष्म-वन (micro-forests) पारंपरिक सजावटी पार्कों से संरचनात्मक रूप से किस प्रकार भिन्न होते हैं?",
            optionsEn: [
                "They rely exclusively on deep borewell irrigation year-round",
                "They densely layer multiple tiers of native species per square meter",
                "They require concrete retaining walls to block stormwater",
                "They replace large watershed reserves outside city limits"
            ],
            optionsHi: [
                "वे पूरे वर्ष केवल गहरे बोरवेल की सिंचाई पर निर्भर रहते हैं",
                "वे प्रति वर्ग मीटर देशी प्रजातियों की कई परतों को घने रूप में उगाते हैं",
                "उन्हें वर्षा जल रोकने के लिए कंक्रीट की दीवारों की आवश्यकता होती है",
                "वे शहर की सीमा से बाहर बड़े जलग्रहण क्षेत्रों का स्थान ले लेते हैं"
            ],
            correct: 1,
            expEn: "Paragraph 1 explicitly contrasts micro-forests with manicured ornamental parks, noting that micro-forests plant three to five indigenous saplings per square meter across four canopy layers.",
            expHi: "पहले अनुच्छेद में बताया गया है कि सूक्ष्म-वन सजावटी पार्कों के विपरीत प्रति वर्ग मीटर 3 से 5 देशी पौधे चार कैनोपी परतों में घने रूप में लगाते हैं।"
        },
        {
            passageId: 's3-rc-microforest',
            textEn: "What factor did researchers identify as sharply reducing sapling survival in arid wards?",
            textHi: "शुष्क क्षेत्रों में पौधों के जीवित रहने की दर में भारी गिरावट के लिए शोधकर्ताओं ने किन कारणों की पहचान की?",
            optionsEn: [
                "Constructing micro-forests near transit hubs and schools",
                "Using porous humus-rich beds instead of asphalt plazas",
                "Poor species selection and omitting first-year mulching",
                "Limiting planting density to fewer than five layers"
            ],
            optionsHi: [
                "परिवहन केंद्रों और स्कूलों के पास सूक्ष्म-वन विकसित करना",
                "डामर के मैदानों के बजाय छिद्रयुक्त ह्यूमस-युक्त क्यारियाँ बनाना",
                "प्रजातियों का गलत चयन और पहले वर्ष मल्चिंग (mulching) की उपेक्षा",
                "रोपण घनत्व को पाँच से कम परतों तक सीमित रखना"
            ],
            correct: 2,
            expEn: "Paragraph 2 states that researchers cautioned that improper species selection or neglecting first-year mulching nearly halved survival rates in arid wards.",
            expHi: "दूसरे अनुच्छेद के अनुसार, प्रजातियों के अनुचित चयन और पहले वर्ष की मल्चिंग की उपेक्षा से शुष्क क्षेत्रों में पौधों की उत्तरजीविता लगभग आधी हो गई।"
        },
        {
            passageId: 's3-rc-microforest',
            textEn: "What primary strategic role do planners recommend for urban micro-forests?",
            textHi: "नियोजक शहरी सूक्ष्म-वनों के लिए किस प्रमुख रणनीतिक भूमिका की सिफारिश करते हैं?",
            optionsEn: [
                "Acting as connected stepping-stone green corridors across urban nodes",
                "Serving as commercial timber plots within industrial zones",
                "Replacing all municipal storm drains before monsoon season",
                "Eliminating ornamental trees from public institutions altogether"
            ],
            optionsHi: [
                "शहरी केंद्रों के बीच आपस में जुड़े हरित गलियारों (stepping-stone corridors) के रूप में कार्य करना",
                "औद्योगिक क्षेत्रों में व्यावसायिक इमारती लकड़ी के भूखंडों के रूप में कार्य करना",
                "मानसून से पहले सभी नगर निगम नालों को पूरी तरह बदल देना",
                "सार्वजनिक संस्थानों से सजावटी पेड़ों को पूरी तरह समाप्त करना"
            ],
            correct: 0,
            expEn: "Paragraph 3 explains that micro-forests work best as interconnected stepping-stone corridors linking schools, transit hubs, and storm drains rather than replacing large reserves.",
            expHi: "तीसरे अनुच्छेद के अनुसार, सूक्ष्म-वन बड़े जलग्रहण क्षेत्रों का विकल्प बनने के बजाय स्कूलों, परिवहन केंद्रों और नालों को जोड़ने वाले हरित गलियारों के रूप में सर्वोत्तम कार्य करते हैं।"
        }
    ]
};

const PASSAGE_BANK = {
    's0-family-puzzle': {
        en: `
            <p class="q-passage-lead">Study the following information carefully and answer the given questions.</p>
            <p>Eight persons — I, J, K, L, M, N, O and P — belong to a three-generation family and were born on the same date and month of different years: 1976, 1983, 1989, 1990, 1997, 2004, 2010 and 2018. They like different animals: Cat, Horse, Dog, Bat, Rat, Pig, Cow and Zebra. All ages are calculated with respect to the base year <b>2026</b>.</p>
            <p class="q-passage-note"><b>Note:</b> In a married couple, the husband is older than his wife.</p>
            <p>L was born in 1976, likes Zebra, and has three children — N, K and J. M likes Bat and is the granddaughter of I, who likes Horse. O's age is a prime number less than 35 and she is immediately younger than her husband K, whose age is a perfect square. K likes Rat and was born immediately after his unmarried elder brother N, who likes Dog.</p>
            <p>Only two persons are younger than J, who likes Cat. The difference between the ages of I and O is 14 years. O is the daughter-in-law of L and the mother of M and P. P likes Cow and is the youngest person in the family. J and N are siblings of K.</p>
        `,
        hi: `
            <p class="q-passage-lead">निम्नलिखित जानकारी का ध्यानपूर्वक अध्ययन करें और दिए गए प्रश्नों के उत्तर दें।</p>
            <p>आठ व्यक्ति — I, J, K, L, M, N, O और P — एक तीन पीढ़ियों वाले परिवार से संबंधित हैं और अलग-अलग वर्षों (1976, 1983, 1989, 1990, 1997, 2004, 2010 और 2018) की एक ही तारीख व महीने में पैदा हुए थे। उन्हें अलग-अलग जानवर (बिल्ली, घोड़ा, कुत्ता, चमगादड़, चूहा, सूअर, गाय और ज़ेबरा) पसंद हैं। सभी आयु की गणना आधार वर्ष <b>2026</b> के सापेक्ष की गई है।</p>
            <p class="q-passage-note"><b>नोट:</b> विवाहित जोड़े में पति अपनी पत्नी से बड़ा है।</p>
            <p>L का जन्म 1976 में हुआ, उसे ज़ेबरा पसंद है, और उसकी तीन संतानें N, K व J हैं। M को चमगादड़ पसंद है और वह I की पोती है, जिसे घोड़ा पसंद है। O की आयु 35 से कम एक अभाज्य संख्या है और वह अपने पति K से ठीक छोटी है, जिसकी आयु एक पूर्ण वर्ग है। K को चूहा पसंद है और वह अपने अविवाहित बड़े भाई N (जिसे कुत्ता पसंद है) के ठीक बाद पैदा हुआ।</p>
            <p>केवल दो व्यक्ति J से छोटे हैं, जिसे बिल्ली पसंद है। I और O की आयु का अंतर 14 वर्ष है। O, L की बहू है और M व P की माँ है। P को गाय पसंद है और वह परिवार में सबसे छोटा है।</p>
        `
    },
    's0-dir-diag': {
        en: `
            <p class="q-passage-lead">Study the direction diagram carefully and answer the question below.</p>
            <p>Point A marks the starting position of a traveler. The solid directional path shows successive orthogonal turns from A through Points B, C, and D to destination Point E, while the dashed triangle marks the horizontal and vertical offsets between A and E.</p>
            <div class="q-diagram-box">
                <svg class="exam-diag-svg" viewBox="0 0 430 250" role="img" aria-label="Direction path diagram from Point A to Point E">
                    <defs>
                        <marker id="dir-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                            <path d="M 0 1.5 L 9 5 L 0 8.5 z" class="diag-arrow-head"></path>
                        </marker>
                    </defs>
                    <!-- Orthogonal offset helper triangle (A to X to E) -->
                    <line x1="56" y1="204" x2="356" y2="204" class="diag-dashed" />
                    <line x1="356" y1="204" x2="356" y2="114" class="diag-dashed" />
                    <line x1="56" y1="204" x2="356" y2="114" class="diag-hypotenuse" />
                    <!-- Main route: A(56,204) -> B(206,204) -> C(206,44) -> D(356,44) -> E(356,114) -->
                    <line x1="56" y1="204" x2="199" y2="204" class="diag-path" marker-end="url(#dir-arrow)" />
                    <line x1="206" y1="204" x2="206" y2="51" class="diag-path" marker-end="url(#dir-arrow)" />
                    <line x1="206" y1="44" x2="349" y2="44" class="diag-path" marker-end="url(#dir-arrow)" />
                    <line x1="356" y1="44" x2="356" y2="107" class="diag-path" marker-end="url(#dir-arrow)" />
                    <!-- Nodes -->
                    <circle cx="56" cy="204" r="5" class="diag-node diag-node-start" />
                    <circle cx="206" cy="204" r="4.5" class="diag-node" />
                    <circle cx="206" cy="44" r="4.5" class="diag-node" />
                    <circle cx="356" cy="44" r="4.5" class="diag-node" />
                    <circle cx="356" cy="114" r="5" class="diag-node diag-node-end" />
                    <!-- Vertex Labels -->
                    <text x="56" y="224" text-anchor="middle" class="diag-label">A (Start)</text>
                    <text x="206" y="224" text-anchor="middle" class="diag-label">B</text>
                    <text x="192" y="34" class="diag-label">C</text>
                    <text x="364" y="42" class="diag-label">D</text>
                    <text x="366" y="119" class="diag-label">E (End)</text>
                    <!-- Distance annotations -->
                    <text x="131" y="220" text-anchor="middle" class="diag-dim">6 m East</text>
                    <text x="194" y="128" text-anchor="end" class="diag-dim">8 m North</text>
                    <text x="281" y="33" text-anchor="middle" class="diag-dim">6 m East</text>
                    <text x="368" y="81" class="diag-dim">3 m South</text>
                    <text x="281" y="220" text-anchor="middle" class="diag-dim-muted">6 m</text>
                    <text x="368" y="164" class="diag-dim-muted">5 m</text>
                </svg>
                <div class="q-diagram-caption">
                    <span class="diag-key"><span class="diag-key-solid"></span> Actual Travelled Path (A → B → C → D → E)</span>
                    <span class="diag-key"><span class="diag-key-dash"></span> Shortest Displacement AE</span>
                </div>
            </div>
        `,
        hi: `
            <p class="q-passage-lead">नीचे दिए गए दिशा आरेख का ध्यानपूर्वक अध्ययन करें और प्रश्न का उत्तर दें।</p>
            <p>बिंदु A एक यात्री का प्रारंभिक स्थान है। ठोस रेखा A से B, C और D होते हुए अंतिम बिंदु E तक तय किए गए मार्ग को दर्शाती है, जबकि बिंदीदार रेखाएं A और E के बीच क्षैतिज तथा ऊर्ध्वाधर विस्थापन को दर्शाती हैं।</p>
            <div class="q-diagram-box">
                <svg class="exam-diag-svg" viewBox="0 0 430 250" role="img" aria-label="बिंदु A से बिंदु E का दिशा आरेख">
                    <defs>
                        <marker id="dir-arrow-hi" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                            <path d="M 0 1.5 L 9 5 L 0 8.5 z" class="diag-arrow-head"></path>
                        </marker>
                    </defs>
                    <line x1="56" y1="204" x2="356" y2="204" class="diag-dashed" />
                    <line x1="356" y1="204" x2="356" y2="114" class="diag-dashed" />
                    <line x1="56" y1="204" x2="356" y2="114" class="diag-hypotenuse" />
                    <line x1="56" y1="204" x2="199" y2="204" class="diag-path" marker-end="url(#dir-arrow-hi)" />
                    <line x1="206" y1="204" x2="206" y2="51" class="diag-path" marker-end="url(#dir-arrow-hi)" />
                    <line x1="206" y1="44" x2="349" y2="44" class="diag-path" marker-end="url(#dir-arrow-hi)" />
                    <line x1="356" y1="44" x2="356" y2="107" class="diag-path" marker-end="url(#dir-arrow-hi)" />
                    <circle cx="56" cy="204" r="5" class="diag-node diag-node-start" />
                    <circle cx="206" cy="204" r="4.5" class="diag-node" />
                    <circle cx="206" cy="44" r="4.5" class="diag-node" />
                    <circle cx="356" cy="44" r="4.5" class="diag-node" />
                    <circle cx="356" cy="114" r="5" class="diag-node diag-node-end" />
                    <text x="56" y="224" text-anchor="middle" class="diag-label">A (प्रारंभ)</text>
                    <text x="206" y="224" text-anchor="middle" class="diag-label">B</text>
                    <text x="192" y="34" class="diag-label">C</text>
                    <text x="364" y="42" class="diag-label">D</text>
                    <text x="364" y="119" class="diag-label">E (अंत)</text>
                    <text x="131" y="220" text-anchor="middle" class="diag-dim">6 मी. पूर्व</text>
                    <text x="194" y="128" text-anchor="end" class="diag-dim">8 मी. उत्तर</text>
                    <text x="281" y="33" text-anchor="middle" class="diag-dim">6 मी. पूर्व</text>
                    <text x="366" y="81" class="diag-dim">3 मी. दक्षिण</text>
                    <text x="281" y="220" text-anchor="middle" class="diag-dim-muted">6 मी.</text>
                    <text x="366" y="164" class="diag-dim-muted">5 मी.</text>
                </svg>
                <div class="q-diagram-caption">
                    <span class="diag-key"><span class="diag-key-solid"></span> तय किया गया मार्ग (A → B → C → D → E)</span>
                    <span class="diag-key"><span class="diag-key-dash"></span> न्यूनतम दूरी AE</span>
                </div>
            </div>
        `
    },
    's2-di-schools': {
        en: `
            <p class="q-passage-lead">Read the following information carefully and answer the questions based on it.</p>
            <p>The bar graph given below shows the percentage distribution of the total number of students (boys + girls) appearing in an examination from schools P, Q, R and S out of the total number of students appearing from all four schools together. It also shows the percentage of the number of students (boys + girls) passed out of the total number of students appearing in the examination from each school.</p>
            <div class="q-diagram-box q-di-chart-box">
                <svg class="exam-di-svg" viewBox="0 0 500 260" role="img" aria-label="Grouped Bar Graph showing Appeared and Passed percentages for Schools P, Q, R and S">
                    <!-- Grid Lines (0% at y=214, 80% at y=34 -> 180px height => 2.25px per 1%) -->
                    <line x1="68" y1="34" x2="478" y2="34" class="di-grid" />
                    <line x1="68" y1="79" x2="478" y2="79" class="di-grid" />
                    <line x1="68" y1="124" x2="478" y2="124" class="di-grid" />
                    <line x1="68" y1="169" x2="478" y2="169" class="di-grid" />
                    <line x1="68" y1="214" x2="478" y2="214" class="di-axis" />
                    <!-- Y-Axis Labels -->
                    <text x="60" y="38" text-anchor="end" class="di-tick">80.00%</text>
                    <text x="60" y="83" text-anchor="end" class="di-tick">60.00%</text>
                    <text x="60" y="128" text-anchor="end" class="di-tick">40.00%</text>
                    <text x="60" y="173" text-anchor="end" class="di-tick">20.00%</text>
                    <text x="60" y="218" text-anchor="end" class="di-tick">0.00%</text>
                    <!-- School P: 25% (56.25px -> y=157.75), 60% (135px -> y=79) -->
                    <rect x="92" y="157.75" width="32" height="56.25" class="di-bar-primary" rx="1" />
                    <rect x="128" y="79" width="32" height="135" class="di-bar-secondary" rx="1" />
                    <text x="108" y="152" text-anchor="middle" class="di-val">25%</text>
                    <text x="144" y="73" text-anchor="middle" class="di-val">60%</text>
                    <text x="126" y="236" text-anchor="middle" class="di-cat">P</text>
                    <!-- School Q: 30% (67.5px -> y=146.5), 55% (123.75px -> y=90.25) -->
                    <rect x="190" y="146.5" width="32" height="67.5" class="di-bar-primary" rx="1" />
                    <rect x="226" y="90.25" width="32" height="123.75" class="di-bar-secondary" rx="1" />
                    <text x="206" y="140" text-anchor="middle" class="di-val">30%</text>
                    <text x="242" y="84" text-anchor="middle" class="di-val">55%</text>
                    <text x="224" y="236" text-anchor="middle" class="di-cat">Q</text>
                    <!-- School R: 35% (78.75px -> y=135.25), 80% (180px -> y=34) -->
                    <rect x="288" y="135.25" width="32" height="78.75" class="di-bar-primary" rx="1" />
                    <rect x="324" y="34" width="32" height="180" class="di-bar-secondary" rx="1" />
                    <text x="304" y="129" text-anchor="middle" class="di-val">35%</text>
                    <text x="340" y="28" text-anchor="middle" class="di-val">80%</text>
                    <text x="322" y="236" text-anchor="middle" class="di-cat">R</text>
                    <!-- School S: 10% (22.5px -> y=191.5), 70% (157.5px -> y=56.5) -->
                    <rect x="386" y="191.5" width="32" height="22.5" class="di-bar-primary" rx="1" />
                    <rect x="422" y="56.5" width="32" height="157.5" class="di-bar-secondary" rx="1" />
                    <text x="402" y="185" text-anchor="middle" class="di-val">10%</text>
                    <text x="438" y="50" text-anchor="middle" class="di-val">70%</text>
                    <text x="420" y="236" text-anchor="middle" class="di-cat">S</text>
                </svg>
                <div class="di-legend">
                    <div class="di-legend-item"><span class="di-swatch di-swatch-primary"></span> Percentage distribution of the total number of students (boys + girls) appeared</div>
                    <div class="di-legend-item"><span class="di-swatch di-swatch-secondary"></span> Percentage of the number of students (boys + girls) passed</div>
                </div>
            </div>
            <div class="q-passage-notes-block">
                <p><b>Notes:</b></p>
                <p><b>i)</b> The total number of students (boys + girls) appeared across all four schools together = <b>2400</b>.</p>
                <p><b>ii)</b> Total number of students appeared = Number of students passed + Number of students failed.</p>
            </div>
        `,
        hi: `
            <p class="q-passage-lead">निम्नलिखित जानकारी को ध्यानपूर्वक पढ़ें और इसके आधार पर प्रश्नों के उत्तर दें।</p>
            <p>नीचे दिया गया बार ग्राफ चारों स्कूलों (P, Q, R और S) से एक परीक्षा में शामिल होने वाले कुल विद्यार्थियों (लड़के + लड़कियां) का प्रतिशत वितरण दर्शाता है। यह प्रत्येक स्कूल से शामिल विद्यार्थियों में से उत्तीर्ण विद्यार्थियों का प्रतिशत भी दर्शाता है।</p>
            <div class="q-diagram-box q-di-chart-box">
                <svg class="exam-di-svg" viewBox="0 0 500 260" role="img" aria-label="स्कूल P, Q, R और S का बार ग्राफ">
                    <line x1="68" y1="34" x2="478" y2="34" class="di-grid" />
                    <line x1="68" y1="79" x2="478" y2="79" class="di-grid" />
                    <line x1="68" y1="124" x2="478" y2="124" class="di-grid" />
                    <line x1="68" y1="169" x2="478" y2="169" class="di-grid" />
                    <line x1="68" y1="214" x2="478" y2="214" class="di-axis" />
                    <text x="60" y="38" text-anchor="end" class="di-tick">80.00%</text>
                    <text x="60" y="83" text-anchor="end" class="di-tick">60.00%</text>
                    <text x="60" y="128" text-anchor="end" class="di-tick">40.00%</text>
                    <text x="60" y="173" text-anchor="end" class="di-tick">20.00%</text>
                    <text x="60" y="218" text-anchor="end" class="di-tick">0.00%</text>
                    <rect x="92" y="157.75" width="32" height="56.25" class="di-bar-primary" rx="1" />
                    <rect x="128" y="79" width="32" height="135" class="di-bar-secondary" rx="1" />
                    <text x="108" y="152" text-anchor="middle" class="di-val">25%</text>
                    <text x="144" y="73" text-anchor="middle" class="di-val">60%</text>
                    <text x="126" y="236" text-anchor="middle" class="di-cat">P</text>
                    <rect x="190" y="146.5" width="32" height="67.5" class="di-bar-primary" rx="1" />
                    <rect x="226" y="90.25" width="32" height="123.75" class="di-bar-secondary" rx="1" />
                    <text x="206" y="140" text-anchor="middle" class="di-val">30%</text>
                    <text x="242" y="84" text-anchor="middle" class="di-val">55%</text>
                    <text x="224" y="236" text-anchor="middle" class="di-cat">Q</text>
                    <rect x="288" y="135.25" width="32" height="78.75" class="di-bar-primary" rx="1" />
                    <rect x="324" y="34" width="32" height="180" class="di-bar-secondary" rx="1" />
                    <text x="304" y="129" text-anchor="middle" class="di-val">35%</text>
                    <text x="340" y="28" text-anchor="middle" class="di-val">80%</text>
                    <text x="322" y="236" text-anchor="middle" class="di-cat">R</text>
                    <rect x="386" y="191.5" width="32" height="22.5" class="di-bar-primary" rx="1" />
                    <rect x="422" y="56.5" width="32" height="157.5" class="di-bar-secondary" rx="1" />
                    <text x="402" y="185" text-anchor="middle" class="di-val">10%</text>
                    <text x="438" y="50" text-anchor="middle" class="di-val">70%</text>
                    <text x="420" y="236" text-anchor="middle" class="di-cat">S</text>
                </svg>
                <div class="di-legend">
                    <div class="di-legend-item"><span class="di-swatch di-swatch-primary"></span> शामिल होने वाले कुल विद्यार्थियों (लड़के + लड़कियां) का प्रतिशत वितरण</div>
                    <div class="di-legend-item"><span class="di-swatch di-swatch-secondary"></span> प्रत्येक स्कूल से उत्तीर्ण विद्यार्थियों (लड़के + लड़कियां) का प्रतिशत</div>
                </div>
            </div>
            <div class="q-passage-notes-block">
                <p><b>नोट:</b></p>
                <p><b>i)</b> चारों स्कूलों से मिलाकर परीक्षा में शामिल कुल विद्यार्थी = <b>2400</b></p>
                <p><b>ii)</b> कुल शामिल विद्यार्थी = उत्तीर्ण विद्यार्थी + अनुत्तीर्ण विद्यार्थी</p>
            </div>
        `
    },
    's3-rc-microforest': {
        en: `
            <p class="q-passage-lead">Read the following passage carefully and answer the questions given below.</p>
            <p>Over the past decade, densely packed cities have increasingly turned to "micro-forests"—compact civic plots often no larger than a tennis court—to curb extreme urban heat islands. Unlike manicured ornamental parks dotted with widely spaced non-native shade trees, micro-forests plant three to five indigenous saplings per square meter across four canopy layers, accelerating natural root competition and deep soil enrichment.</p>
            <p>Field measurements gathered across twelve municipal pilot sites revealed that mature three-year-old micro-forests recorded daytime surface temperatures up to 4.5 °C cooler than adjacent asphalt plazas, while retaining nearly twice as much monsoon stormwater in porous humus-rich beds. However, urban ecologists cautioned that improper species selection or neglecting first-year mulching nearly halved survival rates in semi-arid wards.</p>
            <p>Consequently, municipal planners emphasize that micro-forests succeed best not as substitutes for broad regional watershed reserves, but as interconnected stepping-stone corridors linking schoolyards, transit hubs, and neighborhood storm drains into a resilient green sponge.</p>
        `,
        hi: `
            <p class="q-passage-lead">निम्नलिखित गद्यांश को ध्यानपूर्वक पढ़ें और नीचे दिए गए प्रश्नों के उत्तर दें।</p>
            <p>पिछले एक दशक में, घनी आबादी वाले शहरों ने अत्यधिक शहरी ऊष्मा द्वीपों (heat islands) को कम करने के लिए तेजी से "सूक्ष्म-वनों" (micro-forests) — जो अक्सर एक टेनिस कोर्ट से बड़े नहीं होते — को अपनाया है। दूर-दूर लगे गैर-देशी पेड़ों वाले पारंपरिक सजावटी पार्कों के विपरीत, सूक्ष्म-वनों में चार कैनोपी परतों में प्रति वर्ग मीटर तीन से पाँच देशी पौधे लगाए जाते हैं, जिससे प्राकृतिक मिट्टी की उर्वरता तेजी से बढ़ती है।</p>
            <p>बारह नगर निगम पायलट स्थलों के क्षेत्र माप से पता चला कि तीन वर्ष पुराने परिपक्व सूक्ष्म-वनों ने आसपास के डामर मैदानों की तुलना में दिन के समय सतह का तापमान 4.5 °C तक कम रखा, और छिद्रयुक्त ह्यूमस-युक्त क्यारियों में मानसूनी वर्षा जल को लगभग दोगुना संचित किया। हालाँकि, शोधकर्ताओं ने चेतावनी दी कि अर्ध-शुष्क वार्डों में प्रजातियों का अनुचित चयन या पहले वर्ष की मल्चिंग (mulching) की उपेक्षा से पौधों के जीवित रहने की दर लगभग आधी रह गई।</p>
            <p>अतः, नगर नियोजकों का मानना है कि सूक्ष्म-वन बड़े क्षेत्रीय जलग्रहण वनों के विकल्प के रूप में नहीं, बल्कि स्कूलों, परिवहन केंद्रों और मोहल्लों के नालों को जोड़ने वाले हरित गलियारों (stepping-stone corridors) के रूप में सबसे प्रभावी होते हैं।</p>
        `
    }
};

let lastExamPassageKey = null;
let lastSolPassageKey = null;

function getQuestionMarks(q) {
    const pos = Number(q?.marks);
    const neg = Number(q?.negativeMarks);
    return {
        pos: Number.isFinite(pos) ? pos : activePaperMeta.defaultPositiveMark,
        neg: Number.isFinite(neg) ? neg : activePaperMeta.defaultNegativeMark
    };
}

function sumQuestionMarks(qList) {
    let pos = 0;
    let neg = 0;
    let max = 0;
    (qList || []).forEach(q => {
        const m = getQuestionMarks(q);
        max += m.pos;
        if (q.selected !== null && q.selected !== undefined) {
            if (q.selected === q.correct) pos += m.pos;
            else neg += m.neg;
        }
    });
    return {
        positiveMarks: Number(pos.toFixed(2)),
        negativeDeduction: Number(neg.toFixed(2)),
        netScore: Number((pos - neg).toFixed(2)),
        maxMarks: Number(max.toFixed(2))
    };
}

function escapeHtmlAttr(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildTableHtmlFromData(tableData) {
    if (!tableData) return '';
    if (typeof tableData === 'string') {
        const t = tableData.trim();
        return /^<div[^>]*class=["'][^"']*q-di-table-wrap/i.test(t) ? t : `<div class="q-di-table-wrap">${t}</div>`;
    }
    const headers = Array.isArray(tableData.headers) ? tableData.headers : [];
    const rows = Array.isArray(tableData.rows) ? tableData.rows : [];
    const caption = tableData.caption ? `<div class="q-di-table-cap">${tableData.caption}</div>` : '';
    const thead = headers.length ? `<thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>` : '';
    const tbody = rows.length ? `<tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>` : '';
    return `<div class="q-di-table-wrap">${caption}<table class="q-di-table">${thead}${tbody}</table></div>`;
}

function buildChartSvgFromData(chart) {
    if (!chart || !Array.isArray(chart.labels) || !Array.isArray(chart.series) || chart.series.length === 0) return '';
    const labels = chart.labels;
    const series = chart.series.slice(0, 2);
    const allVals = series.flatMap(s => (s.data || []).map(Number)).filter(Number.isFinite);
    const rawMax = allVals.length ? Math.max(...allVals) : 100;
    const yMax = chart.yMax || Math.max(20, Math.ceil(rawMax / 20) * 20);
    const ySuffix = chart.unit || '';
    const xStart = 66;
    const xEnd = 478;
    const yTop = 34;
    const yBot = 214;
    const chartH = yBot - yTop;
    const groupW = (xEnd - xStart) / Math.max(1, labels.length);
    const barW = Math.min(34, Math.max(16, Math.floor((groupW - 18) / Math.max(1, series.length))));

    let gridSvg = '';
    for (let step = 0; step <= 4; step++) {
        const ratio = step / 4;
        const y = yBot - ratio * chartH;
        const valLabel = `${Math.round(ratio * yMax)}${ySuffix}`;
        const cls = step === 0 ? 'di-axis' : 'di-grid';
        gridSvg += `<line x1="${xStart}" y1="${y.toFixed(1)}" x2="${xEnd}" y2="${y.toFixed(1)}" class="${cls}" />`;
        gridSvg += `<text x="${xStart - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="di-tick">${valLabel}</text>`;
    }

    let barsSvg = '';
    labels.forEach((lbl, idx) => {
        const cx = xStart + groupW * (idx + 0.5);
        const totalBarsW = series.length * barW + (series.length - 1) * 5;
        let curX = cx - totalBarsW / 2;
        series.forEach((ser, sIdx) => {
            const val = Number((ser.data || [])[idx] || 0);
            const barH = Math.max(2, (val / yMax) * chartH);
            const barY = yBot - barH;
            const barCls = sIdx === 0 ? 'di-bar-primary' : 'di-bar-secondary';
            barsSvg += `<rect x="${curX.toFixed(1)}" y="${barY.toFixed(1)}" width="${barW}" height="${barH.toFixed(1)}" class="${barCls}" rx="1" />`;
            barsSvg += `<text x="${(curX + barW / 2).toFixed(1)}" y="${(barY - 5).toFixed(1)}" text-anchor="middle" class="di-val">${val}${ySuffix}</text>`;
            curX += barW + 5;
        });
        barsSvg += `<text x="${cx.toFixed(1)}" y="236" text-anchor="middle" class="di-cat">${lbl}</text>`;
    });

    const legendHtml = series.map((ser, sIdx) =>
        `<div class="di-legend-item"><span class="di-swatch ${sIdx === 0 ? 'di-swatch-primary' : 'di-swatch-secondary'}"></span> ${ser.name || ('Series ' + (sIdx + 1))}</div>`
    ).join('');

    return `
        <div class="q-diagram-box q-di-chart-box">
            <svg class="exam-di-svg" viewBox="0 0 500 256" role="img" aria-label="${escapeHtmlAttr(chart.title || 'Data Interpretation Chart')}">
                ${gridSvg}
                ${barsSvg}
            </svg>
            ${legendHtml ? `<div class="di-legend">${legendHtml}</div>` : ''}
        </div>
    `;
}

function splitParagraphBlocks(rawStr) {
    const src = String(rawStr || '').trim();
    if (!src) return [];
    if (/<\/p>/i.test(src)) {
        return src.split(/<\/p>\s*/i).map(s => s.replace(/^<p[^>]*>/i, '').trim()).filter(Boolean);
    }
    return src.split(/(?:<br\s*\/?>\s*){2,}|\n\s*\n+/i).map(s => s.trim()).filter(Boolean);
}

function stripHtmlPlain(str) {
    return String(str || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

const PASSAGE_CUE_REGEX = /^(?:directions?\s*(?:\(|:|for\s+q)|study\s+the\s+following\s+(?:information|passage|data|pie\s+chart|bar\s+graph|line\s+graph|table|diagram|arrangement|puzzle|caselet)|read\s+the\s+following\s+(?:passage|information|data|paragraph|caselet|graph|table)|based\s+on\s+the\s+(?:given\s+)?(?:passage|information|diagram|graph|table)|निम्नलिखित\s+(?:जानकारी|गद्यांश|आरेख|निर्देश|तालिका|अनुच्छेद))/i;
const QUESTION_STEM_CUE_REGEX = /(?:\?\s*$|\b(?:who|which|what|how|find|calculate|determine|identify|choose|select)\b.*\b(?:among|following|value|ratio|percentage|distance|direction|statements?|is\/are)\b|निम्नलिखित\s+में\s+से|ज्ञात\s+कीजिए|क्या\s+होगा)/i;

function detectRawTextSplit(rawText) {
    const src = String(rawText || '').trim();
    if (!src) return null;

    // Rule A: Embedded visual/media tags (<svg>, <img>, <table>) paired with question stem
    const visualMatches = [...src.matchAll(/<svg\b[\s\S]*?<\/svg>|<table\b[\s\S]*?<\/table>|<img\b[^>]*>/gi)];
    if (visualMatches.length > 0) {
        const lastVisual = visualMatches[visualMatches.length - 1];
        const cutPos = lastVisual.index + lastVisual[0].length;
        const leftPart = src.slice(0, cutPos).trim();
        const rightPart = src.slice(cutPos).replace(/^(?:\s|<br\s*\/?>|<\/p>|<p[^>]*>|&nbsp;)+/i, '').trim();
        if (stripHtmlPlain(rightPart).length >= 12) {
            const wrappedLeft = /q-diagram-box|q-di-table-wrap/i.test(leftPart)
                ? leftPart
                : `<div class="q-passage-raw">${leftPart.replace(/(<img\b[^>]*>)/gi, '<div class="q-diagram-box">$1</div>')}</div>`;
            return { passageHtml: wrappedLeft, questionStem: rightPart, hasVisual: true };
        }
    }

    // Rule B: Multi-paragraph raw passage/directions blob + trailing question stem
    const blocks = splitParagraphBlocks(src);
    if (blocks.length >= 2) {
        const firstPlain = stripHtmlPlain(blocks[0]);
        let splitIdx = -1;
        for (let idx = blocks.length - 1; idx >= 1; idx--) {
            const tailCandidate = blocks.slice(idx).join('<br><br>');
            const tailPlain = stripHtmlPlain(tailCandidate);
            const headPlain = stripHtmlPlain(blocks.slice(0, idx).join(' '));
            const looksLikeStmtTrail = /^(?:I{1,3}|[1-4])[\.\)]\s/i.test(stripHtmlPlain(blocks[idx]));
            if (looksLikeStmtTrail && idx > 1) continue;
            if (headPlain.length >= 160 && tailPlain.length >= 12 && (PASSAGE_CUE_REGEX.test(firstPlain) || (headPlain.length >= 240 && QUESTION_STEM_CUE_REGEX.test(tailPlain)))) {
                splitIdx = idx;
                break;
            }
        }
        if (splitIdx > 0) {
            const passageBlocks = blocks.slice(0, splitIdx);
            const leadClass = PASSAGE_CUE_REGEX.test(stripHtmlPlain(passageBlocks[0])) ? 'q-passage-lead' : '';
            const passageHtml = passageBlocks.map((b, i) => `<p${i === 0 && leadClass ? ` class="${leadClass}"` : ''}>${b}</p>`).join('');
            const questionStem = blocks.slice(splitIdx).join('<br><br>');
            return { passageHtml, questionStem, hasVisual: false };
        }
    }

    return null;
}

function composeStimulusHtml(rawQ, lang, rawTextFallback) {
    const isHi = lang === 'hi';
    const explicitPassage = isHi
        ? (rawQ.passageHi || rawQ.directionsHi || rawQ.contextHi || rawQ.passageEn || rawQ.passage || rawQ.passageHtml || rawQ.directions || rawQ.direction || rawQ.context || rawQ.stimulus || rawQ.comprehension || rawQ.caselet || null)
        : (rawQ.passageEn || rawQ.passage || rawQ.passageHtml || rawQ.directions || rawQ.direction || rawQ.context || rawQ.stimulus || rawQ.comprehension || rawQ.caselet || null);

    let html = '';
    if (explicitPassage) {
        if (typeof explicitPassage === 'object') {
            html = isHi ? (explicitPassage.hi || explicitPassage.en || '') : (explicitPassage.en || explicitPassage.hi || '');
        } else {
            const blocks = splitParagraphBlocks(explicitPassage);
            html = /<(?:p|div|svg|table|img)\b/i.test(explicitPassage)
                ? explicitPassage
                : blocks.map((b, i) => `<p${i === 0 && PASSAGE_CUE_REGEX.test(stripHtmlPlain(b)) ? ' class="q-passage-lead"' : ''}>${b}</p>`).join('');
        }
    }

    let hasVisual = /<(?:svg|img|table)\b/i.test(html);
    const svgRaw = isHi ? (rawQ.svgHi || rawQ.svg || rawQ.diagramSvg) : (rawQ.svg || rawQ.diagramSvg);
    if (svgRaw && !html.includes('<svg')) {
        html += `<div class="q-diagram-box">${svgRaw}</div>`;
        hasVisual = true;
    }
    if (rawQ.chart) {
        html += buildChartSvgFromData(rawQ.chart);
        hasVisual = true;
    }
    const imgSrc = rawQ.image || rawQ.imageUrl || rawQ.diagramUrl;
    if (imgSrc) {
        const cap = rawQ.caption || rawQ.diagramCaption || '';
        html += `<div class="q-diagram-box"><img class="q-diagram-img" src="${escapeHtmlAttr(imgSrc)}" alt="Question Diagram">${cap ? `<div class="q-diagram-caption">${cap}</div>` : ''}</div>`;
        hasVisual = true;
    }
    if (rawQ.table || rawQ.tableHtml) {
        html += buildTableHtmlFromData(rawQ.tableHtml || rawQ.table);
        hasVisual = true;
    }
    const notes = isHi ? (rawQ.notesHi || rawQ.notes) : rawQ.notes;
    if (notes) {
        const noteLines = Array.isArray(notes) ? notes : [notes];
        html += `<div class="q-passage-notes-block"><p><b>${isHi ? 'नोट:' : 'Notes:'}</b></p>${noteLines.map(n => `<p>${n}</p>`).join('')}</div>`;
    }

    if (html) {
        return { passageHtml: html.trim(), questionStem: rawTextFallback, hasVisual };
    }

    return detectRawTextSplit(rawTextFallback);
}

function normalizeQuestionOptions(rawOpts) {
    if (!Array.isArray(rawOpts)) return [];
    return rawOpts.map(opt => {
        if (typeof opt === 'string') return opt;
        if (opt && typeof opt === 'object') return opt.text || opt.label || opt.value || String(opt);
        return String(opt);
    });
}

function resolveCorrectOptionIndex(rawQ) {
    if (Number.isInteger(rawQ.correct)) return rawQ.correct;
    if (Number.isInteger(rawQ.correctIndex)) return rawQ.correctIndex;
    if (Number.isInteger(rawQ.correctIndex1)) return rawQ.correctIndex1 - 1;
    const ans = rawQ.answer ?? rawQ.correctOption ?? rawQ.correct;
    if (typeof ans === 'number' && Number.isFinite(ans)) return ans;
    if (typeof ans === 'string') {
        const trimmed = ans.trim().toUpperCase();
        const letters = ['A', 'B', 'C', 'D', 'E'];
        const lIdx = letters.indexOf(trimmed);
        if (lIdx >= 0) return lIdx;
        if (/^\d+$/.test(trimmed)) return Number(trimmed);
    }
    return 0;
}

function detectQuestionGroupPrefixSplit(sectionList, sectionIndex) {
    // Pass 2: group identical/shared explicit passageIds consecutively and detect shared prefix across consecutive unsplit questions
    const explicitOrder = [];
    const seenGroups = new Map();
    const standaloneBeforeAfter = [];

    // Collect & keep items stably ordered, pulling scattered same-groupId items together consecutively after first occurrence
    sectionList.forEach(item => {
        const gid = item._explicitGroupKey || null;
        if (!gid) {
            explicitOrder.push(item);
        } else if (seenGroups.has(gid)) {
            const bucket = seenGroups.get(gid);
            bucket.push(item);
        } else {
            const bucket = [item];
            seenGroups.set(gid, bucket);
            explicitOrder.push({ _groupBucket: bucket });
        }
    });

    const ordered = [];
    explicitOrder.forEach(entry => {
        if (entry._groupBucket) ordered.push(...entry._groupBucket);
        else ordered.push(entry);
    });

    // Cross-question shared-paragraph auto-grouping for consecutive flat backend questions
    let autoRunIdx = 0;
    let i = 0;
    while (i < ordered.length) {
        const curr = ordered[i];
        if (curr.passageId) {
            i++;
            continue;
        }
        const currBlocks = splitParagraphBlocks(curr.text);
        if (currBlocks.length < 2) {
            i++;
            continue;
        }
        // Look ahead for consecutive questions sharing identical leading block(s)
        let matchEnd = i;
        let sharedCount = currBlocks.length - 1;
        for (let j = i + 1; j < ordered.length; j++) {
            if (ordered[j].passageId) break;
            const nextBlocks = splitParagraphBlocks(ordered[j].text);
            let k = 0;
            while (k < sharedCount && k < nextBlocks.length - 1 && stripHtmlPlain(nextBlocks[k]) === stripHtmlPlain(currBlocks[k])) {
                k++;
            }
            if (k === 0 || stripHtmlPlain(currBlocks.slice(0, k).join(' ')).length < 100) break;
            sharedCount = k;
            matchEnd = j;
        }

        if (matchEnd > i && sharedCount > 0) {
            autoRunIdx++;
            const sharedPid = `auto-s${sectionIndex}-shared-${autoRunIdx}`;
            const leadClass = PASSAGE_CUE_REGEX.test(stripHtmlPlain(currBlocks[0])) ? 'q-passage-lead' : '';
            const sharedEnHtml = currBlocks.slice(0, sharedCount).map((b, bi) => `<p${bi === 0 && leadClass ? ` class="${leadClass}"` : ''}>${b}</p>`).join('');
            for (let m = i; m <= matchEnd; m++) {
                const q = ordered[m];
                const blocksEn = splitParagraphBlocks(q.text);
                const blocksHi = splitParagraphBlocks(q.textHi);
                q.passageId = sharedPid;
                q.passageEn = sharedEnHtml;
                if (blocksHi.length > sharedCount) {
                    q.passageHi = blocksHi.slice(0, sharedCount).map((b, bi) => `<p${bi === 0 ? ' class="q-passage-lead"' : ''}>${b}</p>`).join('');
                    q.textHi = blocksHi.slice(sharedCount).join('<br><br>');
                } else {
                    q.passageHi = sharedEnHtml;
                }
                q.text = blocksEn.slice(sharedCount).join('<br><br>');
            }
            i = matchEnd + 1;
        } else {
            i++;
        }
    }

    return ordered;
}

function normalizePaperPayload(rawPayload) {
    let payload = rawPayload;
    if (typeof payload === 'string') {
        payload = JSON.parse(payload);
    }
    if (!payload || typeof payload !== 'object') {
        throw new Error('Question paper payload must be a JSON object or question array.');
    }

    // Wrap flat array or flat { questions: [...] } into sections cleanly
    let rawSections = [];
    if (Array.isArray(payload)) {
        rawSections = null;
        payload = { title: 'Custom Backend Mock Test', questions: payload };
    } else if (Array.isArray(payload.sections) && payload.sections.length > 0) {
        rawSections = payload.sections;
    } else if (Array.isArray(payload.questions)) {
        rawSections = null;
    } else {
        throw new Error('Unsupported question paper schema: expected sections[] or questions[].');
    }

    const defaultPos = Number(payload.positiveMark ?? payload.marksPerQuestion ?? payload.marks ?? 2);
    const defaultNeg = Number(payload.negativeMark ?? payload.negativeMarks ?? payload.negative ?? 0.5);

    if (!rawSections) {
        const bySection = new Map();
        payload.questions.forEach(q => {
            const secName = q.sectionName || q.section || (Number.isInteger(q.sectionIndex) ? `Section ${q.sectionIndex + 1}` : 'General Section');
            if (!bySection.has(secName)) bySection.set(secName, []);
            bySection.get(secName).push(q);
        });
        rawSections = [...bySection.entries()].map(([name, qs]) => ({ name, questions: qs }));
    }

    let qCounter = 0;
    const normalizedSectionsMeta = [];
    const normalizedQuestions = [];
    const seenPassages = new Set();
    let splitCount = 0;
    let chartDiagramCount = 0;

    rawSections.forEach((sec, secIdx) => {
        const secPos = Number(sec.marksPerQuestion ?? sec.positiveMark ?? sec.marks ?? defaultPos);
        const secNeg = Number(sec.negativeMarks ?? sec.negativeMark ?? sec.negative ?? defaultNeg);
        const rawItems = sec.questions || sec.items || sec.blocks || sec.groups || [];
        const flatSecItems = [];

        // Pass 1: Flatten grouped { passage / diagram / chart / image, questions: [...] } sets cleanly in order
        let groupSeq = 0;
        rawItems.forEach(item => {
            if (!item || typeof item !== 'object') return;
            if (Array.isArray(item.questions)) {
                groupSeq++;
                const gid = item.passageId || item.groupId || item.setId || `grp-s${secIdx}-${groupSeq}`;
                const resolvedRef = item.passageId && PASSAGE_BANK[item.passageId] ? PASSAGE_BANK[item.passageId] : null;
                item.questions.forEach(subQ => {
                    flatSecItems.push({
                        ...subQ,
                        passageId: gid,
                        passageEn: subQ.passageEn || (resolvedRef ? resolvedRef.en : null) || item.passageEn || item.passage || item.passageHtml || item.directions || item.context || item.stimulus || null,
                        passageHi: subQ.passageHi || (resolvedRef ? resolvedRef.hi : null) || item.passageHi || item.directionsHi || item.contextHi || null,
                        svg: subQ.svg || item.svg || item.diagramSvg || null,
                        svgHi: subQ.svgHi || item.svgHi || null,
                        image: subQ.image || item.image || item.imageUrl || item.diagramUrl || null,
                        caption: subQ.caption || item.caption || item.diagramCaption || null,
                        chart: subQ.chart || item.chart || null,
                        table: subQ.table || subQ.tableHtml || item.table || item.tableHtml || null,
                        notes: subQ.notes || item.notes || null,
                        notesHi: subQ.notesHi || item.notesHi || null
                    });
                });
            } else {
                flatSecItems.push(item);
            }
        });

        const secBuilt = flatSecItems.map((rawQ, idxInSec) => {
            const rawTextEn = rawQ.text ?? rawQ.textEn ?? rawQ.question ?? rawQ.questionEn ?? rawQ.prompt ?? rawQ.stem ?? '';
            const rawTextHi = rawQ.textHi ?? rawQ.questionHi ?? rawQ.promptHi ?? rawTextEn;
            const bankPassage = rawQ.passageId && PASSAGE_BANK[rawQ.passageId] ? PASSAGE_BANK[rawQ.passageId] : null;
            const enSplit = bankPassage
                ? { passageHtml: bankPassage.en, questionStem: rawTextEn, hasVisual: /<(?:svg|img|table)\b/i.test(bankPassage.en) }
                : composeStimulusHtml(rawQ, 'en', rawTextEn);
            const hiSplit = bankPassage
                ? { passageHtml: bankPassage.hi, questionStem: rawTextHi, hasVisual: /<(?:svg|img|table)\b/i.test(bankPassage.hi) }
                : composeStimulusHtml(rawQ, 'hi', rawTextHi);

            const hasExplicitOrDetectedPassage = Boolean(enSplit && enSplit.passageHtml);
            const explicitGroupKey = rawQ.passageId || rawQ.groupId || rawQ.setId || (hasExplicitOrDetectedPassage && (rawQ.passageEn || rawQ.passage || rawQ.directions) ? `inline-${rawQ.passageEn || rawQ.passage || rawQ.directions}` : null);
            const pid = hasExplicitOrDetectedPassage
                ? (rawQ.passageId || rawQ.groupId || rawQ.setId || (explicitGroupKey ? `grp-${secIdx}-${idxInSec}` : `auto-s${secIdx}-q${idxInSec + 1}`))
                : null;

            const optsEn = normalizeQuestionOptions(rawQ.optionsEn || rawQ.options || rawQ.choices || []);
            const optsHi = normalizeQuestionOptions(rawQ.optionsHi || rawQ.optionsEn || rawQ.options || rawQ.choices || []);
            const qMarks = Number.isFinite(Number(rawQ.marks)) ? Number(rawQ.marks) : secPos;
            const qNeg = Number.isFinite(Number(rawQ.negativeMarks ?? rawQ.negative)) ? Number(rawQ.negativeMarks ?? rawQ.negative) : secNeg;

            return {
                id: 0,
                sectionIndex: secIdx,
                sectionName: sec.name || `Section ${secIdx + 1}`,
                passageId: pid,
                _explicitGroupKey: explicitGroupKey,
                _hasVisual: Boolean(enSplit?.hasVisual),
                passageEn: enSplit ? enSplit.passageHtml : null,
                passageHi: hiSplit ? hiSplit.passageHtml : (enSplit ? enSplit.passageHtml : null),
                text: enSplit ? enSplit.questionStem : rawTextEn,
                textHi: hiSplit ? hiSplit.questionStem : rawTextHi,
                optionsEn: optsEn,
                optionsHi: optsHi,
                status: 'not-visited',
                selected: null,
                correct: resolveCorrectOptionIndex(rawQ),
                explanationEn: rawQ.explanationEn ?? rawQ.expEn ?? rawQ.explanation ?? rawQ.solution ?? 'Standard concept applies.',
                explanationHi: rawQ.explanationHi ?? rawQ.expHi ?? rawQ.explanation ?? rawQ.solution ?? 'मानक नियम लागू होता है।',
                marks: qMarks,
                negativeMarks: qNeg,
                pctCorrect: rawQ.pctCorrect || `${35 + ((idxInSec + 1) * 7) % 40}.10%`,
                pctIncorrect: rawQ.pctIncorrect || `${15 + ((idxInSec + 1) * 5) % 25}.78%`,
                pctSkipped: rawQ.pctSkipped || `${20 + ((idxInSec + 1) * 9) % 30}.12%`,
                level: rawQ.level || ((idxInSec + 1) % 3 === 0 ? 'Hard' : (idxInSec + 1) % 2 === 0 ? 'Moderate' : 'Easy'),
                timeTaken: Number.isFinite(rawQ.timeTaken) ? rawQ.timeTaken : 0
            };
        });

        const groupedSec = detectQuestionGroupPrefixSplit(secBuilt, secIdx);
        // Normalize passageIds across identical grouped items
        const groupMap = new Map();
        groupedSec.forEach((q, i) => {
            qCounter++;
            q.id = qCounter;
            if (q._explicitGroupKey) {
                if (!groupMap.has(q._explicitGroupKey)) {
                    groupMap.set(q._explicitGroupKey, q.passageId || `s${secIdx}-g${groupMap.size + 1}`);
                }
                q.passageId = groupMap.get(q._explicitGroupKey);
            }
            delete q._explicitGroupKey;
            if (q.passageId && q.passageEn) {
                splitCount++;
                seenPassages.add(q.passageId);
                if (q._hasVisual || /<(?:svg|img|table)\b/i.test(q.passageEn)) chartDiagramCount++;
            }
            delete q._hasVisual;
            normalizedQuestions.push(q);
        });

        const secMarksTotal = groupedSec.reduce((sum, q) => sum + q.marks, 0);
        const secDur = Number(sec.durationMin ?? sec.duration ?? Math.max(5, Math.round(groupedSec.length * 0.8)));
        normalizedSectionsMeta.push({
            name: sec.name || `Section ${secIdx + 1}`,
            total: groupedSec.length,
            durationMin: secDur,
            marksPerQuestion: secPos,
            negativeMarks: secNeg,
            maxMarks: Number(secMarksTotal.toFixed(2)),
            cutoff: Number.isFinite(Number(sec.cutoff)) ? Number(sec.cutoff) : Number((secMarksTotal * 0.3).toFixed(2))
        });
    });

    const computedMaxMarks = Number(normalizedQuestions.reduce((s, q) => s + q.marks, 0).toFixed(2));
    const totalDurationMin = Number(payload.durationMinutes ?? payload.duration ?? normalizedSectionsMeta.reduce((s, sec) => s + sec.durationMin, 0));
    const computedCutoff = Number.isFinite(Number(payload.cutoff)) ? Number(payload.cutoff) : Number((computedMaxMarks * 0.325).toFixed(2));
    const standardCount = normalizedQuestions.length - splitCount;

    return {
        meta: {
            id: payload.id || 'custom',
            title: payload.title || payload.examTitle || payload.name || 'Custom Backend Mock Test',
            subtitle: payload.subtitle || `${payload.title || 'Mock Exam'} • Auto-Detected Paper`,
            totalQ: normalizedQuestions.length,
            maxMarks: computedMaxMarks,
            durationSeconds: Math.max(60, Math.round(totalDurationMin * 60)),
            cutoffScore: computedCutoff,
            topperScore: Number.isFinite(Number(payload.topperScore)) ? Number(payload.topperScore) : Number((computedMaxMarks * 0.78).toFixed(2)),
            defaultPositiveMark: defaultPos,
            defaultNegativeMark: defaultNeg,
            isDefaultBuiltin: false,
            detectionStats: {
                totalQ: normalizedQuestions.length,
                splitCount,
                standardCount,
                groupCount: seenPassages.size,
                chartDiagramCount
            }
        },
        sectionMeta: normalizedSectionsMeta,
        questions: normalizedQuestions
    };
}

function analyzeQuestionPaper(rawPayload) {
    const normalized = normalizePaperPayload(rawPayload);
    return {
        meta: normalized.meta,
        sections: normalized.sectionMeta,
        stats: normalized.meta.detectionStats,
        questions: normalized.questions
    };
}

function buildBuiltinDefaultSscQuestions() {
    questions = [];
    sectionMeta = DEFAULT_SECTION_META.map(s => ({ ...s }));
    let qNumber = 0;

    sectionMeta.forEach((section, sectionIndex) => {
        const bank = questionBank[sectionIndex] || [];
        const standaloneTemplates = bank.filter(t => !t.passageId);
        let tailIdx = 0;
        let i = 1;

        while (i <= section.total) {
            const template = bank[(i - 1) % bank.length];
            const qVariant = Math.floor((i - 1) / bank.length) + 1;

            // Prevent slicing a multi-question passage set across section boundary
            if (template.passageId) {
                let runLen = 0;
                let probe = (i - 1) % bank.length;
                while (probe < bank.length && bank[probe].passageId === template.passageId) {
                    runLen++;
                    probe++;
                }
                const remaining = section.total - (i - 1);
                if (runLen > 1 && remaining < runLen) {
                    while (i <= section.total) {
                        qNumber++;
                        const fillTpl = standaloneTemplates[tailIdx % standaloneTemplates.length] || template;
                        const fillVariant = qVariant + 1 + Math.floor(tailIdx / Math.max(1, standaloneTemplates.length));
                        tailIdx++;
                        questions.push({
                            id: qNumber,
                            sectionIndex,
                            sectionName: section.name,
                            passageId: null,
                            passageEn: null,
                            passageHi: null,
                            text: `[Variant ${fillVariant}] ` + fillTpl.textEn,
                            textHi: `[प्रकार ${fillVariant}] ` + fillTpl.textHi,
                            optionsEn: fillTpl.optionsEn,
                            optionsHi: fillTpl.optionsHi,
                            status: 'not-visited',
                            selected: null,
                            correct: fillTpl.correct,
                            explanationEn: fillTpl.expEn,
                            explanationHi: fillTpl.expHi,
                            marks: 2,
                            negativeMarks: 0.5,
                            pctCorrect: fillTpl.pctCorrect || (35 + (i * 7) % 40) + '.10%',
                            pctIncorrect: fillTpl.pctIncorrect || (15 + (i * 5) % 25) + '.78%',
                            pctSkipped: fillTpl.pctSkipped || (20 + (i * 9) % 30) + '.12%',
                            level: fillTpl.level || (i % 3 === 0 ? 'Hard' : i % 2 === 0 ? 'Moderate' : 'Easy'),
                            timeTaken: 0
                        });
                        i++;
                    }
                    break;
                }
            }

            qNumber++;
            const prefixEn = qVariant > 1 ? `[Variant ${qVariant}] ` : '';
            const prefixHi = qVariant > 1 ? `[प्रकार ${qVariant}] ` : '';
            const passage = template.passageId ? PASSAGE_BANK[template.passageId] : null;
            questions.push({
                id: qNumber,
                sectionIndex,
                sectionName: section.name,
                passageId: template.passageId ? `s${sectionIndex}-v${qVariant}-${template.passageId}` : null,
                passageEn: passage ? passage.en : null,
                passageHi: passage ? passage.hi : null,
                text: prefixEn + template.textEn,
                textHi: prefixHi + template.textHi,
                optionsEn: template.optionsEn,
                optionsHi: template.optionsHi,
                status: 'not-visited',
                selected: null,
                correct: template.correct,
                explanationEn: template.expEn,
                explanationHi: template.expHi,
                marks: 2,
                negativeMarks: 0.5,
                pctCorrect: template.pctCorrect || (35 + (i * 7) % 40) + '.10%',
                pctIncorrect: template.pctIncorrect || (15 + (i * 5) % 25) + '.78%',
                pctSkipped: template.pctSkipped || (20 + (i * 9) % 30) + '.12%',
                level: template.level || (i % 3 === 0 ? 'Hard' : i % 2 === 0 ? 'Moderate' : 'Easy'),
                timeTaken: 0
            });
            i++;
        }
    });

    totalQ = questions.length;
    const splitCount = questions.filter(q => Boolean(q.passageId)).length;
    const groupCount = new Set(questions.map(q => q.passageId).filter(Boolean)).size;
    activePaperMeta = {
        id: 'ssc-selection-post',
        title: 'SSC Selection Post Phase 14 Mock Test - 1',
        subtitle: 'SSC Selection Post Phase 14 • Tier-1 Mock Exam 01 • Reg ID: SSC-2026-98124',
        totalQ,
        maxMarks: 200,
        durationSeconds: 60 * 60,
        cutoffScore: 65,
        topperScore: 156,
        defaultPositiveMark: 2,
        defaultNegativeMark: 0.5,
        isDefaultBuiltin: true,
        detectionStats: {
            totalQ,
            splitCount,
            standardCount: totalQ - splitCount,
            groupCount,
            chartDiagramCount: 0
        }
    };
}

function getBuiltinSbiPoPaper() {
    return {
        id: 'sbi-po-mains',
        title: 'SBI PO Mains Mock Test - 1',
        subtitle: 'SBI PO Mains • Phase-II Mock Exam 01 • Reg ID: SBI-2026-44108',
        durationMinutes: 45,
        cutoff: 16.5,
        topperScore: 39,
        marksPerQuestion: 1.5,
        negativeMarks: 0.375,
        sections: [
            {
                name: 'Reasoning & Computer Aptitude',
                durationMin: 15,
                marksPerQuestion: 1.5,
                negativeMarks: 0.375,
                cutoff: 5,
                questions: [
                    questionBank[0][0],
                    questionBank[0][3],
                    questionBank[0][4],
                    {
                        passageId: 's0-family-puzzle',
                        questions: [
                            {
                                textEn: "Who among the following persons was born 14 years before the one who likes Pig, and how is the one who likes Pig related to L?",
                                textHi: "निम्नलिखित में से कौन उस व्यक्ति से 14 वर्ष पहले पैदा हुआ था जिसे सूअर (Pig) पसंद है, और सूअर पसंद करने वाला व्यक्ति L से किस प्रकार संबंधित है?",
                                optionsEn: ["N, Daughter", "I, Daughter-in-law", "J, Niece", "K, Son"],
                                optionsHi: ["N, बेटी", "I, बहू", "J, भतीजी", "K, बेटा"],
                                correct: 1,
                                expEn: "L (1976, 50, Zebra) & I (1983, 43, Horse) are grandparents; N (1989, 37, Dog), K (1990, 36, Rat) & J (2004, 22, Cat) are their children; O (1997, 29, Pig) is K's wife. 14 years before 1997 is 1983 (I), and O is L's Daughter-in-law.",
                                expHi: "O (1997, सूअर) से 14 वर्ष पहले 1983 में I का जन्म हुआ, और O, L की बहू है।"
                            },
                            {
                                textEn: "Which of the following statements is/are TRUE as per the final arrangement?<br><br><b>I.</b> Only two persons were born between N and M.<br><b>II.</b> O's husband was born in an even-numbered year.<br><b>III.</b> The sum of the ages of I and P is 51 years.",
                                textHi: "अंतिम व्यवस्था के अनुसार निम्नलिखित में से कौन-सा/से कथन सत्य है/हैं?<br><br><b>I.</b> N और M के बीच केवल दो व्यक्ति पैदा हुए थे।<br><b>II.</b> O के पति का जन्म एक सम संख्या वाले वर्ष में हुआ था।<br><b>III.</b> I और P की आयु का योग 51 वर्ष है।",
                                optionsEn: ["Only I", "Only II", "Only II and III", "All I, II and III"],
                                optionsHi: ["केवल I", "केवल II", "केवल II और III", "सभी I, II और III"],
                                correct: 2,
                                expEn: "Between N (1989) and M (2010), three persons (K, O, J) were born (Statement I is false). K (1990, even year) is O's husband (II true), and I (43) + P (8) = 51 years (III true).",
                                expHi: "N और M के बीच 3 व्यक्ति हैं (I असत्य), K का जन्म 1990 (सम वर्ष) में हुआ (II सत्य), तथा I (43) + P (8) = 51 (III सत्य)।"
                            },
                            {
                                textEn: "What is the sum of the ages of the one who likes Dog and the one who likes Bat, and how is N related to P?",
                                textHi: "कुत्ता (Dog) पसंद करने वाले और चमगादड़ (Bat) पसंद करने वाले की आयु का योग क्या है, और N, P से किस प्रकार संबंधित है?",
                                optionsEn: ["45 years, Father", "53 years, Uncle", "59 years, Grandfather", "51 years, Cousin"],
                                optionsHi: ["45 वर्ष, पिता", "53 वर्ष, चाचा", "59 वर्ष, दादा", "51 वर्ष, चचेरा भाई"],
                                correct: 1,
                                expEn: "N likes Dog (37 years) and M likes Bat (16 years); sum = 53 years. N is P's father K's brother, hence P's Uncle.",
                                expHi: "N (37) + M (16) = 53 वर्ष, और N, P के चाचा (Uncle) हैं।"
                            }
                        ]
                    },
                    {
                        passageId: 's0-dir-diag',
                        textEn: "Based on the direction diagram given on the left, what is the shortest distance between Point A and Point E, and in which direction is Point E with respect to Point A?",
                        textHi: "बाईं ओर दिए गए दिशा आरेख के आधार पर, बिंदु A और बिंदु E के बीच की न्यूनतम दूरी कितनी है, तथा A के संदर्भ में E किस दिशा में है?",
                        optionsEn: ["11 m, North-West", "13 m, North-East", "15 m, North-East", "17 m, South-East"],
                        optionsHi: ["11 मीटर, उत्तर-पश्चिम", "13 मीटर, उत्तर-पूर्व", "15 मीटर, उत्तर-पूर्व", "17 मीटर, दक्षिण-पूर्व"],
                        correct: 1,
                        expEn: "Net East = 6 + 6 = 12 m; net North = 8 - 3 = 5 m. Shortest distance AE = √(12² + 5²) = 13 m (North-East).",
                        expHi: "पूर्व = 12 मी., उत्तर = 5 मी.। दूरी AE = √(12² + 5²) = 13 मीटर (उत्तर-पूर्व)।"
                    },
                    {
                        textEn: "In a binary network packet header of 2 bytes, how many total bits are represented?",
                        textHi: "2 बाइट्स के बाइनरी नेटवर्क पैकेट हेडर में कुल कितने बिट्स होते हैं?",
                        optionsEn: ["8 bits", "16 bits", "24 bits", "32 bits"],
                        optionsHi: ["8 बिट्स", "16 बिट्स", "24 बिट्स", "32 बिट्स"],
                        correct: 1,
                        expEn: "1 byte equals 8 bits, so 2 bytes contain 16 bits.",
                        expHi: "1 बाइट = 8 बिट्स, अतः 2 बाइट्स = 16 बिट्स।"
                    },
                    questionBank[0][1],
                    questionBank[0][2]
                ]
            },
            {
                name: 'Data Analysis & Interpretation',
                durationMin: 15,
                marksPerQuestion: 2,
                negativeMarks: 0.5,
                cutoff: 6,
                questions: [
                    questionBank[2][0],
                    questionBank[2][1],
                    {
                        passageId: 's2-di-schools',
                        questions: [
                            {
                                textEn: "The ratio of the total number of boys to girls who appeared from school Q is 3 : 1. The number of boys who failed from school Q is <b>(a)</b>, while the number of girls who passed from school Q is <b>(b)</b>. If the number of boys who passed from school Q is 4 times the number of girls who failed from the same school, then find the value of <b>√(a - b)</b>.",
                                textHi: "स्कूल Q से शामिल लड़कों और लड़कियों का अनुपात 3 : 1 है। अनुत्तीर्ण लड़के <b>(a)</b> हैं और उत्तीर्ण लड़कियां <b>(b)</b> हैं। यदि उत्तीर्ण लड़के, अनुत्तीर्ण लड़कियों के 4 गुने हैं, तो <b>√(a - b)</b> ज्ञात कीजिए।",
                                optionsEn: ["10", "12", "14", "16"],
                                optionsHi: ["10", "12", "14", "16"],
                                correct: 1,
                                expEn: "In Q: 720 appeared (540 boys, 180 girls), 396 passed. Letting girls failed = x gives 4x + (180 - x) = 396 => x = 72. So girls passed b = 108 and boys failed a = 540 - 288 = 252. √(252 - 108) = √144 = 12.",
                                expHi: "स्कूल Q में कुल 720 (540 लड़के, 180 लड़कियां), उत्तीर्ण = 396। अतः b = 108, a = 252, और √(a - b) = 12।"
                            },
                            {
                                textEn: "Find the ratio of the number of students who failed from school P to the number of students who passed from school S.",
                                textHi: "स्कूल P से अनुत्तीर्ण विद्यार्थियों और स्कूल S से उत्तीर्ण विद्यार्थियों की संख्या का अनुपात ज्ञात कीजिए।",
                                optionsEn: ["10 : 7", "5 : 4", "8 : 5", "12 : 7"],
                                optionsHi: ["10 : 7", "5 : 4", "8 : 5", "12 : 7"],
                                correct: 0,
                                expEn: "Failed in P = 40% of 600 = 240; Passed in S = 70% of 240 = 168. Ratio = 240 : 168 = 10 : 7.",
                                expHi: "P में अनुत्तीर्ण = 240; S में उत्तीर्ण = 168। अनुपात = 10 : 7।"
                            },
                            {
                                textEn: "The number of students who passed from school R is what percentage of the total number of students who appeared from schools P and S together?",
                                textHi: "स्कूल R से उत्तीर्ण विद्यार्थी, स्कूल P और S दोनों से मिलाकर शामिल विद्यार्थियों का कितना प्रतिशत हैं?",
                                optionsEn: ["72%", "80%", "75%", "84%"],
                                optionsHi: ["72%", "80%", "75%", "84%"],
                                correct: 1,
                                expEn: "Passed in R = 80% of 840 = 672; Appeared in P + S = 600 + 240 = 840 => 672/840 = 80%.",
                                expHi: "R में उत्तीर्ण = 672; P + S में शामिल = 840 => 80%।"
                            }
                        ]
                    },
                    {
                        passageEn: "<b>Directions:</b> Study the quarterly branch revenue chart (in ₹ Crores) and answer the questions below.",
                        passageHi: "<b>निर्देश:</b> तिमाही शाखा राजस्व चार्ट (₹ करोड़ में) का अध्ययन करें और प्रश्नों के उत्तर दें।",
                        chart: {
                            title: 'Quarterly Branch Revenue (₹ Crores)',
                            unit: '',
                            yMax: 80,
                            labels: ['Branch A', 'Branch B', 'Branch C', 'Branch D'],
                            series: [
                                { name: 'Q1 Revenue (₹ Cr)', data: [40, 55, 65, 50] },
                                { name: 'Q2 Revenue (₹ Cr)', data: [60, 70, 50, 75] }
                            ]
                        },
                        questions: [
                            {
                                textEn: "What is the percentage increase in revenue for Branch D from Q1 to Q2?",
                                textHi: "Q1 से Q2 तक शाखा D के राजस्व में कितने प्रतिशत की वृद्धि हुई है?",
                                optionsEn: ["40%", "45%", "50%", "55%"],
                                optionsHi: ["40%", "45%", "50%", "55%"],
                                correct: 2,
                                expEn: "Branch D Q1 = 50, Q2 = 75. Increase = (25 / 50) × 100 = 50%.",
                                expHi: "शाखा D: Q1 = 50, Q2 = 75। वृद्धि = (25 / 50) × 100 = 50%।"
                            },
                            {
                                textEn: "What is the difference between the combined Q2 revenue and combined Q1 revenue across all four branches?",
                                textHi: "सभी चारों शाखाओं के कुल Q2 राजस्व और कुल Q1 राजस्व के बीच कितना अंतर है?",
                                optionsEn: ["₹35 Cr", "₹45 Cr", "₹50 Cr", "₹55 Cr"],
                                optionsHi: ["₹35 करोड़", "₹45 करोड़", "₹50 करोड़", "₹55 करोड़"],
                                correct: 1,
                                expEn: "Q1 sum = 40+55+65+50 = 210 Cr. Q2 sum = 60+70+50+75 = 255 Cr. Difference = 45 Cr.",
                                expHi: "Q2 कुल (255) - Q1 कुल (210) = ₹45 करोड़।"
                            }
                        ]
                    },
                    questionBank[2][2],
                    questionBank[2][3],
                    questionBank[2][4]
                ]
            },
            {
                name: 'English Language',
                durationMin: 15,
                marksPerQuestion: 1.5,
                negativeMarks: 0.375,
                cutoff: 5,
                questions: [
                    questionBank[3][1],
                    questionBank[3][2],
                    questionBank[3][3],
                    {
                        passageId: 's3-rc-microforest',
                        questions: [questionBank[3][6], questionBank[3][7], questionBank[3][8]].map(q => ({
                            ...q,
                            passageId: undefined
                        }))
                    },
                    questionBank[3][4],
                    questionBank[3][5],
                    {
                        textEn: "Select the word opposite in meaning to 'MITIGATE':",
                        textHi: "'MITIGATE' शब्द का सबसे उपयुक्त विलोम चुनिए:",
                        optionsEn: ["Alleviate", "Aggravate", "Calm", "Lessen"],
                        optionsHi: ["Alleviate", "Aggravate", "Calm", "Lessen"],
                        correct: 1,
                        expEn: "'Mitigate' means to make less severe; 'Aggravate' means to worsen.",
                        expHi: "'Mitigate' (कम करना) का विलोम 'Aggravate' (गंभीर बनाना) है।"
                    },
                    {
                        textEn: "Choose the word that fits best: 'The audit uncovered a _____ discrepancy in the ledger entries.'",
                        textHi: "रिक्त स्थान भरें: 'The audit uncovered a _____ discrepancy in the ledger entries.'",
                        optionsEn: ["trivial", "glaring", "silent", "cordial"],
                        optionsHi: ["trivial", "glaring", "silent", "cordial"],
                        correct: 1,
                        expEn: "'Glaring discrepancy' means an obvious, serious error.",
                        expHi: "'Glaring' का अर्थ स्पष्ट या गंभीर होता है।"
                    }
                ]
            }
        ]
    };
}

function updateExamMetadataUI() {
    const meta = activePaperMeta;
    const durMin = Math.round(meta.durationSeconds / 60);
    const hrs = Math.floor(durMin / 60);
    const mins = durMin % 60;
    const totalDurStr = hrs > 0 ? `${hrs} Hr. ${String(mins).padStart(2, '0')} min.` : `${durMin} min`;
    const posStr = Number.isInteger(meta.defaultPositiveMark) ? `+${meta.defaultPositiveMark}` : `+${meta.defaultPositiveMark.toFixed(2)}`;
    const negVal = meta.defaultNegativeMark;
    const negFixed = Number.isInteger(Math.round(negVal * 1000) / 10) ? negVal.toFixed(2) : negVal.toFixed(3).replace(/0+$/, '');
    const negStr = `-${negFixed}`;
    const posBadgeVal = Number.isInteger(Math.round(meta.defaultPositiveMark * 1000) / 10) ? meta.defaultPositiveMark.toFixed(2) : meta.defaultPositiveMark.toFixed(3).replace(/0+$/, '');

    const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
    setT('inst1-exam-title', meta.title);
    setT('inst2-exam-title', meta.title);
    setT('exam-header-title', meta.title);
    setT('sol-header-title', `SOLUTIONS: ${meta.title}`);
    setT('fsc-exam-title', `${meta.title} \u2014 Final Score Card`);
    setT('fsc-cand-meta', meta.subtitle);

    setT('inst1-meta-q', meta.totalQ);
    setT('inst2-meta-q', meta.totalQ);
    setT('inst1-meta-marks', meta.maxMarks);
    setT('inst2-meta-marks', meta.maxMarks);
    setT('inst1-meta-dur', `${durMin} mins`);
    setT('inst2-meta-dur', `${durMin} mins`);

    setT('fsc-hdr-cutoff', `${meta.cutoffScore.toFixed(2)} / ${meta.maxMarks}`);
    setT('fsc-dist-title', `Question Attempt Breakdown (${meta.totalQ} Qs)`);
    setT('fsc-hero-max', `/ ${meta.maxMarks}`);
    setT('fsc-spot-cutoff', `${meta.cutoffScore.toFixed(2)} / ${meta.maxMarks}`);
    setT('fsc-kpi-max', `/ ${meta.maxMarks}`);
    setT('fsc-kpi-pos-badge', `+${posBadgeVal} / Q`);
    setT('fsc-kpi-neg-badge', `-${negFixed} / W`);
    setT('fsc-sim-max', `/ ${meta.maxMarks}`);
    setT('fsc-sim-avoid-lbl', `Mistakes Avoided (+${negFixed}/Q)`);
    setT('fsc-sim-extra-lbl', `Extra Correct Qs (+${posBadgeVal}/Q)`);
    setT('fsc-sim-cut-lbl', `Cutoff (${meta.cutoffScore})`);
    setT('fsc-sec-subheading', `Section-wise attempt pace, positive (+${posBadgeVal}) vs negative (-${negFixed}) marks deduction, sectional cutoffs, and time spent.`);
    setT('fsc-sleg-pos', `${posStr} / Correct`);
    setT('fsc-sleg-neg', `${negStr} / Incorrect`);
    setT('fsc-sleg-cut', `Target Cutoff: ${meta.cutoffScore} / ${meta.maxMarks}`);
    setT('fsc-th-cor', `Correct (${posStr})`);
    setT('fsc-th-inc', `Incorrect (${negStr})`);

    const paperSel = document.getElementById('exam-paper-select');
    const customOpt = document.getElementById('exam-paper-custom-opt');
    if (paperSel) {
        if (activePaperId === 'custom' && customOpt) {
            customOpt.hidden = false;
            customOpt.textContent = `Custom: ${meta.title}`;
        }
        paperSel.value = activePaperId;
    }

    const detectPill = document.getElementById('paper-detect-pill');
    if (detectPill && meta.detectionStats) {
        const st = meta.detectionStats;
        const splitDesc = st.splitCount > 0
            ? (st.chartDiagramCount > 0 ? `${st.splitCount} Split (Passage/DI/Diagram)` : `${st.splitCount} Split (Passage)`)
            : '0 Split';
        detectPill.textContent = `Auto-Layout: ${st.standardCount} Standard \u2022 ${splitDesc}`;
    }

    // Rebuild Instructions Page 2 Section Summary Table dynamically
    const tbody = document.getElementById('inst2-sec-tbody');
    const tfoot = document.getElementById('inst2-sec-tfoot');
    if (tbody && tfoot) {
        tbody.innerHTML = sectionMeta.map((sec, idx) => {
            const secQs = questions.filter(q => q.sectionIndex === idx);
            const secMax = sec.maxMarks ?? secQs.reduce((s, q) => s + getQuestionMarks(q).pos, 0);
            const i18nAttr = meta.isDefaultBuiltin ? ` data-i18n="sec${idx}Name"` : '';
            return `<tr><td>${idx + 1}</td><td${i18nAttr}>${sec.name}</td><td>${sec.total}</td><td>${secMax}</td><td>${sec.durationMin ?? 15} min</td></tr>`;
        }).join('');
        tfoot.innerHTML = `<tr class="inst-table-total"><td></td><td data-i18n="totalLbl">Total</td><td>${meta.totalQ}</td><td>${meta.maxMarks}</td><td>${totalDurStr}</td></tr>`;
    }

    const inst1P1 = document.querySelector('#screen-inst1 [data-i18n="inst1Point1"]');
    if (inst1P1) {
        if (!meta.isDefaultBuiltin) {
            inst1P1.innerText = `Total duration of examination is ${durMin} minutes.`;
        } else {
            const langSelInst = document.getElementById('inst1-view-lang');
            const curLang = langSelInst && langSelInst.value === 'hi' ? 'hi' : 'en';
            inst1P1.innerText = instTranslations[curLang].inst1Point1;
        }
    }

    if (!meta.isDefaultBuiltin) {
        const p1 = document.querySelector('#screen-inst2 [data-i18n-html="inst2Point1"]');
        const p2 = document.querySelector('#screen-inst2 [data-i18n-html="inst2Point2"]');
        const p4 = document.querySelector('#screen-inst2 [data-i18n-html="inst2Point4"]');
        if (p1) p1.innerHTML = `You have <strong>${durMin} minutes</strong> to complete the test.`;
        if (p2) p2.innerHTML = `The test contains a total of <strong>${meta.totalQ} questions</strong> for <strong>${meta.maxMarks} Marks</strong>.`;
        if (p4) p4.innerHTML = `Sectional / question marks apply automatically (up to <strong>+${posBadgeVal}</strong> per correct answer and <strong>-${negFixed}</strong> negative deduction).`;
    } else if (typeof setInstDisplayLanguage === 'function') {
        const langSelInst = document.getElementById('inst1-view-lang');
        setInstDisplayLanguage(langSelInst ? langSelInst.value : 'en');
    }
}

function loadQuestionPaper(paperData, options = {}) {
    const goToStart = options.goToStart !== false;
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    if (paperData === 'ssc-selection-post' || (paperData && paperData.id === 'ssc-selection-post' && !options.forceCustom)) {
        activePaperId = 'ssc-selection-post';
        customLoadedPaperPayload = null;
        buildBuiltinDefaultSscQuestions();
    } else {
        const src = paperData === 'sbi-po-mains' ? getBuiltinSbiPoPaper() : paperData;
        const normalized = normalizePaperPayload(src);
        activePaperId = normalized.meta.id === 'sbi-po-mains' ? 'sbi-po-mains' : 'custom';
        customLoadedPaperPayload = activePaperId === 'custom' ? src : null;
        sectionMeta = normalized.sectionMeta;
        questions = normalized.questions;
        totalQ = normalized.meta.totalQ;
        activePaperMeta = normalized.meta;
    }

    lastExamPassageKey = null;
    lastSolPassageKey = null;
    initialTime = activePaperMeta.durationSeconds;
    totalTime = initialTime;
    currentSectionIndex = 0;
    currentQ = 0;
    sectionTimes = [];
    sectionPositions = [];
    sectionResults = [];
    sectionStartRemaining = totalTime;
    isPaused = false;

    updateExamMetadataUI();
    formatTimerDisplay();
    if (activePaperMeta.isDefaultBuiltin && typeof setInstDisplayLanguage === 'function') {
        const langSelInst = document.getElementById('inst1-view-lang');
        setInstDisplayLanguage(langSelInst ? langSelInst.value : 'en');
    }
    if (goToStart) goToScreen('screen-inst1');
    return { meta: activePaperMeta, stats: activePaperMeta.detectionStats };
}

function selectBuiltinPaper(paperKey) {
    if (paperKey === 'sbi-po-mains') {
        loadQuestionPaper('sbi-po-mains', { goToStart: true });
    } else if (paperKey === 'custom' && customLoadedPaperPayload) {
        loadQuestionPaper(customLoadedPaperPayload, { goToStart: true, forceCustom: true });
    } else {
        loadQuestionPaper('ssc-selection-post', { goToStart: true });
    }
}

function buildQuestions() {
    if (activePaperId === 'sbi-po-mains') {
        const normalized = normalizePaperPayload(getBuiltinSbiPoPaper());
        sectionMeta = normalized.sectionMeta;
        questions = normalized.questions;
        totalQ = normalized.meta.totalQ;
        activePaperMeta = normalized.meta;
    } else if (activePaperId === 'custom' && customLoadedPaperPayload) {
        const normalized = normalizePaperPayload(customLoadedPaperPayload);
        sectionMeta = normalized.sectionMeta;
        questions = normalized.questions;
        totalQ = normalized.meta.totalQ;
        activePaperMeta = normalized.meta;
    } else {
        buildBuiltinDefaultSscQuestions();
    }
    lastExamPassageKey = null;
    lastSolPassageKey = null;
    initialTime = activePaperMeta.durationSeconds;
    updateExamMetadataUI();
}
buildQuestions();

// Wire file picker & drag-and-drop backend JSON paper loading on Screen 1
(function initPaperDropLoader() {
    const fileInput = document.getElementById('paper-json-input');
    const dropZone = document.getElementById('screen-inst1');
    const paperBar = document.getElementById('inst-paper-bar');

    function handleJsonFile(file) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(String(reader.result || '{}'));
                loadQuestionPaper(parsed, { goToStart: true, forceCustom: true });
            } catch (err) {
                const detectPill = document.getElementById('paper-detect-pill');
                if (detectPill) detectPill.textContent = `Invalid JSON paper: ${err.message}`;
            }
        };
        reader.readAsText(file);
    }

    if (fileInput) {
        fileInput.addEventListener('change', () => {
            if (fileInput.files && fileInput.files[0]) {
                handleJsonFile(fileInput.files[0]);
                fileInput.value = '';
            }
        });
    }

    if (dropZone) {
        dropZone.addEventListener('dragover', e => {
            e.preventDefault();
            if (paperBar) paperBar.classList.add('inst-drop-active');
        });
        dropZone.addEventListener('dragleave', e => {
            if (!dropZone.contains(e.relatedTarget) && paperBar) {
                paperBar.classList.remove('inst-drop-active');
            }
        });
        dropZone.addEventListener('drop', e => {
            e.preventDefault();
            if (paperBar) paperBar.classList.remove('inst-drop-active');
            const file = e.dataTransfer?.files?.[0];
            if (file) handleJsonFile(file);
        });
    }

    window.addEventListener('message', event => {
        const msg = event?.data;
        if (msg && msg.type === 'TESTO_LOAD_PAPER' && msg.paper) {
            loadQuestionPaper(msg.paper, { goToStart: true, forceCustom: true });
        }
    });

    window.loadQuestionPaper = loadQuestionPaper;
    window.analyzeQuestionPaper = analyzeQuestionPaper;

    // Optional URL param auto-load (?paper=sbi-po-mains)
    try {
        const params = new URLSearchParams(window.location.search);
        const requestedPaper = params.get('paper');
        if (requestedPaper === 'sbi-po-mains') {
            loadQuestionPaper('sbi-po-mains', { goToStart: false });
        }
    } catch (e) {
        // Ignore URL parsing errors
    }
})();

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
    const qMarksEl = document.getElementById('q-marks-text');
    if (qMarksEl) {
        const qm = getQuestionMarks(q);
        qMarksEl.innerHTML = `Marks: <span style="color: var(--green-text);">+${qm.pos}</span> | <span style="color: var(--red-text);">-${qm.neg}</span>`;
    }

    const contentEl = document.getElementById('exam-q-content');
    const passagePane = document.getElementById('q-passage-pane');
    const questionPane = document.getElementById('q-question-pane');
    const passageHtml = language === 'hi' ? q.passageHi : q.passageEn;

    if (q.passageId && passageHtml && contentEl && passagePane) {
        const passageKey = `${q.passageId}:${language}`;
        contentEl.classList.add('has-split');
        passagePane.hidden = false;
        if (lastExamPassageKey !== passageKey) {
            passagePane.innerHTML = passageHtml;
            passagePane.scrollTop = 0;
            lastExamPassageKey = passageKey;
        }
    } else if (contentEl && passagePane) {
        contentEl.classList.remove('has-split');
        passagePane.hidden = true;
        passagePane.innerHTML = '';
        lastExamPassageKey = null;
    }

    document.getElementById('q-text').innerHTML = language === 'hi' ? q.textHi : q.text;

    const optsContainer = document.getElementById('q-options');
    const options = language === 'hi' ? q.optionsHi : q.optionsEn;
    optsContainer.innerHTML = options.map((opt, i) => `
        <label class="option-lbl">
            <input type="radio" name="opt" onchange="selectOpt(${i})" ${q.selected === i ? 'checked' : ''}> <span>${opt}</span>
        </label>
    `).join('');

    if (contentEl) contentEl.scrollTop = 0;
    if (questionPane) questionPane.scrollTop = 0;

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
    const sums = sumQuestionMarks(sectionQuestions);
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
        score: sums.netScore,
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
    const { positiveMarks, negativeDeduction, netScore, maxMarks } = sumQuestionMarks(questions);
    const safeMax = maxMarks > 0 ? maxMarks : 200;
    const accuracy = totalAttempted > 0 ? ((correctCount / totalAttempted) * 100).toFixed(1) : '0.0';
    const scorePercent = ((netScore / safeMax) * 100).toFixed(1);
    const lossRatio = positiveMarks > 0
        ? ((negativeDeduction / positiveMarks) * 100).toFixed(1)
        : (negativeDeduction > 0 ? '100.0' : '0.0');
    const percentileValue = totalAttempted > 0
        ? Math.min(99.9, Math.max(1.0, Number(((netScore / safeMax) * 88 + 10).toFixed(1))))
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
        maxMarks: safeMax,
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

    const maxMarks = activePaperMeta.maxMarks || 200;
    const overallCutoff = activePaperMeta.cutoffScore || 65;

    // Populate Key Metrics
    const netScoreElem = document.getElementById('sc-net-score');
    if (netScoreElem) netScoreElem.innerText = netScore.toFixed(2);

    const scorePercentElem = document.getElementById('sc-score-percent');
    if (scorePercentElem) scorePercentElem.innerText = `${scorePercent}% of maximum marks (${maxMarks})`;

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
    if (resCutoffElem) resCutoffElem.innerText = String(overallCutoff);

    const resHeadElem = document.getElementById('res-headline');
    if (resHeadElem) {
        resHeadElem.innerText = netScore >= overallCutoff 
            ? "Congratulations KrishChoure, You have reached desired cut-off Range!" 
            : "Oh No!!! KrishChoure, You have not reached desired cut-off Range!";
    }

    const resSubElem = document.getElementById('res-subtitle');
    if (resSubElem) {
        resSubElem.innerText = netScore >= overallCutoff 
            ? "Great job on clearing the desired cut-off!" 
            : "Practice more to get desired cut-off!";
    }

    // Guidely Sectional Summary Table (Image 2 & 3)
    const gTbody = document.getElementById('guidely-section-rows');
    const gTfoot = document.getElementById('guidely-overall-row');
    if (gTbody && gTfoot) {
        gTbody.innerHTML = '';

        sectionMeta.forEach((sec, idx) => {
            const secQuestions = questions.filter(q => q.sectionIndex === idx);
            const attempted = secQuestions.filter(q => q.selected !== null);
            const correct = attempted.filter(q => q.selected === q.correct).length;
            const incorrect = attempted.length - correct;
            const unseen = secQuestions.filter(q => q.status === 'not-visited').length;
            const skipped = Math.max(0, secQuestions.length - attempted.length - unseen);
            const sums = sumQuestionMarks(secQuestions);
            const acc = attempted.length > 0 ? Math.round((correct / attempted.length) * 100) : 0;
            const secTime = sectionTimes[idx] || 0;
            const secMax = sums.maxMarks;
            const attPct = secQuestions.length > 0 ? Math.round((attempted.length / secQuestions.length) * 100) : 0;
            const goodLo = Math.max(1, Math.round(secQuestions.length * 0.72));
            const goodHi = Math.max(goodLo, Math.round(secQuestions.length * 0.92));
            const secCutoff = Number.isFinite(Number(sec.cutoff)) ? Number(sec.cutoff) : Math.round(secMax * 0.25);

            gTbody.innerHTML += `
                <tr>
                    <td>
                        <div>${idx + 1}. ${sec.name}</div>
                        <div class="sec-sub-note">(Good Attempts: ${goodLo}-${goodHi} Qs)</div>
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
                        <div>${sums.netScore.toFixed(2)}/${secMax}</div>
                        <div class="cutoff-sub-note">cutoff : ${secCutoff}</div>
                    </td>
                    <td>${formatClockShort(secTime)}</td>
                </tr>
            `;
        });

        const totalAttBarPct = totalQ > 0 ? Math.round((totalAttempted / totalQ) * 100) : 0;
        gTfoot.innerHTML = `
            <tr class="guidely-overall-row">
                <td>Overall</td>
                <td>
                    <div>${totalAttempted}/${totalQ}</div>
                    <div class="purple-mini-bar" style="width: ${totalAttBarPct}%;"></div>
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
                    <div>${netScore.toFixed(2)}/${maxMarks}</div>
                    <div class="cutoff-sub-note">cutoff : ${overallCutoff}</div>
                </td>
                <td>${formatClockShort(elapsedSeconds)}</td>
            </tr>
        `;
    }

    // Negative Marking Spotlight Banner
    const bannerExplanation = document.getElementById('neg-banner-explanation');
    if (bannerExplanation) {
        bannerExplanation.innerHTML = `You attempted <strong>${incorrectCount} questions</strong> incorrectly, resulting in a direct penalty deduction of <strong style="color: #dc2626;">-${negativeDeduction.toFixed(2)} marks</strong> (-${activePaperMeta.defaultNegativeMark.toFixed(2)} marks per wrong answer). Without negative marking penalties, your gross score would have been <strong style="color: #059669;">+${positiveMarks.toFixed(2)} / ${maxMarks}</strong>. Your overall accuracy is <strong>${accuracy}%</strong>.`;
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
            const sums = sumQuestionMarks(secQuestions);
            const pos = sums.positiveMarks;
            const neg = sums.negativeDeduction;
            const net = sums.netScore;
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

        const qm = getQuestionMarks(q);
        let cardStatusClass = 'status-card-skipped';
        let badgeHtml = '<span class="review-q-badge badge-unattempted-skipped">⚪ Not Attempted (0.00 Marks)</span>';

        if (isCorrect) {
            cardStatusClass = 'status-card-correct';
            badgeHtml = `<span class="review-q-badge badge-positive-earned">✅ Correct (+${qm.pos.toFixed(2)} Marks Awarded)</span>`;
        } else if (isIncorrect) {
            cardStatusClass = 'status-card-incorrect';
            badgeHtml = `<span class="review-q-badge badge-negative-marked">❌ Negative Marked: -${qm.neg.toFixed(2)} Marks Deducted</span>`;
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
                tagHtml = `<span class="review-opt-status-tag tag-user-correct">✔ Your Choice (Correct! +${qm.pos.toFixed(2)})</span>`;
            } else if (isThisCorrect) {
                optClass += ' opt-correct';
                tagHtml = '<span class="review-opt-status-tag tag-correct-answer">✔ Correct Answer</span>';
            } else if (isThisUser) {
                optClass += ' opt-user-wrong';
                tagHtml = `<span class="review-opt-status-tag tag-user-wrong">✖ Your Choice (-${qm.neg.toFixed(2)} Negative Deduction)</span>`;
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
                    ⚠️ Negative Marking Penalty Applied: You selected <strong>${candidateChoiceText}</strong> instead of <strong>${correctChoiceText}</strong>. A deduction of <strong>-${qm.neg.toFixed(2)} marks</strong> was subtracted from your total score for this question.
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
                    <span>Marks: <strong>${isCorrect ? '+' + qm.pos.toFixed(2) : isIncorrect ? '-' + qm.neg.toFixed(2) : '0.00'}</strong></span>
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
        maxMarks,
        accuracy,
        scorePercent,
        lossRatio,
        percentile,
        rank
    } = computeExamScoreMetrics();
    const paperMaxMarks = maxMarks || activePaperMeta.maxMarks || 200;
    const unseenCount = questions.filter(q => q.status === 'not-visited').length;
    const calculatedSkipped = Math.max(0, totalQ - totalAttempted - unseenCount);

    const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
    const setW = (id, pct) => { const el = document.getElementById(id); if (el) el.style.width = `${Math.max(0, Math.min(100, pct)).toFixed(2)}%`; };

    setT('fsc-net-score', netScore.toFixed(2));
    setT('fsc-score-of-total', `${scorePercent}% of maximum marks (${paperMaxMarks})`);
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
    const overallCutoff = activePaperMeta.cutoffScore || Number((paperMaxMarks * 0.325).toFixed(2));
    const cutoffPctStr = paperMaxMarks > 0 ? ((overallCutoff / paperMaxMarks) * 100).toFixed(1) : '32.5';
    const avgPosMark = totalQ > 0 ? (paperMaxMarks / totalQ) : activePaperMeta.defaultPositiveMark;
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
        verdictText = `Close to Cutoff (${overallCutoff})`;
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
    const qsNeeded = Math.max(0, Math.ceil((overallCutoff - netScore) / Math.max(0.5, avgPosMark)));
    setT('fsc-cutoff-diff', cutoffCleared
        ? `+${diffVal} marks above the qualifying cutoff (${overallCutoff})`
        : `Need +${diffVal} more marks (~${qsNeeded} correct Q${qsNeeded !== 1 ? 's' : ''}) to qualify`
    );

    const barEl = document.getElementById('fsc-cutoff-bar');
    if (pctVal < 0) {
        setT('fsc-cutoff-left-lbl', `Score Percentage (Cutoff: ${cutoffPctStr}%)`);
        setT('fsc-cutoff-right-lbl', `${scorePercent}%`);
        if (barEl) {
            barEl.style.width = `${Math.min(100, Math.max(6, Math.abs(pctVal))).toFixed(1)}%`;
        }
    } else if (cutoffCleared) {
        setT('fsc-cutoff-left-lbl', `Overall Score Percentage (of ${paperMaxMarks})`);
        setT('fsc-cutoff-right-lbl', `${scorePercent}%`);
        if (barEl) barEl.style.width = `${Math.max(2, Math.min(100, pctVal)).toFixed(1)}%`;
    } else {
        setT('fsc-cutoff-left-lbl', `Score Percentage (Cutoff: ${cutoffPctStr}%)`);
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
        negDesc.innerHTML = `You attempted <strong>${incorrectCount} question${incorrectCount !== 1 ? 's' : ''}</strong> incorrectly, resulting in a direct penalty deduction of <strong style="color:#e11d48">-${negativeDeduction.toFixed(2)} marks</strong>. Without negative marking penalties, your gross score would have been <strong style="color:#059669">+${positiveMarks.toFixed(2)} / ${paperMaxMarks}</strong>. Your overall accuracy is <strong>${accuracy}%</strong>.`;
    }

    // Unified Sectional Summary & Marks Breakdown table
    const fscTbody = document.getElementById('fsc-section-tbody');
    const fscTfoot = document.getElementById('fsc-section-tfoot');
    if (fscTbody && fscTfoot) {
        fscTbody.innerHTML = '';
        const totals = { total: 0, attempted: 0, correct: 0, incorrect: 0, skipped: 0, unseen: 0, pos: 0, neg: 0, net: 0, max: 0 };

        sectionMeta.forEach((sec, idx) => {
            const sq = questions.filter(q => q.sectionIndex === idx);
            const att = sq.filter(q => q.selected !== null);
            const cor = att.filter(q => q.selected === q.correct).length;
            const inc = att.length - cor;
            const unseen = sq.filter(q => q.status === 'not-visited').length;
            const skp = Math.max(0, sq.length - att.length - unseen);
            const sums = sumQuestionMarks(sq);
            const pos = sums.positiveMarks;
            const neg = sums.negativeDeduction;
            const net = sums.netScore;
            const acc = att.length > 0 ? ((cor / att.length) * 100).toFixed(1) : '0.0';
            const accBarPct = att.length > 0 ? Math.round((cor / att.length) * 100) : 0;
            const attBarPct = sq.length > 0 ? Math.round((att.length / sq.length) * 100) : 0;
            const secTime = sectionTimes[idx] || 0;
            const secMax = sums.maxMarks;
            const secCutoff = Number.isFinite(Number(sec.cutoff)) ? Number(sec.cutoff) : Number((secMax * 0.25).toFixed(1));
            const secPassed = net >= secCutoff;
            const goodLo = Math.max(1, Math.round(sq.length * 0.72));
            const goodHi = Math.max(goodLo, Math.round(sq.length * 0.92));

            totals.total += sq.length;
            totals.attempted += att.length;
            totals.correct += cor;
            totals.incorrect += inc;
            totals.skipped += skp;
            totals.unseen += unseen;
            totals.pos += pos;
            totals.neg += neg;
            totals.net += net;
            totals.max += secMax;

            fscTbody.innerHTML += `
                <tr>
                    <td class="fsc-td-name">
                        <button type="button" class="fsc-sec-link-btn" onclick="openSolutionsAtSection(${idx})">${idx + 1}. ${sec.name}</button>
                        <div class="fsc-good-att">(Good Attempts: ${goodLo}-${goodHi} Qs) &bull; <span class="fsc-sec-open-txt">Solutions &rarr;</span></div>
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
                        <div class="fsc-cutoff-note ${secPassed ? 'passed' : ''}">cutoff : ${secCutoff}</div>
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
                    <div>${totals.net.toFixed(2)}<span class="fsc-net-den">/${totals.max}</span></div>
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
            maxMarks: paperMaxMarks,
            accuracy
        }, unseenCount, calculatedSkipped, elSec);
    }
}

let fscSimBase = { netScore: 0, incorrect: 0, remaining: 0, actualRank: 2500 };

function renderFscAnalyticsInsights(metrics, unseenCount, calculatedSkipped, elSec) {
    const { totalAttempted, correctCount, incorrectCount, positiveMarks, negativeDeduction, netScore, maxMarks } = metrics;
    const paperMaxMarks = maxMarks || activePaperMeta.maxMarks || 200;
    const cutoffTarget = activePaperMeta.cutoffScore || Number((paperMaxMarks * 0.325).toFixed(2));
    const topperTarget = activePaperMeta.topperScore || Number((paperMaxMarks * 0.78).toFixed(2));
    const remaining = unseenCount + calculatedSkipped;
    const actualRankVal = totalAttempted > 0
        ? Math.max(1, Math.round(2500 * (1 - (Math.min(99.9, Math.max(1.0, Number(((netScore / paperMaxMarks) * 88 + 10).toFixed(1)))) / 100))))
        : 2500;
    fscSimBase = { netScore, incorrect: incorrectCount, remaining, actualRank: actualRankVal };

    const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };

    // Quick triage chips in CTA banner
    setT('fsc-qp-wrong', incorrectCount);
    setT('fsc-qp-skipped', calculatedSkipped);

    const secStats = sectionMeta.map((sec, idx) => {
        const sq = questions.filter(q => q.sectionIndex === idx);
        const sums = sumQuestionMarks(sq);
        const net = sums.netScore;
        const secMax = sums.maxMarks;
        const secCut = Number.isFinite(Number(sec.cutoff)) ? Number(sec.cutoff) : Number((secMax * 0.25).toFixed(1));
        const cleared = net >= secCut;
        const cutoffGap = Number((secCut - net).toFixed(2));
        return { sec, idx, net, secMax, cleared, cutoffGap };
    });

    const prioritySec = [...secStats].sort((a, b) => {
        if (a.cleared !== b.cleared) return a.cleared ? 1 : -1;
        if (!a.cleared && b.cutoffGap !== a.cutoffGap) return b.cutoffGap - a.cutoffGap;
        return a.net - b.net;
    })[0];
    const weakestIdx = prioritySec ? prioritySec.idx : 0;
    const weakBtn = document.getElementById('fsc-jump-weakest');
    if (weakBtn && prioritySec) {
        const shortName = prioritySec.sec.name.length > 22 ? prioritySec.sec.name.slice(0, 20) + '..' : prioritySec.sec.name;
        weakBtn.innerText = `Focus Priority: ${shortName} (${prioritySec.net.toFixed(1)}/${prioritySec.secMax}) \u2192`;
        weakBtn.setAttribute('onclick', `openSolutionsAtSection(${weakestIdx})`);
    }

    // 1. Score vs Cutoff & Topper Benchmark
    const tierPillEl = document.getElementById('fsc-bench-tier-pill');
    let benchTierTxt = 'Below Cutoff';
    let benchTierCls = 'fsc-badge-rose';
    if (netScore >= topperTarget) {
        benchTierTxt = 'Topper Zone';
        benchTierCls = 'fsc-badge-gold';
    } else if (netScore >= paperMaxMarks * 0.55) {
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
        const yourPct = Math.max(0, Math.min(100, (netScore / paperMaxMarks) * 100));
        const cutPct = (cutoffTarget / paperMaxMarks) * 100;
        const topPct = (topperTarget / paperMaxMarks) * 100;
        const yourBarCls = netScore >= cutoffTarget ? 'fsc-bfill-green' : (netScore < 0 ? 'fsc-bfill-red' : 'fsc-bfill-blue');
        const yourBarStyle = netScore > 0 ? `width: ${Math.max(2, yourPct).toFixed(1)}%` : 'width: 0%';

        benchBarsEl.innerHTML = `
            <div class="fsc-bench-row">
                <div class="fsc-bench-row-top">
                    <span>Your Net Score</span>
                    <strong class="${netScore < 0 ? 'fsc-red-val' : ''}">${netScore.toFixed(2)} / ${paperMaxMarks} (${((netScore / paperMaxMarks) * 100).toFixed(1)}%)</strong>
                </div>
                <div class="fsc-bench-track">
                    <div class="fsc-bench-fill ${yourBarCls}" style="${yourBarStyle}"></div>
                </div>
            </div>
            <div class="fsc-bench-row">
                <div class="fsc-bench-row-top">
                    <span>Qualifying Cutoff</span>
                    <strong>${cutoffTarget.toFixed(2)} / ${paperMaxMarks} (${cutPct.toFixed(1)}%)</strong>
                </div>
                <div class="fsc-bench-track">
                    <div class="fsc-bench-fill fsc-bfill-amber" style="width: ${cutPct.toFixed(1)}%"></div>
                </div>
            </div>
            <div class="fsc-bench-row">
                <div class="fsc-bench-row-top">
                    <span>Est. Topper Score</span>
                    <strong>${topperTarget.toFixed(2)} / ${paperMaxMarks} (${topPct.toFixed(1)}%)</strong>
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

    const targetPace = totalQ > 0 ? Math.max(15, Math.round(initialTime / totalQ)) : 36;
    const avgPace = totalAttempted > 0 ? Math.round((correctSec + wrongSec) / totalAttempted) : 0;
    const paceBadge = document.getElementById('fsc-pace-badge');
    if (paceBadge) {
        if (totalAttempted === 0) {
            paceBadge.className = 'fsc-insight-badge fsc-badge-blue';
            paceBadge.innerText = `Target: ${targetPace}s / Q`;
        } else if (correctCount === 0 || (avgPace < 12 && incorrectCount > correctCount)) {
            paceBadge.className = 'fsc-insight-badge fsc-badge-rose';
            paceBadge.innerText = `Pace: ${avgPace}s / Q (Rushed)`;
        } else if (avgPace <= targetPace) {
            paceBadge.className = 'fsc-insight-badge fsc-badge-emerald';
            paceBadge.innerText = `Pace: ${avgPace}s / Q (Fast)`;
        } else if (avgPace <= targetPace + 14) {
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
            msg = `Your average pace is <strong>${avgPace}s / Q</strong> against the ${targetPace}s/Q full-paper target.`;
        } else {
            msg = `Spend ~${targetPace} seconds per question to attempt all ${totalQ} questions within ${Math.round(initialTime / 60)} minutes.`;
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
        cutoffPresetBtn.innerText = netScore >= cutoffTarget ? '+10 Correct' : `Clear Cutoff (${cutoffTarget})`;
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
    const paperMaxMarks = activePaperMeta.maxMarks || 200;
    const cutoffTarget = activePaperMeta.cutoffScore || 65;
    const negStep = activePaperMeta.defaultNegativeMark || 0.5;
    const posStep = activePaperMeta.defaultPositiveMark || 2.0;

    // Paint filled slider tracks dynamically
    const avoidTrackPct = maxAvoid > 0 ? Math.round((avoid / maxAvoid) * 100) : 0;
    const extraTrackPct = maxExtra > 0 ? Math.round((extra / maxExtra) * 100) : 0;
    avoidEl.style.background = `linear-gradient(90deg, #e11d48 ${avoidTrackPct}%, #e2e8f0 ${avoidTrackPct}%)`;
    extraEl.style.background = `linear-gradient(90deg, #10b981 ${extraTrackPct}%, #e2e8f0 ${extraTrackPct}%)`;

    const avoidGain = avoid * negStep;
    const extraGain = extra * posStep;
    const totalGain = avoidGain + extraGain;
    const simScore = Math.min(paperMaxMarks, Number((fscSimBase.netScore + totalGain).toFixed(2)));
    const simScorePct = ((simScore / paperMaxMarks) * 100).toFixed(1);
    const simPctVal = Math.min(99.9, Math.max(1.0, Number(((simScore / paperMaxMarks) * 88 + 10).toFixed(1))));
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
        const tierCls = simScore < 0 ? 'sim-tier-neg' : simScore < cutoffTarget ? 'sim-tier-below' : simScore >= paperMaxMarks * 0.7 ? 'sim-tier-elite' : 'sim-tier-cleared';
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
        if (simScore >= cutoffTarget) {
            cutEl.innerText = `Cleared (+${(simScore - cutoffTarget).toFixed(1)})`;
            cutEl.className = 'fsc-green-val';
        } else {
            cutEl.innerText = `Need ${(cutoffTarget - simScore).toFixed(1)}`;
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
    const cutoffTarget = activePaperMeta.cutoffScore || 65;
    const negStep = activePaperMeta.defaultNegativeMark || 0.5;
    const posStep = activePaperMeta.defaultPositiveMark || 2.0;

    if (mode === 'actual') {
        avoidEl.value = '0';
        extraEl.value = '0';
    } else if (mode === 'zero-neg') {
        avoidEl.value = String(maxAvoid);
        extraEl.value = '0';
    } else if (mode === 'cutoff') {
        if (fscSimBase.netScore >= cutoffTarget) {
            avoidEl.value = '0';
            extraEl.value = String(Math.min(10, maxExtra));
        } else {
            const afterAvoid = fscSimBase.netScore + maxAvoid * negStep;
            const neededExtra = Math.max(0, Math.ceil((cutoffTarget - afterAvoid) / Math.max(0.5, posStep)));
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
    const sums = sumQuestionMarks(secQs);
    const posLbl = secQs[0] ? `+${getQuestionMarks(secQs[0]).pos}` : `+${activePaperMeta.defaultPositiveMark}`;
    const negLbl = secQs[0] ? `-${getQuestionMarks(secQs[0]).neg}` : `-${activePaperMeta.defaultNegativeMark}`;

    popover.innerHTML = `
        <div class="section-info-pop-title">${sec.name}</div>
        <div class="section-info-pop-list">
            <div class="section-info-pop-row"><span class="mini-shape answered">${cor}</span><span>Correct (${posLbl})</span></div>
            <div class="section-info-pop-row"><span class="mini-shape not-answered">${inc}</span><span>Incorrect (${negLbl})</span></div>
            <div class="section-info-pop-row"><span class="mini-shape not-visited">${skp}</span><span>Skipped</span></div>
            <div class="section-info-pop-row"><strong>Mark: ${sums.netScore.toFixed(1)}/${sums.maxMarks}</strong></div>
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
    const qm = getQuestionMarks(q);
    const solPosMark = document.getElementById('sol-pos-mark');
    if (solPosMark) solPosMark.innerText = `+${qm.pos}`;
    const solNegMark = document.getElementById('sol-neg-mark');
    if (solNegMark) solNegMark.innerText = `-${qm.neg}`;

    const bookmarkBtn = document.getElementById('sol-bookmark-btn');
    if (bookmarkBtn) {
        const isBookmarked = solBookmarks.has(q.id);
        bookmarkBtn.classList.toggle('bookmarked', isBookmarked);
        bookmarkBtn.setAttribute('aria-pressed', String(isBookmarked));
    }

    // Question text & optional split passage/diagram
    const solLeftPanel = document.getElementById('sol-left-panel');
    const solPassagePane = document.getElementById('sol-passage-pane');
    const solQuestionPane = document.getElementById('sol-question-pane');
    const solQMatch = questions.find(item => item.text === qText || item.textHi === qText);
    const solLangSel = document.querySelector('#screen-solutions select');
    const isSolHi = solQMatch
        ? (solQMatch.textHi === qText && solQMatch.text !== qText ? true : (solLangSel ? solLangSel.value === 'hi' : getLanguageValue() === 'hi'))
        : false;
    const solPassageHtml = solQMatch ? (isSolHi ? solQMatch.passageHi : solQMatch.passageEn) : null;

    if (solQMatch && solQMatch.passageId && solPassageHtml && solLeftPanel && solPassagePane) {
        const solKey = `${solQMatch.passageId}:${isSolHi ? 'hi' : 'en'}`;
        solLeftPanel.classList.add('has-split');
        solPassagePane.hidden = false;
        if (lastSolPassageKey !== solKey) {
            solPassagePane.innerHTML = solPassageHtml;
            solPassagePane.scrollTop = 0;
            lastSolPassageKey = solKey;
        }
    } else if (solLeftPanel && solPassagePane) {
        solLeftPanel.classList.remove('has-split');
        solPassagePane.hidden = true;
        solPassagePane.innerHTML = '';
        lastSolPassageKey = null;
    }

    const solQText = document.getElementById('sol-q-text');
    if (solQText) solQText.innerHTML = qText;
    if (solLeftPanel) solLeftPanel.scrollTop = 0;
    if (solQuestionPane) solQuestionPane.scrollTop = 0;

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
    const sums = sumQuestionMarks(secQs);
    const secTime = sectionTimes[solCurrentSection] || 0;

    const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
    const secHeading = document.getElementById('sol-sec-heading');
    if (secHeading) secHeading.innerText = sectionMeta[solCurrentSection].name;
    setT('sol-sec-mark', `${sums.netScore.toFixed(1)}/${sums.maxMarks}`);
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
    const allSums = sumQuestionMarks(questions);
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
                <span class="speed-pill pill-normal">+${allSums.positiveMarks.toFixed(1)} Positive Marks Earned</span>
            </div>
            <div class="speed-kpi-card kpi-slow">
                <span class="kpi-label">Ineffective Attempts</span>
                <span class="kpi-num" style="color:#b91c1c">${totalInc} <span style="font-size:16px;font-weight:600">Incorrect</span></span>
                <span class="speed-pill pill-slow">-${allSums.negativeDeduction.toFixed(1)} Negative Penalty</span>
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
    const negSums = sumQuestionMarks(questions);
    const totalDeducted = negSums.negativeDeduction;
    const grossScore = negSums.positiveMarks;
    const netScore = negSums.netScore;
    const maxMarks = negSums.maxMarks || activePaperMeta.maxMarks || 200;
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
                <span class="kpi-num" style="color:#0369a1">${totalAtt} <span style="font-size:16px;font-weight:600">/ ${totalQ} (${attPct}%)</span></span>
                <span class="speed-pill pill-normal">Active Exam Attempts</span>
            </div>
            <div class="speed-kpi-card kpi-avg">
                <span class="kpi-label">Skipped & Unvisited</span>
                <span class="kpi-num" style="color:#7c3aed">${totalSkipped + totalUnseen} <span style="font-size:16px;font-weight:600">/ ${totalQ} (${skipPct}%)</span></span>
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
    const impSums = sumQuestionMarks(questions);
    const currentNet = impSums.netScore;
    const currentAcc = totalAtt > 0 ? ((totalCor / totalAtt) * 100).toFixed(1) : '0.0';
    const cutoffScore = activePaperMeta.cutoffScore || 65.00;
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

    const maxM = activePaperMeta.maxMarks || 200;
    const cutM = activePaperMeta.cutoffScore || 65;
    const topM = activePaperMeta.topperScore || 94;
    tbody.innerHTML = `
        <tr>
            <td><strong>Net Awarded Marks</strong></td>
            <td><strong style="color:${netScore >= cutM ? '#059669' : '#dc2626'}">${netScore.toFixed(2)} / ${maxM}</strong></td>
            <td>${(maxM * 0.2625).toFixed(2)} / ${maxM}</td>
            <td style="color:#059669;font-weight:800">${topM.toFixed(2)} / ${maxM}</td>
            <td style="color:#dc2626;font-weight:800">-${(topM - netScore).toFixed(2)} Marks</td>
        </tr>
        <tr>
            <td><strong>Total Questions Attempted</strong></td>
            <td><strong>${totalAtt} / ${totalQ}</strong></td>
            <td>${Math.round(totalQ * 0.58)} / ${totalQ}</td>
            <td style="color:#059669;font-weight:800">${Math.round(totalQ * 0.62)} / ${totalQ}</td>
            <td style="color:#64748b">${Math.round(totalQ * 0.62) - totalAtt} Attempts</td>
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
            <td><strong style="color:#dc2626">-${sumQuestionMarks(questions).negativeDeduction.toFixed(2)}</strong></td>
            <td>-4.50</td>
            <td style="color:#059669;font-weight:800">-1.50</td>
            <td style="color:#dc2626;font-weight:800">+${((sumQuestionMarks(questions).negativeDeduction) - 1.50).toFixed(2)} Extra Loss</td>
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