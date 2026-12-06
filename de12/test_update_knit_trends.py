import json
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

import update_knit_trends as trends


class PostUrlTests(unittest.TestCase):
    def test_normalizes_reddit_post_url_and_query(self):
        platform, url = trends.canonicalize_post_url(
            "https://www.reddit.com/r/crochet/comments/abc123/cute_bag/?utm_source=test"
        )
        self.assertEqual(platform, "reddit")
        self.assertEqual(url, "https://reddit.com/r/crochet/comments/abc123/cute_bag/")

    def test_accepts_instagram_and_pinterest_posts(self):
        self.assertEqual(
            trends.canonicalize_post_url("https://www.instagram.com/p/AbC123/")[0],
            "instagram",
        )
        self.assertEqual(
            trends.canonicalize_post_url("https://www.pinterest.com/pin/123456789/")[0],
            "pinterest",
        )

    def test_rejects_non_post_urls_and_unknown_hosts(self):
        for url in (
            "https://reddit.com/r/crochet/",
            "https://example.com/r/crochet/comments/abc123/post/",
            "http://www.instagram.com/p/AbC123/",
        ):
            with self.subTest(url=url), self.assertRaises(ValueError):
                trends.canonicalize_post_url(url)


class TrendValidationTests(unittest.TestCase):
    def test_accepts_only_posts_confirmed_by_web_search(self):
        post_url = "https://reddit.com/r/crochet/comments/abc123/cute_bag/"
        items = trends.validate_items(
            {
                "items": [{
                    "title": "手編みのバッグ",
                    "caption": "色の組み合わせが印象的な作品です。",
                    "category": "バッグ",
                    "platform": "reddit",
                    "postUrl": post_url,
                }],
            },
            {post_url},
        )
        self.assertEqual(items[0]["postUrl"], post_url)

    def test_rejects_uncited_post(self):
        with self.assertRaisesRegex(trends.TrendUpdateError, "検索で確認"):
            trends.validate_items(
                {
                    "items": [{
                        "title": "作品",
                        "caption": "紹介",
                        "category": "小物",
                        "platform": "reddit",
                        "postUrl": "https://reddit.com/r/crochet/comments/abc123/cute_bag/",
                    }],
                },
                [],
            )

    def test_rejects_platform_host_mismatch(self):
        with self.assertRaisesRegex(trends.TrendUpdateError, "公式埋め込み"):
            trends.validate_items(
                {
                    "items": [{
                        "title": "作品",
                        "caption": "紹介",
                        "category": "小物",
                        "platform": "reddit",
                        "postUrl": "https://example.com/r/crochet/comments/abc123/cute_bag/",
                    }],
                },
                {"https://example.com/r/crochet/comments/abc123/cute_bag/"},
            )

    def test_fetch_uses_web_search_and_verifies_returned_sources(self):
        post_url = "https://reddit.com/r/crochet/comments/abc123/cute_bag/"
        response_data = {
            "status": "completed",
            "output": [
                {
                    "type": "web_search_call",
                    "action": {"sources": [{"url": post_url}]},
                },
                {
                    "type": "message",
                    "content": [{
                        "type": "output_text",
                        "text": (
                            '{"items":[{"title":"小さなバッグ","caption":"編み物作品です。",'
                            '"category":"バッグ","platform":"reddit",'
                            f'"postUrl":"{post_url}"' + "}]}"
                        ),
                    }],
                },
            ],
        }

        class FakeResponse:
            def __enter__(self):
                return self

            def __exit__(self, *_args):
                return False

            def read(self):
                import json
                return json.dumps(response_data).encode("utf-8")

        with patch.object(trends, "urlopen", return_value=FakeResponse()) as mock_urlopen:
            items = trends.fetch_trends("not-a-real-test-key")

        self.assertEqual(len(items), 1)
        request = mock_urlopen.call_args.args[0]
        self.assertIn(b'"type": "web_search"', request.data)
        self.assertIn(b'"store": false', request.data)

    def test_writes_gallery_data_as_loadable_javascript(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            data_file = Path(temporary_directory) / "knit-trends-data.js"
            sample_items = [{
                "title": "手編みの小物",
                "caption": "色合いがすてきです。",
                "category": "小物",
                "platform": "reddit",
                "postUrl": "https://reddit.com/r/crochet/comments/abc123/cute_bag/",
            }]
            with patch.object(trends, "DATA_FILE", data_file):
                trends.write_gallery_data(
                    sample_items,
                    datetime.fromisoformat("2026-12-06T09:00:00+09:00"),
                )

            contents = data_file.read_text(encoding="utf-8")
            prefix = "window.KNIT_TRENDS_DATA = "
            payload = json.loads(contents[len(prefix):].rstrip(";\n"))
            self.assertEqual(payload["items"], sample_items)
            self.assertFalse(data_file.with_suffix(".js.tmp").exists())


if __name__ == "__main__":
    unittest.main()
