"use strict";

const levelSelect = document.querySelector("#level");
const conversation = document.querySelector("#conversation");
const statusMessage = document.querySelector("#chat-status");
const clearButton = document.querySelector("#clear-chat");
const initialConversation = conversation.innerHTML;
const initialQuiz = {
    questionJapanese: "空欄に入る単語を選んでね。",
    sentenceKorean: "저는 점심에 ____을 먹어요.",
    sentenceJapanese: "私は昼食に ____ を食べます。",
    choices: ["밥", "밤", "방"],
    correctAnswer: "밥",
    explanationJapanese: "「食べる」ものを表す밥（ごはん）が文脈に合います。밤は「夜／栗」、방は「部屋」です。",
};
const history = [{
    role: "assistant",
    content: "오늘 점심은 뭐 먹었어요? 같이 퀴즈도 풀어 봐요! " +
        "저는 점심에 ____을 먹어요. 보기: 밥, 밤, 방.",
}];
let isBusy = false;

function appendText(parent, tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) {
        element.className = className;
    }
    element.textContent = text;
    parent.append(element);
    return element;
}

function appendUserMessage(text) {
    const article = document.createElement("article");
    article.className = "message user-message";
    const column = document.createElement("div");
    column.className = "message-column";
    const bubble = appendText(column, "div", "message-bubble", "");
    appendText(bubble, "p", "korean-text", text);
    appendText(column, "p", "message-time", "あなた");
    article.append(column);
    conversation.append(article);
    return article;
}

function appendAssistantMessage(reply) {
    const article = document.createElement("article");
    article.className = "message assistant-message";
    appendText(article, "div", "message-avatar", "하");

    const column = document.createElement("div");
    column.className = "message-column";
    const bubble = appendText(column, "div", "message-bubble", "");
    appendText(bubble, "p", "korean-text", reply.replyKorean);
    appendText(bubble, "p", "translation", reply.replyJapanese);

    const feedback = document.createElement("section");
    feedback.className = "learning-card";
    appendText(feedback, "h3", "learning-title", "あなたの答え");
    appendText(feedback, "p", "learning-copy", reply.userKorean);
    appendText(feedback, "p", "learning-copy", reply.userFeedbackJapanese);
    column.append(feedback);

    appendVocabularyCard(column, reply.vocabulary);
    appendQuizCard(column, reply.quiz);
    appendText(column, "p", "message-time", "ハナ");
    article.append(column);
    conversation.append(article);
}

function appendVocabularyCard(parent, vocabulary) {
    const card = document.createElement("section");
    card.className = "learning-card";
    appendText(card, "h3", "learning-title", "今日の単語");
    const list = document.createElement("ul");
    list.className = "vocabulary-list";

    vocabulary.forEach((entry) => {
        const item = document.createElement("li");
        item.className = "vocabulary-item";
        const word = document.createElement("div");
        word.className = "vocabulary-word";
        appendText(word, "span", "", entry.word);
        appendText(word, "span", "vocabulary-reading", entry.reading);
        appendText(word, "span", "vocabulary-difficulty", entry.difficulty);
        item.append(word);
        appendText(item, "p", "learning-copy", entry.meaningJapanese);
        appendText(
            item,
            "p",
            "learning-copy",
            `${entry.exampleKorean} — ${entry.exampleJapanese}`,
        );
        list.append(item);
    });

    card.append(list);
    parent.append(card);
}

function appendQuizCard(parent, quiz, onAnswer = submitQuizAnswer) {
    const card = document.createElement("section");
    card.className = "learning-card quiz-card";
    appendText(card, "h3", "learning-title", "ハナからのクイズ");
    appendText(card, "p", "learning-copy", quiz.questionJapanese);
    appendText(card, "p", "practice-sentence", quiz.sentenceKorean);
    appendText(card, "p", "learning-copy", quiz.sentenceJapanese);

    const choices = document.createElement("div");
    choices.className = "quiz-choices";
    quiz.choices.forEach((choice) => {
        const button = appendText(choices, "button", "choice-button", choice);
        button.type = "button";
        button.addEventListener("click", () => onAnswer(card, quiz, choice));
    });
    card.append(choices);

    const feedback = appendText(card, "p", "quiz-feedback", "");
    feedback.setAttribute("aria-live", "polite");
    feedback.hidden = true;
    card.append(feedback);
    parent.append(card);
    return card;
}

