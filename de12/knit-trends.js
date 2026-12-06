(function () {
    "use strict";

    const data = window.KNIT_TRENDS_DATA;
    const home = document.querySelector("#topic-home");
    const detail = document.querySelector("#topic-detail");
    const topicGrid = document.querySelector("#topic-grid");
    const gallery = document.querySelector("#gallery");
    const emptyState = document.querySelector("#empty-state");
    const topicEmpty = document.querySelector("#topic-empty");
    const topicTitle = document.querySelector("#topic-title");
    const topicMeta = document.querySelector("#topic-meta");
    const platformHosts = {
        reddit: "reddit.com",
        instagram: "instagram.com",
        pinterest: "pinterest.com"
    };

    const topics = [
        {
            id: "amigurumi",
            title: "あみぐるみ",
            english: "AMIGURUMI",
            image: "./images/topic-amigurumi.jpg",
            imageAlt: "ベッドの上のバスケットに座っているテディベア",
            photoPage: "https://unsplash.com/ja/%E5%86%99%E7%9C%9F/%E3%83%99%E3%83%83%E3%83%89%E3%81%AE%E4%B8%8A%E3%81%AE%E3%83%90%E3%82%B9%E3%82%B1%E3%83%83%E3%83%88%E3%81%AB%E5%BA%A7%E3%81%A3%E3%81%A6%E3%81%84%E3%82%8B%E3%83%86%E3%83%87%E3%82%A3%E3%83%99%E3%82%A2-VlGcTAgWXl0",
            photoSource: "Unsplash",
            match: /あみぐるみ|編みぐるみ|ぬいぐるみ|人形|ドール|amigurumi/i
        },
        {
            id: "bags",
            title: "バッグ・ポーチ",
            english: "BAGS & POUCHES",
            image: "./images/topic-bags.jpg",
            imageAlt: "白い背景に置かれた茶色のレザーハンドバッグ",
            photoPage: "https://unsplash.com/ja/%E5%86%99%E7%9C%9F/%E7%99%BD%E3%81%84%E8%A1%A8%E9%9D%A2%E3%81%AB%E8%8C%B6%E8%89%B2%E3%81%AE%E9%9D%A9%E3%81%AE%E3%83%8F%E3%83%B3%E3%83%89%E3%83%90%E3%83%83%E3%82%B0-tcVH_BwHtrc",
            photoSource: "Unsplash",
            match: /バッグ|かばん|鞄|ポーチ|purse|bag\b/i
        },
        {
            id: "wearables",
            title: "服・ファッション",
            english: "WEARABLES",
            image: "./images/topic-wearables.jpg",
            imageAlt: "木製ハンガーに並んだ、白やベージュを中心とした服",
            photoPage: "https://unsplash.com/ja/%E5%86%99%E7%9C%9F/%E6%9C%A8%E8%A3%BD%E3%81%AE%E3%83%8F%E3%83%B3%E3%82%AC%E3%83%BC%E3%81%AB%E5%85%A5%E3%81%A3%E3%81%9F%E8%A1%A3%E9%A1%9E%E3%81%AE%E8%A9%B0%E3%82%81%E5%90%88%E3%82%8F%E3%81%9B-dlxLGIy-2VU",
            photoSource: "Unsplash",
            match: /服|ウェア|セーター|帽子|靴下|手袋|マフラー|スカーフ|衣装|トップス|sweater|hat|sock|wearable|fashion/i
        },
        {
            id: "home",
            title: "インテリア",
            english: "HOME & LIVING",
            image: "./images/topic-home.jpg",
            imageAlt: "自然光が差し込む、ベージュを基調にしたリビング",
            photoPage: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace",
            photoSource: "Unsplash",
            match: /インテリア|ブランケット|クッション|カバー|ラグ|マット|敷物|blanket|pillow|interior|home decor/i
        },
        {
            id: "accessories",
            title: "小物・アクセサリー",
            english: "SMALL THINGS",
            match: /小物|アクセサリー|キーホルダー|コースター|チャーム|accessor|coaster|keychain/i
        },
        {
            id: "other",
            title: "そのほか",
            english: "MORE FINDS",
            match: /.*/
        }
    ];

    function validPostUrl(platform, value) {
        if (typeof value !== "string" || !Object.prototype.hasOwnProperty.call(platformHosts, platform)) {
            return false;
        }
        try {
            const url = new URL(value);
            if (url.protocol !== "https:" || url.hostname !== platformHosts[platform]) {
                return false;
            }
            if (platform === "reddit") {
                return /^\/r\/[A-Za-z0-9_]+\/comments\/[A-Za-z0-9]+(?:\/[A-Za-z0-9_-]+)?\/?$/.test(url.pathname);
            }
            if (platform === "instagram") {
                return /^\/(?:p|reel|tv)\/[A-Za-z0-9_-]+\/?$/.test(url.pathname);
            }
            return /^\/pin\/[0-9]+\/?$/.test(url.pathname);
        } catch {
            return false;
        }
    }

    function classify(item) {
        const searchableText = `${item.category} ${item.title} ${item.caption}`;
        return topics.find(topic => topic.id !== "other" && topic.match.test(searchableText)) ||
            topics[topics.length - 1];
    }

    function appendExternalLink(parent, url, text, className) {
        const link = document.createElement("a");
        link.className = className;
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = text;
        parent.appendChild(link);
    }

    function createEmbed(item) {
        const frame = document.createElement("div");
        frame.className = "embed-frame";

        if (item.platform === "reddit") {
            const quote = document.createElement("blockquote");
            quote.className = "reddit-embed-bq";
            quote.setAttribute("data-embed-height", "480");
            appendExternalLink(quote, item.postUrl, "投稿を表示", "");
            frame.appendChild(quote);
        } else if (item.platform === "instagram") {
            const quote = document.createElement("blockquote");
            quote.className = "instagram-media";
            quote.setAttribute("data-instgrm-permalink", item.postUrl);
            quote.setAttribute("data-instgrm-version", "14");
            appendExternalLink(quote, item.postUrl, "投稿を表示", "");
            frame.appendChild(quote);
        } else {
            appendExternalLink(frame, item.postUrl, "Pinterest の投稿を表示", "");
            frame.lastChild.setAttribute("data-pin-do", "embedPin");
        }

        return frame;
    }

    function loadEmbedScript(platform) {
        const scripts = {
            reddit: "https://embed.reddit.com/widgets.js",
            instagram: "https://www.instagram.com/embed.js",
            pinterest: "https://assets.pinterest.com/js/pinit.js"
        };
        const script = document.createElement("script");
        script.async = true;
        script.src = scripts[platform];
        script.dataset.embedPlatform = platform;
        script.addEventListener("error", () => {
            const message = document.createElement("p");
            message.className = "embed-error";
            message.textContent = "埋め込みを読み込めませんでした。下のリンクから投稿を開いてください。";
            document.querySelectorAll(".trend-card").forEach(card => {
                if (card.dataset.platform === platform) {
                    card.querySelector(".embed-frame").appendChild(message.cloneNode(true));
                }
            });
        });
        document.body.appendChild(script);
    }

    function createPostCard(item) {
        const card = document.createElement("article");
        card.className = "trend-card";
        card.dataset.platform = item.platform;

        const heading = document.createElement("div");
        heading.className = "trend-card-heading";
        const title = document.createElement("h2");
        title.textContent = item.title;
        heading.appendChild(title);
        card.appendChild(heading);
        card.appendChild(createEmbed(item));

        const caption = document.createElement("p");
        caption.className = "card-caption";
        caption.textContent = item.caption;
        card.appendChild(caption);
        appendExternalLink(card, item.postUrl, "作者の投稿を見る ↗", "source-link");
        return card;
    }

    function formatUpdatedAt(value) {
        if (!value) {
            return "今日の投稿";
        }
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return "今日の投稿";
        }
        const formatted = new Intl.DateTimeFormat("ja-JP", {
            timeZone: "Asia/Tokyo",
            month: "numeric",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }).format(date);
        return `最終更新 ${formatted}`;
    }

    function showTopicHome(items) {
        const grouped = new Map(topics.map(topic => [topic.id, []]));
        items.forEach(item => grouped.get(classify(item).id).push(item));

        home.hidden = false;
        detail.hidden = true;
        emptyState.hidden = items.length > 0;
        topicGrid.replaceChildren();

        const visibleTopics = topics.filter(topic => grouped.get(topic.id).length > 0);
        visibleTopics.forEach(topic => {
            const card = document.createElement("a");
            card.className = `topic-card topic-card--${topic.id}`;
            card.href = `./knit-trends.html?topic=${encodeURIComponent(topic.id)}`;
            card.setAttribute("aria-label", `${topic.title}、${grouped.get(topic.id).length}件の投稿を見る`);

            const cover = document.createElement("div");
            cover.className = "topic-cover";
            if (topic.image) {
                const image = document.createElement("img");
                image.className = "topic-photo";
                image.src = topic.image;
                image.alt = topic.imageAlt;
                image.loading = "lazy";
                image.decoding = "async";
                cover.appendChild(image);
            }
            const english = document.createElement("span");
            english.className = "topic-cover-label";
            english.textContent = topic.english;
            cover.appendChild(english);
            card.appendChild(cover);

            const info = document.createElement("div");
            info.className = "topic-card-info";
            const title = document.createElement("h2");
            title.textContent = topic.title;
            const count = document.createElement("span");
            count.textContent = `${grouped.get(topic.id).length} POSTS`;
            info.appendChild(title);
            info.appendChild(count);
            card.appendChild(info);
            topicGrid.appendChild(card);
        });

        const photoCredits = document.createElement("p");
        photoCredits.className = "photo-credits";
        photoCredits.appendChild(document.createTextNode("写真："));
        visibleTopics.filter(topic => topic.image && topic.photoPage).forEach((topic, index) => {
            if (index > 0) {
                photoCredits.appendChild(document.createTextNode(" ・ "));
            }
            const credit = document.createElement("a");
            credit.href = topic.photoPage;
            credit.target = "_blank";
            credit.rel = "noopener noreferrer";
            credit.textContent = topic.title;
            photoCredits.appendChild(credit);
        });
        if (photoCredits.childNodes.length > 1) {
            const photoSources = [...new Set(
                visibleTopics.filter(topic => topic.image && topic.photoPage).map(topic => topic.photoSource)
            )];
            photoCredits.appendChild(document.createTextNode(`（${photoSources.join("・")}）`));
            topicGrid.appendChild(photoCredits);
        }
    }

    function showTopicDetail(items, topicId) {
        const topic = topics.find(candidate => candidate.id === topicId);
        if (!topic) {
            showTopicHome(items);
            return;
        }

        const topicItems = items.filter(item => classify(item).id === topicId);
        home.hidden = true;
        detail.hidden = false;
        topicTitle.textContent = topic.title;
        topicMeta.textContent = `${topicItems.length}件 · ${formatUpdatedAt(data && data.updatedAt)}`;
        topicEmpty.hidden = topicItems.length > 0;
        gallery.replaceChildren();
        topicItems.forEach(item => gallery.appendChild(createPostCard(item)));
        [...new Set(topicItems.map(item => item.platform))].forEach(loadEmbedScript);
    }

    function render() {
        const items = data && Array.isArray(data.items)
            ? data.items.filter(item =>
                item && validPostUrl(item.platform, item.postUrl) &&
                typeof item.title === "string" &&
                typeof item.caption === "string" &&
                typeof item.category === "string"
            )
            : [];
        const topicId = new URLSearchParams(window.location.search).get("topic");
        if (topicId) {
            showTopicDetail(items, topicId);
        } else {
            showTopicHome(items);
        }
    }

    render();
})();
