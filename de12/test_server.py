import base64
import json
import os
import threading
import unittest
from urllib.request import Request, urlopen
from unittest.mock import patch

import server


def valid_pattern():
    return {
        "title": "あみぐるみ",
        "previewDescription": "丸い形の小さな作品です。",
        "estimateAssumptions": "並太毛糸と標準的なゲージで見積もっています。",
        "dimensions": {
            "heightCm": 8,
            "widthCm": 6,
            "depthCm": 6,
            "estimateNote": "綿の詰め方で変わります。",
        },
        "parts": [{
            "name": "本体",
            "construction": "in_rounds",
            "shape": "circle",
            "color": "#AABBCC",
            "x": 50,
            "y": 50,
            "width": 40,
            "height": 40,
            "count": 1,
            "setup": "わの作り目に細編み6目を編みます。",
            "steps": [
                {
                    "number": 1,
                    "unit": "round",
                    "baseStitches": 6,
                    "turningChains": 0,
                    "groups": [{"stitch": "sc", "count": 6}],
                    "endStitches": 6,
                    "instruction": "細編みを6目編みます。",
                },
                {
                    "number": 2,
                    "unit": "round",
                    "baseStitches": 6,
                    "turningChains": 0,
                    "groups": [{"stitch": "inc_sc", "count": 6}],
                    "endStitches": 12,
                    "instruction": "全ての目に増し目をします。",
                },
            ],
            "assemblyNote": "綿を詰めて形を整えます。",
        }],
        "yarns": [{
            "color": "#AABBCC",
            "colorName": "水色",
            "use": "本体",
            "fiber": "アクリル",
            "weight": "並太",
            "grams": 20,
        }],
        "tools": ["かぎ針 5/0号"],
        "timeHours": {"minimum": 2, "maximum": 4},
        "assembly": ["糸端を始末します。"],
        "notes": [],
    }


def valid_hangul_response():
    return {
        "replyKorean": "오늘 뭐 했어요?",
        "replyJapanese": "今日は何をしましたか？",
        "userKorean": "오늘은 카페에 갔어요.",
        "userFeedbackJapanese": "「今日はカフェに行きました」という自然な表現です。",
        "vocabulary": [{
            "word": "카페",
            "reading": "カペ",
            "meaningJapanese": "カフェ",
            "difficulty": "初級",
            "exampleKorean": "카페에서 커피를 마셔요.",
            "exampleJapanese": "カフェでコーヒーを飲みます。",
        }],
        "quiz": {
            "questionJapanese": "空欄に入る単語を選んでください。",
            "sentenceKorean": "저는 점심에 ____을 먹어요.",
            "sentenceJapanese": "私は昼食にご飯を食べます。",
            "choices": ["밥", "밤", "방"],
            "correctAnswer": "밥",
            "explanationJapanese": "「食べる」ものを表す밥が文脈に合います。",
        },
    }


class ValidatePatternTests(unittest.TestCase):
    def test_accepts_consistent_stitch_counts(self):
        self.assertEqual(server.validate_pattern(valid_pattern())["title"], "あみぐるみ")

    def test_rejects_mismatched_stitch_totals(self):
        pattern = valid_pattern()
        pattern["parts"][0]["steps"][1]["endStitches"] = 11
        with self.assertRaisesRegex(ValueError, "totals"):
            server.validate_pattern(pattern)

    def test_rejects_step_unit_that_conflicts_with_construction(self):
        pattern = valid_pattern()
        pattern["parts"][0]["steps"][0]["unit"] = "row"
        with self.assertRaisesRegex(ValueError, "construction"):
            server.validate_pattern(pattern)

    def test_rejects_malformed_stitch_type(self):
        pattern = valid_pattern()
        pattern["parts"][0]["steps"][0]["groups"][0]["stitch"] = []
        with self.assertRaisesRegex(ValueError, "stitch type"):
            server.validate_pattern(pattern)


class ValidateRequestPayloadTests(unittest.TestCase):
    def test_requires_design_text_or_image(self):
        with self.assertRaisesRegex(server.RequestError, "Add design"):
            server.validate_request_payload({"item": "小物", "design": ""})

    def test_accepts_allowed_image_data_url(self):
        encoded_image = base64.b64encode(b"image-bytes").decode("ascii")
        payload = server.validate_request_payload({
            "item": "小物",
            "design": "",
            "imageDataUrl": f"data:image/png;base64,{encoded_image}",
        })
        self.assertEqual(payload["imageType"], "image/png")

    def test_rejects_unsupported_image_data_url(self):
        with self.assertRaisesRegex(server.RequestError, "JPEG, PNG, or WebP"):
            server.validate_request_payload({
                "item": "小物",
                "design": "",
                "imageDataUrl": "data:image/svg+xml;base64,PHN2Zz4=",
            })