function applyQuizResult(card, quiz, selected) {
    const isCorrect = selected === quiz.correctAnswer;
    card.querySelectorAll(".choice-button").forEach((button) => {
        button.disabled = true;
        const answer = button.dataset.choice || button.textContent;
        if (answer === quiz.correctAnswer) {
            button.classList.add("is-correct");
        } else if (answer === selected) {
            button.classList.add("is-incorrect");
        }
    });
    const feedback = card.querySelector(".quiz-feedback");
    feedback.textContent = `${isCorrect ? "正解！" : `正解は「${quiz.correctAnswer}」です。`}${quiz.explanationJapanese}`;
    feedback.classList.toggle("is-correct", isCorrect);
    feedback.hidden = false;
    return isCorrect;
}

async function submitQuizAnswer(card, quiz, selected) {
    if (isBusy || card.dataset.answered === "true") {
        return;
    }
    card.dataset.answered = "true";
    const isCorrect = applyQuizResult(card, quiz, selected);
    const message = `【クイズ回答】選んだ語：「${selected}」。` +
        `正解：「${quiz.correctAnswer}」。` +
        `問題文：「${quiz.sentenceKorean}」。` +
        `結果：${isCorrect ? "正解" : "不正解"}。`;
    const userMessage = appendUserMessage(selected);
    statusMessage.textContent = "ハナが返信を考えています...";
    isBusy = true;
    setQuizButtonsDisabled(true);
    conversation.scrollTop = conversation.scrollHeight;

    try {
        const response = await fetch("./api/hangul-chat", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                message,
                level: levelSelect.value,
                history: [...history],
            }),
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || "メッセージを送信できませんでした。");
        }
        if (!result.reply || !Array.isArray(result.reply.vocabulary) || !result.reply.quiz) {
            throw new Error("返信の形式が正しくありません。");
        }

        appendAssistantMessage(result.reply);
        history.push(
            {role: "user", content: message},
            {role: "assistant", content: assistantHistoryText(result.reply)},
        );
        trimHistory();
        statusMessage.textContent = "";
    } catch (error) {
        userMessage.remove();
        delete card.dataset.answered;
        card.querySelectorAll(".choice-button").forEach((button) => {
            button.disabled = false;
            button.classList.remove("is-correct", "is-incorrect");
        });
        const feedback = card.querySelector(".quiz-feedback");
        feedback.hidden = true;
        feedback.classList.remove("is-correct");
        statusMessage.textContent = error instanceof Error
            ? error.message
            : "通信に失敗しました。サーバーが起動しているか確認してください。";
    } finally {
        isBusy = false;
        setQuizButtonsDisabled(false);
        conversation.scrollTop = conversation.scrollHeight;
    }
}

function assistantHistoryText(reply) {
    const quiz = reply.quiz;
    return `${reply.replyKorean}\n${quiz.sentenceKorean}\n選択肢: ${quiz.choices.join("、")}`;
}

function setQuizButtonsDisabled(disabled) {
    clearButton.disabled = disabled;
    document.querySelectorAll(".quiz-card .choice-button").forEach((button) => {
        if (button.closest(".quiz-card").dataset.answered !== "true") {
            button.disabled = disabled;
        }
    });
}

function trimHistory() {
    const historyCharacters = () => history.reduce(
        (total, message) => total + message.content.length,
        0,
    );
    while (history.length > 20 || historyCharacters() > 12000) {
        history.splice(0, Math.min(2, history.length));
    }
}

function initializeQuizCards() {
    const initialCard = document.querySelector("#initial-quiz");
    const choices = initialCard.querySelector(".quiz-choices");
    const feedback = initialCard.querySelector(".quiz-feedback");
    choices.querySelectorAll(".choice-button").forEach((button) => {
        button.addEventListener("click", () => submitQuizAnswer(initialCard, {
            ...initialQuiz,
            correctAnswer: initialCard.dataset.correctAnswer,
            explanationJapanese: initialCard.dataset.explanation,
        }, button.dataset.choice));
    });
    feedback.textContent = "";
}

function resetConversation() {
    history.splice(0, history.length, {
        role: "assistant",
        content: "오늘 점심은 뭐 먹었어요? 같이 퀴즈도 풀어 봐요! " +
            "저는 점심에 ____을 먹어요. 보기: 밥, 밤, 방.",
    });
    conversation.innerHTML = initialConversation;
    statusMessage.textContent = "";
    initializeQuizCards();
}

clearButton.addEventListener("click", resetConversation);
initializeQuizCards();
