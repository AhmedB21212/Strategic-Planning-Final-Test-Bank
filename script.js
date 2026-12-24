
let bank = [], order = [], answers = {}, current = 0;
let activeMode = "full";

const $ = id => document.getElementById(id);
const screens = ["startScreen", "quizScreen", "resultScreen", "reviewScreen"];

function show(id) {
    screens.forEach(s => $(s).classList.toggle("hidden", s !== id));
    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function loadBank() {
    const r = await fetch("questions.json");
    if (!r.ok) throw new Error("Could not load questions");
    bank = await r.json();
    $("totalCount").textContent = bank.length;
}

// إضافة زر التدريب العشوائي
const randomBtn = $("startBtn").cloneNode(true);
randomBtn.id = "randomBtn";
randomBtn.textContent = "Practice 20 Random Questions";
randomBtn.style.marginTop = "12px";
$("startBtn").insertAdjacentElement("afterend", randomBtn);

// بدء الاختبار
function begin(mode = "full") {
    activeMode = mode;

    if (mode === "random") {
        order = bank.map((_, i) => i);

        // خلط الأسئلة
        for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
        }

        // اختيار أول 20 سؤالًا عشوائيًا
        order = order.slice(0, Math.min(20, bank.length));

    } else {
        // الاختبار الكامل بالترتيب الأصلي
        order = bank.map((_, i) => i);
    }

    answers = {};
    current = 0;
    show("quizScreen");
    render();
}

// عرض السؤال
function render() {
    const q = bank[order[current]];
    const total = order.length;
    const n = current + 1;
    const p = Math.round(n / total * 100);

    $("progressText").textContent = `Question ${n} of ${total}`;
    $("progressPct").textContent = p + "%";
    $("progressBar").style.width = p + "%";

    $("qNumber").textContent = `QUESTION ${q.id}`;
    $("answeredCount").textContent =
        Object.keys(answers).length + " answered";

    $("questionText").textContent = q.question;
    $("options").innerHTML = "";

    q.options.forEach(o => {
        const b = document.createElement("button");
        b.className = "option" +
            (answers[q.id] === o.key ? " selected" : "");

        const letter = document.createElement("span");
        letter.className = "letter";
        letter.textContent = o.key;

        const txt = document.createElement("span");
        txt.textContent = o.text;

        b.append(letter, txt);

        b.onclick = () => {
            answers[q.id] = o.key;
            render();
        };

        $("options").append(b);
    });

    $("prevBtn").disabled = current === 0;

    $("nextBtn").textContent =
        current === total - 1 ? "Last question" : "Next question →";

    $("submitBtn").textContent =
        `Submit test · ${Object.keys(answers).length}/${total} answered`;
}

// تسليم الاختبار وحساب النتيجة
function finish() {
    if (!confirm("Submit your test and view the result?")) return;

    let correct = 0;
    let answered = 0;

    order.forEach(index => {
        const q = bank[index];

        if (answers[q.id] !== undefined) {
            answered++;
        }

        if (answers[q.id] === q.answer) {
            correct++;
        }
    });

    const total = order.length;
    const wrong = answered - correct;
    const unanswered = total - answered;
    const score = Math.round(correct / total * 100);

    $("score").textContent = score + "%";
    $("score").style.setProperty("--score", score + "%");
    $("score").parentElement.parentElement.style.setProperty(
        "--score", score + "%"
    );

    $("correctCount").textContent = correct;
    $("wrongCount").textContent = wrong;
    $("unansweredCount").textContent = unanswered;
    $("scoreLabel").textContent = `${correct} / ${total} correct`;

    show("resultScreen");
}

// مراجعة الأسئلة
function review() {
    const list = $("reviewList");
    list.innerHTML = "";

    order.forEach((index, i) => {
        const q = bank[index];
        const chosen = answers[q.id];

        const wrap = document.createElement("div");
        wrap.className = "review-item";

        const status = document.createElement("div");
        status.className = "review-status";
        status.style.color =
            chosen === q.answer ? "#42c99a" : "#ff8888";

        status.textContent =
            chosen === q.answer ? "CORRECT" :
            chosen ? "INCORRECT" : "NOT ANSWERED";

        const h = document.createElement("h3");
        h.textContent = `${q.id}. ${q.question}`;

        wrap.append(status, h);

        q.options.forEach(o => {
            const d = document.createElement("div");

            d.className = "review-option" +
                (o.key === q.answer ? " good" :
                o.key === chosen && chosen !== q.answer ? " bad" : "");

            d.textContent =
                `${o.key}. ${o.text}${o.key === q.answer ? " ✓" : ""}`;

            wrap.append(d);
        });

        list.append(wrap);
    });

    show("reviewScreen");
}

// الأزرار
$("startBtn").onclick = () => begin("full");
randomBtn.onclick = () => begin("random");

$("prevBtn").onclick = () => {
    if (current > 0) {
        current--;
        render();
    }
};

$("nextBtn").onclick = () => {
    if (current < order.length - 1) {
        current++;
        render();
    }
};

$("submitBtn").onclick = finish;
$("retryBtn").onclick = () => begin(activeMode);

$("quitBtn").onclick = () => {
    if (confirm("Exit this attempt? Your answers will be lost.")) {
        show("startScreen");
    }
};

$("reviewBtn").onclick = review;
$("backResultBtn").onclick = () => show("resultScreen");
$("retryFromReview").onclick = () => begin(activeMode);

// تحميل الأسئلة
loadBank().catch(() => {
    $("startBtn").disabled = true;
    randomBtn.disabled = true;
    $("startBtn").textContent = "Could not load questions";
});