class HangulChatTests(unittest.TestCase):
    def test_validates_chat_message_and_history(self):
        payload = server.validate_hangul_chat_payload({
            "message": "  안녕하세요  ",
            "history": [{"role": "assistant", "content": "  반가워요!  "}],
        })
        self.assertEqual(payload["level"], "beginner")
        self.assertEqual(payload["message"], "안녕하세요")
        self.assertEqual(payload["history"], [{"role": "assistant", "content": "반가워요!"}])

    def test_rejects_non_string_level_and_invalid_history_role(self):
        with self.assertRaisesRegex(server.RequestError, "level"):
            server.validate_hangul_chat_payload({"message": "안녕", "level": []})
        with self.assertRaisesRegex(server.RequestError, "role"):
            server.validate_hangul_chat_payload({
                "message": "안녕",
                "history": [{"role": [], "content": "안녕하세요"}],
            })

    def test_rejects_oversized_conversation_history(self):
        history = [
            {"role": "user", "content": "가" * 1600}
            for _ in range(server.MAX_CHAT_HISTORY_MESSAGES)
        ]
        with self.assertRaisesRegex(server.RequestError, "too large"):
            server.validate_hangul_chat_payload({
                "message": "안녕",
                "history": history,
            })

    def test_builds_non_stored_structured_chat_request(self):
        payload = server.validate_hangul_chat_payload({
            "message": "오늘 카페에 갔어요.",
            "level": "intermediate",
            "history": [{"role": "assistant", "content": "좋네요!"}],
        })
        request = server.build_hangul_chat_request(payload)
        self.assertFalse(request["store"])
        self.assertEqual(request["text"]["format"]["schema"], server.HANGUL_CHAT_SCHEMA)
        self.assertEqual(len(request["input"]), 3)
        self.assertIn("中級", request["input"][0]["content"][0]["text"])
        self.assertEqual(request["input"][-1]["role"], "user")

    def test_validates_chat_response_and_rejects_unknown_difficulty(self):
        reply = valid_hangul_response()
        self.assertIs(server.validate_hangul_chat_response(reply), reply)
        reply["vocabulary"][0]["difficulty"] = []
        with self.assertRaisesRegex(ValueError, "difficulty"):
            server.validate_hangul_chat_response(reply)

    def test_rejects_quiz_without_three_unique_choices_or_correct_answer(self):
        reply = valid_hangul_response()
        reply["quiz"]["choices"] = ["밥", "밤", "밥"]
        with self.assertRaisesRegex(ValueError, "three unique choices"):
            server.validate_hangul_chat_response(reply)

        reply = valid_hangul_response()
        reply["quiz"]["correctAnswer"] = "가방"
        with self.assertRaisesRegex(ValueError, "three unique choices"):
            server.validate_hangul_chat_response(reply)

    def test_chat_endpoint_returns_structured_quiz_without_calling_openai(self):
        http_server = server.ThreadingHTTPServer(("127.0.0.1", 0), server.PatternHandler)
        thread = threading.Thread(target=http_server.serve_forever)
        thread.start()
        try:
            mocked_response = {
                "output_text": json.dumps(valid_hangul_response(), ensure_ascii=False),
            }
            with patch.dict(os.environ, {"OPENAI_API_KEY": "test-key"}):
                with patch(
                    "server.call_openai_api", return_value=mocked_response
                ) as api_call:
                    body = json.dumps({
                        "message": "【クイズ回答】選んだ語：「밥」",
                        "level": "beginner",
                        "history": [],
                    }, ensure_ascii=False).encode("utf-8")
                    request = Request(
                        f"http://127.0.0.1:{http_server.server_port}/api/hangul-chat",
                        data=body,
                        headers={"Content-Type": "application/json"},
                        method="POST",
                    )
                    with urlopen(request) as response:
                        result = json.loads(response.read().decode("utf-8"))

            self.assertEqual(result["reply"]["quiz"]["correctAnswer"], "밥")
            api_call.assert_called_once()
            self.assertEqual(
                api_call.call_args.args[0]["text"]["format"]["name"],
                "hangul_dm_reply",
            )
        finally:
            http_server.shutdown()
            thread.join()
            http_server.server_close()


if __name__ == "__main__":
    unittest.main()
